import { describe, expect, it } from "vitest";
import { addDaysTo, entryKey, isDate, parseEntry, parseKey, type Entry } from "@/features/tracker/definitions";
import { dayGlance, khatma, monthRange, nextUnreadPage, prayersByDay, rollingRanges, shiftMonth, summarize } from "@/features/tracker/stats";

describe("tracker entries", () => {
  it("accepts each kind in its documented shape", () => {
    expect(parseEntry({ kind: "prayer", ref: "fajr", period: "2026-12-08", on: "2026-12-08" })).not.toBeNull();
    expect(parseEntry({ kind: "adhkar", ref: "evening", period: "2026-12-08", on: "2026-12-08" })).not.toBeNull();
    expect(parseEntry({ kind: "quran_page", ref: "604", period: "k1", on: "2026-12-08" })).not.toBeNull();
    expect(parseEntry({ kind: "khatma", ref: "start", period: "k2", on: "2026-12-08" })).not.toBeNull();
    expect(parseEntry({ kind: "hadith", ref: "test-collection:1", period: "", on: "2026-12-08" })).not.toBeNull();
  });

  it("rejects malformed entries", () => {
    const bad = [
      { kind: "prayer", ref: "sunrise", period: "2026-12-08", on: "2026-12-08" },
      { kind: "prayer", ref: "fajr", period: "2026-12-07", on: "2026-12-08" },
      { kind: "quran_page", ref: "605", period: "k1", on: "2026-12-08" },
      { kind: "quran_page", ref: "01", period: "k1", on: "2026-12-08" },
      { kind: "quran_page", ref: "1", period: "k0", on: "2026-12-08" },
      { kind: "hadith", ref: "Has Spaces", period: "", on: "2026-12-08" },
      { kind: "hadith", ref: "x", period: "k1", on: "2026-12-08" },
      { kind: "other", ref: "x", period: "", on: "2026-12-08" },
      { kind: "prayer", ref: "fajr", period: "2026-02-30", on: "2026-02-30" },
      null,
    ];
    for (const b of bad) expect(parseEntry(b), JSON.stringify(b)).toBeNull();
  });

  it("parses bare keys for deletion", () => {
    expect(parseKey("prayer|isha|2026-12-01")?.ref).toBe("isha");
    expect(parseKey("quran_page|3|k1")?.ref).toBe("3");
    expect(parseKey("hadith|test-collection:9|")?.ref).toBe("test-collection:9");
    expect(parseKey("prayer|isha|2026-12-01|x")).toBeNull();
    expect(parseKey(5)).toBeNull();
  });

  it("validates and shifts dates", () => {
    expect(isDate("2028-02-29")).toBe(true);
    expect(isDate("2027-02-29")).toBe(false);
    expect(addDaysTo("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysTo("2026-03-01", -1)).toBe("2026-02-28");
  });
});

const p = (ref: string, day: string): Entry => ({ kind: "prayer", ref, period: day, on: day });
const page = (n: number, k: number, on = "2026-12-05"): Entry => ({ kind: "quran_page", ref: String(n), period: `k${k}`, on });

describe("tracker statistics", () => {
  const list: Entry[] = [
    ...["fajr", "dhuhr", "asr", "maghrib", "isha"].map((r) => p(r, "2026-12-08")),
    p("fajr", "2026-12-07"),
    p("fajr", "2026-11-20"),
    { kind: "adhkar", ref: "morning", period: "2026-12-08", on: "2026-12-08" },
    page(1, 1),
    page(2, 1),
    page(1, 1, "2026-12-06"), // a second record of the same page cannot exist (same key), but dates may vary
    { kind: "hadith", ref: "test-collection:1", period: "", on: "2026-12-03" },
  ];

  it("summarises a date range", () => {
    const s = summarize(list, "2026-12-02", "2026-12-08");
    expect(s).toMatchObject({ days: 7, prayers: 6, prayersPossible: 35, adhkar: 1, quranPages: 3, hadith: 1, daysWithAll5: 1 });
    expect(summarize(list, "2026-11-01", "2026-11-30").prayers).toBe(1);
  });

  it("computes rolling and month ranges", () => {
    expect(rollingRanges("2026-12-08", 7)).toEqual({
      current: { from: "2026-12-02", to: "2026-12-08" },
      previous: { from: "2026-11-25", to: "2026-12-01" },
    });
    expect(monthRange(2028, 2)).toEqual({ from: "2028-02-01", to: "2028-02-29" });
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
  });

  it("tracks khatma progress and completed readings", () => {
    const k = khatma([page(1, 1), page(2, 1)]);
    expect(k).toMatchObject({ current: 1, pagesRead: 2, completed: 0 });
    expect(nextUnreadPage(k)).toBe(3);
    const full = Array.from({ length: 604 }, (_, i) => page(i + 1, 1));
    const k2 = khatma([...full, { kind: "khatma", ref: "start", period: "k2", on: "2026-12-08" }, page(5, 2)]);
    expect(k2).toMatchObject({ current: 2, pagesRead: 1, completed: 1, startedOn: "2026-12-08" });
    expect(khatma(full)).toMatchObject({ percent: 100, completed: 1 });
  });

  it("groups prayers by day for the calendar", () => {
    const m = prayersByDay(list, "2026-12-01", "2026-12-31");
    expect(m.get("2026-12-08")?.size).toBe(5);
    expect(m.get("2026-12-07")?.size).toBe(1);
    expect(m.has("2026-11-20")).toBe(false);
  });

  it("uses one key per entry", () => {
    expect(entryKey(p("fajr", "2026-12-08"))).toBe("prayer|fajr|2026-12-08");
  });
});

describe("tracker charts", async () => {
  const { dailyCounts, hadithByBook } = await import("@/features/tracker/stats");
  const list: Entry[] = [
    { kind: "prayer", ref: "fajr", period: "2026-12-07", on: "2026-12-07" },
    { kind: "prayer", ref: "isha", period: "2026-12-07", on: "2026-12-07" },
    { kind: "prayer", ref: "fajr", period: "2026-12-08", on: "2026-12-08" },
    { kind: "hadith", ref: "bukhari:1", period: "", on: "2026-12-08" },
    { kind: "hadith", ref: "bukhari:2", period: "", on: "2026-12-08" },
    { kind: "hadith", ref: "muslim:9", period: "", on: "2026-12-01" },
  ];

  it("counts per day, including empty days", () => {
    expect(dailyCounts(list, "prayer", "2026-12-06", "2026-12-08")).toEqual([
      { date: "2026-12-06", n: 0 },
      { date: "2026-12-07", n: 2 },
      { date: "2026-12-08", n: 1 },
    ]);
  });

  it("groups hadiths by collection", () => {
    expect(Object.fromEntries(hadithByBook(list))).toEqual({ bukhari: 2, muslim: 1 });
  });

});

describe("timed adhkar and the change queue", async () => {
  const { compact } = await import("@/features/tracker/store");

  it("accepts the daily and after-prayer adhkar refs", () => {
    for (const ref of ["morning", "evening", "waking", "sleep", "after_fajr", "after_isha"])
      expect(parseEntry({ kind: "adhkar", ref, period: "2026-12-08", on: "2026-12-08" }), ref).not.toBeNull();
    for (const ref of ["after_sunrise", "noon", "after_"]) expect(parseEntry({ kind: "adhkar", ref, period: "2026-12-08", on: "2026-12-08" }), ref).toBeNull();
  });

  it("keeps only the last change per entry", () => {
    const e = { kind: "prayer", ref: "fajr", period: "2026-12-08", on: "2026-12-08" } as const;
    const k = entryKey(e);
    expect(compact([{ put: e }, { del: k }])).toEqual([{ del: k }]);
    expect(compact([{ del: k }, { put: e }])).toEqual([{ put: e }]);
    const other = { ...e, ref: "isha" } as const;
    expect(compact([{ put: e }, { put: other }, { put: e }])).toEqual([{ put: other }, { put: e }]);
  });
});

describe("khatma plan", async () => {
  const { khatma, khatmaPlan } = await import("@/features/tracker/stats");
  const page = (p: number, on: string): Entry => ({ kind: "quran_page", ref: String(p), period: "k1", on });

  it("accepts plan refs from 1 to 365 days only", () => {
    for (const ref of ["plan-1", "plan-30", "plan-365"]) expect(parseEntry({ kind: "khatma", ref, period: "k1", on: "2026-12-08" }), ref).not.toBeNull();
    for (const ref of ["plan-0", "plan-366", "plan-030", "plan-", "plan-x"]) expect(parseEntry({ kind: "khatma", ref, period: "k1", on: "2026-12-08" }), ref).toBeNull();
  });

  it("spreads the pages left over the days left, counting today's reading", () => {
    const list: Entry[] = [{ kind: "khatma", ref: "plan-30", period: "k1", on: "2026-12-01" }];
    for (let p = 1; p <= 140; p++) list.push(page(p, "2026-12-07"));
    for (let p = 141; p <= 150; p++) list.push(page(p, "2026-12-08"));
    const plan = khatmaPlan(list, khatma(list), "2026-12-08")!;
    expect(plan.endOn).toBe("2026-12-30");
    expect(plan.daysLeft).toBe(23);
    expect(plan.readToday).toBe(10);
    expect(plan.todayTarget).toBe(Math.ceil((604 - 140) / 23));
    expect(plan.nextPage).toBe(151);
  });

  it("uses the latest plan and has none without one", () => {
    const list: Entry[] = [
      { kind: "khatma", ref: "plan-30", period: "k1", on: "2026-12-01" },
      { kind: "khatma", ref: "plan-10", period: "k1", on: "2026-12-05" },
    ];
    expect(khatmaPlan(list, khatma(list), "2026-12-08")!.days).toBe(10);
    expect(khatmaPlan([], khatma([]), "2026-12-08")).toBeNull();
  });
});

describe("fasting", async () => {
  const { ramadanSummary, qadaDone } = await import("@/features/tracker/stats");
  const { hijriMonth, toHijri, epochDayToDate } = await import("@/features/hijri/hijri");
  const { parseFasting, isStateName } = await import("@/features/sync/state");
  const iso = (epochDay: number) => epochDayToDate(epochDay).toISOString().slice(0, 10);

  it("accepts fast entries for a day", () => {
    for (const ref of ["ramadan", "qada", "voluntary"]) expect(parseEntry({ kind: "fast", ref, period: "2026-12-08", on: "2026-12-08" })).not.toBeNull();
    expect(parseEntry({ kind: "fast", ref: "other", period: "2026-12-08", on: "2026-12-08" })).toBeNull();
    expect(parseEntry({ kind: "fast", ref: "qada", period: "2026-12-07", on: "2026-12-08" })).toBeNull();
  });

  it("counts Ramadan fasts in the current or most recent Ramadan", () => {
    const r = hijriMonth(1448, 9)!;
    const list: Entry[] = [0, 1, 2, 5].map((i) => ({ kind: "fast", ref: "ramadan", period: iso(r.startEpochDay + i), on: iso(r.startEpochDay + i) }));
    const during = ramadanSummary(list, iso(r.startEpochDay + 9), { toHijri, month: hijriMonth })!;
    expect(during).toMatchObject({ hijriYear: 1448, fasted: 4, elapsed: 10, ongoing: true, days: r.length });
    const after = ramadanSummary(list, iso(r.startEpochDay + r.length + 40), { toHijri, month: hijriMonth })!;
    expect(after).toMatchObject({ hijriYear: 1448, fasted: 4, ongoing: false });
    // Before Ramadan 1448 the most recent one is 1447, with nothing marked.
    expect(ramadanSummary(list, "2026-12-08", { toHijri, month: hijriMonth })).toMatchObject({ hijriYear: 1447, fasted: 0 });
  });

  it("counts qada fasts from the date the number was set, and validates the document", () => {
    const list: Entry[] = ["2026-11-30", "2026-12-02", "2026-12-05"].map((d) => ({ kind: "fast", ref: "qada", period: d, on: d }));
    expect(qadaDone(list, "2026-12-01")).toBe(2);
    expect(isStateName("fasting")).toBe(true);
    expect(parseFasting({ qadaOwed: 5, since: "2026-12-01" })).toEqual({ qadaOwed: 5, since: "2026-12-01" });
    for (const bad of [{ qadaOwed: -1, since: "2026-12-01" }, { qadaOwed: 1.5, since: "2026-12-01" }, { qadaOwed: 1, since: "x" }, null]) expect(parseFasting(bad)).toBeNull();
  });
});

describe("dayGlance", () => {
  const today = "2026-12-10";
  it("counts today's prayers, daily adhkar and pages", () => {
    const list = [
      { kind: "prayer", ref: "fajr", period: today, on: today },
      { kind: "prayer", ref: "dhuhr", period: today, on: today },
      { kind: "prayer", ref: "fajr", period: "2026-12-09", on: "2026-12-09" },
      { kind: "adhkar", ref: "morning", period: today, on: today },
      { kind: "adhkar", ref: "after_fajr", period: today, on: today },
      { kind: "quran_page", ref: "1", period: "k1", on: today },
      { kind: "quran_page", ref: "2", period: "k1", on: "2026-12-09" },
    ] as Entry[];
    const g = dayGlance(list, today);
    expect(g).toMatchObject({ prayers: 2, prayersTotal: 5, adhkar: 1, adhkarTotal: 4, pages: 1, plan: null });
  });
  it("shows today's portion when a plan is set", () => {
    const list = [{ kind: "khatma", ref: "plan-30", period: "k1", on: today }] as Entry[];
    expect(dayGlance(list, today).plan).toEqual({ read: 0, target: 21 });
  });
});
