import { describe, expect, it } from "vitest";
import { reminderEmail } from "@/features/reminders/emails";
import { localNow, pickReminder, type ReminderFacts } from "@/features/reminders/rules";

const base: ReminderFacts = { today: "2026-12-09", hour: 12, prayerDays: [], khatma: null, sent: [] };
const days = (from: string, n: number) => Array.from({ length: n }, (_, i) => new Date(Date.parse(from) + i * 86_400_000).toISOString().slice(0, 10));

describe("khatma reminder", () => {
  const khatma = { current: 1, pagesRead: 100, planDays: 30, planSetOn: "2026-12-01", readDays: ["2026-12-07"] };

  it("is sent when yesterday's portion was not read and nothing is read today", () => {
    const r = pickReminder({ ...base, khatma });
    expect(r).toMatchObject({ kind: "khatma_missed", ref: "k1:2026-12-08", pagesLeft: 504, daysLeft: 22 });
    expect(r && "todayTarget" in r && r.todayTarget).toBe(Math.ceil(504 / 22));
  });

  it("is not sent if something was read yesterday or today", () => {
    expect(pickReminder({ ...base, khatma: { ...khatma, readDays: ["2026-12-08"] } })).toBeNull();
    expect(pickReminder({ ...base, khatma: { ...khatma, readDays: ["2026-12-09"] } })).toBeNull();
  });

  it("is not sent before the plan started, after it ended, or when the khatma is complete", () => {
    expect(pickReminder({ ...base, khatma: { ...khatma, planSetOn: "2026-12-09" } })).toBeNull();
    expect(pickReminder({ ...base, khatma: { ...khatma, planSetOn: "2026-11-01", planDays: 30 } })).toBeNull();
    expect(pickReminder({ ...base, khatma: { ...khatma, pagesRead: 604 } })).toBeNull();
  });

  it("waits at least three days between khatma reminders", () => {
    expect(pickReminder({ ...base, khatma, sent: [{ kind: "khatma_missed", ref: "k1:2026-12-06", on: "2026-12-07" }] })).toBeNull();
    expect(pickReminder({ ...base, khatma, sent: [{ kind: "khatma_missed", ref: "k1:2026-12-05", on: "2026-12-06" }] })).not.toBeNull();
  });
});

describe("prayer reminder", () => {
  const habit = days("2026-11-20", 10); // recorded daily until 29 November

  it("is sent to someone who used to record prayers, after a short gap, once per gap", () => {
    const facts = { ...base, today: "2026-12-02", prayerDays: habit };
    expect(pickReminder(facts)).toEqual({ kind: "prayer_gap", ref: "2026-11-29", days: 3 });
    expect(pickReminder({ ...facts, today: "2026-12-06", sent: [{ kind: "prayer_gap", ref: "2026-11-29", on: "2026-12-02" }] })).toBeNull();
  });

  it("leaves alone people who rarely recorded, who are recording, or who stopped long ago", () => {
    expect(pickReminder({ ...base, today: "2026-12-02", prayerDays: days("2026-11-26", 4) })).toBeNull();
    expect(pickReminder({ ...base, today: "2026-11-30", prayerDays: habit })).toBeNull();
    expect(pickReminder({ ...base, today: "2026-12-20", prayerDays: habit })).toBeNull();
  });
});

describe("pacing", () => {
  it("sends only in local daytime and never two days in a row", () => {
    const facts = { ...base, today: "2026-12-02", prayerDays: days("2026-11-20", 10) };
    expect(pickReminder({ ...facts, hour: 8 })).toBeNull();
    expect(pickReminder({ ...facts, hour: 21 })).toBeNull();
    expect(pickReminder({ ...facts, sent: [{ kind: "khatma_missed", ref: "k1:x", on: "2026-12-01" }] })).toBeNull();
  });

  it("reads the local date and hour in the user's time zone", () => {
    const now = new Date("2026-12-08T23:30:00Z");
    expect(localNow(now, "Africa/Cairo")).toEqual({ today: "2026-12-09", hour: 1 });
    expect(localNow(now, "America/New_York")).toEqual({ today: "2026-12-08", hour: 18 });
    expect(localNow(now, null)).toEqual({ today: "2026-12-08", hour: 23 });
    expect(localNow(now, "Not/AZone")).toEqual({ today: "2026-12-08", hour: 23 });
  });
});

describe("reminder email", () => {
  const unsubscribe = "https://tazkeer.app/ar/account/reminders#t=tok";
  for (const locale of ["ar", "en"] as const)
    it(`links to the tracker, the stop page and the account (${locale})`, () => {
      const m = reminderEmail({ locale, reminder: { kind: "prayer_gap", ref: "x", days: 4 }, name: "<b>Sam</b>", base: "https://tazkeer.app", unsubscribe });
      const hrefs = [...m.html.matchAll(/href="([^"]+)"/g)].map((x) => x[1]);
      expect(hrefs).toEqual([`https://tazkeer.app/${locale}/tracker`, unsubscribe, `https://tazkeer.app/${locale}/account`]);
      expect(m.html).not.toContain("<b>Sam");
      expect(m.text).toContain(unsubscribe);
    });

  it("uses the right Arabic word for the number of days", () => {
    const say = (days: number) => reminderEmail({ locale: "ar", reminder: { kind: "prayer_gap", ref: "x", days }, name: "س", base: "", unsubscribe }).text;
    const nf = new Intl.NumberFormat("ar");
    expect(say(4)).toContain(`${nf.format(4)} أيام`);
    expect(say(12)).toContain(`${nf.format(12)} يومًا`);
  });
});
