import { ADHKAR, PRAYERS, QURAN_PAGES, addDaysTo, keyToEntry, parseEntry, type Entry } from "./definitions";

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

export const EXPORT_KIND = "tazkeer-tracker";

/** The user's own tracker data as a downloadable file (IDs and dates only, no religious text). */
export function exportFile(list: Entry[], now: Date): string {
  return JSON.stringify({ kind: EXPORT_KIND, version: 1, exportedAt: now.toISOString(), entries: list }, null, 1);
}

/** Reads a file made by exportFile; every entry is validated, unknown ones are skipped. */
export function parseExportFile(text: string): { entries: Entry[]; skipped: number } | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const value = data as { kind?: unknown; entries?: unknown };
  if (!value || value.kind !== EXPORT_KIND || !Array.isArray(value.entries)) return null;
  const entries: Entry[] = [];
  let skipped = 0;
  for (const raw of value.entries) {
    const e = parseEntry(raw);
    if (e) entries.push(e);
    else skipped++;
  }
  return { entries, skipped };
}
