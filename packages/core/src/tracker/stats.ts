import { ADHKAR, DAILY_ADHKAR, PRAYERS, QURAN_PAGES, addDaysTo, keyToEntry, type Entry } from "./definitions";

export type Entries = Record<string, string>; // entryKey -> on (YYYY-MM-DD)

export function toList(entries: Entries): Entry[] {
  const out: Entry[] = [];
  for (const [k, on] of Object.entries(entries)) {
    const e = keyToEntry(k, on);
    if (e) out.push(e);
  }
  return out;
}

export type Summary = {
  days: number;
  prayers: number;
  prayersPossible: number;
  adhkar: number;
  adhkarPossible: number;
  quranPages: number;
  hadith: number;
  fasts: number;
  daysWithAll5: number;
};

/** Totals for the inclusive date range [from, to]. Counts only what was recorded. */
export function summarize(list: Entry[], from: string, to: string): Summary {
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
  const inRange = list.filter((e) => e.on >= from && e.on <= to);
  const perDay = new Map<string, number>();
  for (const e of inRange) if (e.kind === "prayer") perDay.set(e.period, (perDay.get(e.period) ?? 0) + 1);
  return {
    days,
    prayers: inRange.filter((e) => e.kind === "prayer").length,
    prayersPossible: days * PRAYERS.length,
    adhkar: inRange.filter((e) => e.kind === "adhkar").length,
    adhkarPossible: days * ADHKAR.length,
    quranPages: inRange.filter((e) => e.kind === "quran_page").length,
    hadith: inRange.filter((e) => e.kind === "hadith").length,
    fasts: inRange.filter((e) => e.kind === "fast").length,
    daysWithAll5: [...perDay.values()].filter((n) => n === PRAYERS.length).length,
  };
}

export type Khatma = { current: number; pagesRead: number; percent: number; completed: number; startedOn: string | null; readPages: Set<number> };

/** Progress through the current reading of the whole Mushaf, and earlier completed ones. */
export function khatma(list: Entry[]): Khatma {
  const starts = list.filter((e) => e.kind === "khatma").map((e) => ({ n: Number(e.period.slice(1)), on: e.on }));
  const current = Math.max(1, ...starts.map((s) => s.n));
  const pagesBy = new Map<number, Set<number>>();
  for (const e of list)
    if (e.kind === "quran_page") {
      const n = Number(e.period.slice(1));
      if (!pagesBy.has(n)) pagesBy.set(n, new Set());
      pagesBy.get(n)!.add(Number(e.ref));
    }
  const readPages = pagesBy.get(current) ?? new Set<number>();
  const completed = [...pagesBy.entries()].filter(([n, s]) => n !== current && s.size === QURAN_PAGES).length + (readPages.size === QURAN_PAGES ? 1 : 0);
  return {
    current,
    pagesRead: readPages.size,
    percent: Math.floor((readPages.size / QURAN_PAGES) * 1000) / 10,
    completed,
    startedOn: starts.find((s) => s.n === current)?.on ?? null,
    readPages,
  };
}

/** The first page of the current khatma not yet marked, for "continue". */
export function nextUnreadPage(k: Khatma): number | null {
  for (let p = 1; p <= QURAN_PAGES; p++) if (!k.readPages.has(p)) return p;
  return null;
}

export const monthRange = (year: number, month: number) => {
  const from = `${year}-${String(month).padStart(2, "0")}-01`;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { from, to: `${year}-${String(month).padStart(2, "0")}-${String(last).padStart(2, "0")}` };
};

export const shiftMonth = (year: number, month: number, by: number) => {
  const d = new Date(Date.UTC(year, month - 1 + by, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
};

/** Last `n` days ending today, and the `n` days before them. */
export function rollingRanges(today: string, n: number) {
  return {
    current: { from: addDaysTo(today, -(n - 1)), to: today },
    previous: { from: addDaysTo(today, -(2 * n - 1)), to: addDaysTo(today, -n) },
  };
}

/** Prayers recorded on each day of a month: date -> set of prayer refs. */
export function prayersByDay(list: Entry[], from: string, to: string): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const e of list)
    if (e.kind === "prayer" && e.period >= from && e.period <= to) {
      if (!out.has(e.period)) out.set(e.period, new Set());
      out.get(e.period)!.add(e.ref);
    }
  return out;
}

/** Entries of one kind completed on each day of [from, to]: date -> count (days with none are 0). */
export function dailyCounts(list: Entry[], kind: Entry["kind"], from: string, to: string): { date: string; n: number }[] {
  const counts = new Map<string, number>();
  for (const e of list) if (e.kind === kind && e.on >= from && e.on <= to) counts.set(e.on, (counts.get(e.on) ?? 0) + 1);
  const out: { date: string; n: number }[] = [];
  for (let d = from; d <= to; d = addDaysTo(d, 1)) out.push({ date: d, n: counts.get(d) ?? 0 });
  return out;
}

/** Hadiths marked read, per collection slug (IDs are `<slug>:<number>`). */
export function hadithByBook(list: Entry[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of list)
    if (e.kind === "hadith") {
      const slug = e.ref.split(":")[0];
      out.set(slug, (out.get(slug) ?? 0) + 1);
    }
  return out;
}

export type KhatmaPlan = { days: number; setOn: string; endOn: string; daysLeft: number; todayTarget: number; readToday: number; nextPage: number | null; done: boolean };

/**
 * The current khatma's reading plan, if any (the latest "plan-<days>" entry).
 * Today's portion is the pages left at the start of today spread evenly over
 * the days left; a missed day simply spreads the rest again.
 */
export function khatmaPlan(list: Entry[], k: Khatma, today: string): KhatmaPlan | null {
  const plans = list.filter((e) => e.kind === "khatma" && e.ref.startsWith("plan-") && e.period === `k${k.current}`).sort((a, b) => (a.on < b.on ? 1 : -1));
  if (!plans.length) return null;
  const days = Number(plans[0].ref.slice(5));
  const setOn = plans[0].on;
  const endOn = addDaysTo(setOn, days - 1);
  const readToday = list.filter((e) => e.kind === "quran_page" && e.period === `k${k.current}` && e.on === today).length;
  const leftAtDayStart = QURAN_PAGES - (k.pagesRead - readToday);
  const daysLeft = Math.max(1, Math.round((Date.parse(endOn) - Date.parse(today)) / 86_400_000) + 1);
  return {
    days,
    setOn,
    endOn,
    daysLeft: Math.max(0, Math.round((Date.parse(endOn) - Date.parse(today)) / 86_400_000) + 1),
    todayTarget: Math.ceil(leftAtDayStart / daysLeft),
    readToday,
    nextPage: nextUnreadPage(k),
    done: k.pagesRead >= QURAN_PAGES,
  };
}

export type RamadanSummary = { hijriYear: number; fasted: number; days: number; elapsed: number; ongoing: boolean };

/** Fasts marked in the current Ramadan, or the most recent one before today (Umm al-Qura dates). */
export function ramadanSummary(list: Entry[], today: string, hijri: { toHijri: (d: { year: number; month: number; day: number }) => { year: number; month: number } | null; month: (y: number, m: number) => { startEpochDay: number; length: number } | null }): RamadanSummary | null {
  const [y, m, d] = today.split("-").map(Number);
  const h = hijri.toHijri({ year: y, month: m, day: d });
  if (!h) return null;
  const year = h.month >= 9 ? h.year : h.year - 1;
  const r = hijri.month(year, 9);
  if (!r) return null;
  const todayEpoch = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
  const from = new Date(r.startEpochDay * 86_400_000).toISOString().slice(0, 10);
  const to = new Date((r.startEpochDay + r.length - 1) * 86_400_000).toISOString().slice(0, 10);
  const fasted = list.filter((e) => e.kind === "fast" && e.ref === "ramadan" && e.period >= from && e.period <= to).length;
  const ongoing = todayEpoch <= r.startEpochDay + r.length - 1;
  return { hijriYear: year, fasted, days: r.length, elapsed: ongoing ? todayEpoch - r.startEpochDay + 1 : r.length, ongoing };
}

/** Qada fasts marked on or after `since`. */
export const qadaDone = (list: Entry[], since: string) => list.filter((e) => e.kind === "fast" && e.ref === "qada" && e.period >= since).length;

export type DayGlance = { prayers: number; prayersTotal: number; adhkar: number; adhkarTotal: number; pages: number; plan: { read: number; target: number } | null };

/**
 * Today at a glance (the strip on the prayer times and the small ring next to
 * page titles): prayers and daily adhkar marked for the day, pages read today,
 * and today's portion when a khatma plan is set. Counts only; never a judgement.
 */
export function dayGlance(list: Entry[], today: string): DayGlance {
  const plan = khatmaPlan(list, khatma(list), today);
  return {
    prayers: list.filter((e) => e.kind === "prayer" && e.period === today).length,
    prayersTotal: PRAYERS.length,
    adhkar: list.filter((e) => e.kind === "adhkar" && e.period === today && (DAILY_ADHKAR as readonly string[]).includes(e.ref)).length,
    adhkarTotal: DAILY_ADHKAR.length,
    pages: list.filter((e) => e.kind === "quran_page" && e.on === today).length,
    plan: plan && !plan.done && plan.daysLeft > 0 ? { read: plan.readToday, target: plan.todayTarget } : null,
  };
}
