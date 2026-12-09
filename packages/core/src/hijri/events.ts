import { hijriMonth, toHijri } from "./hijri";

/**
 * Seasonal dates on the Umm al-Qura calendar (calendar facts only, no text
 * about their merits). Ranges are inclusive Hijri days; a local start may
 * differ by sighting, which the page states.
 */
export type EventKey = "ramadan" | "lastTen" | "eidFitr" | "dhulHijjahTen" | "arafah" | "eidAdha" | "newYear" | "ashura";
type Def = { key: EventKey; month: number; from: number; to?: number | "end" };

export const EVENTS: Def[] = [
  { key: "ramadan", month: 9, from: 1, to: "end" },
  { key: "lastTen", month: 9, from: 21, to: "end" },
  { key: "eidFitr", month: 10, from: 1 },
  { key: "dhulHijjahTen", month: 12, from: 1, to: 10 },
  { key: "arafah", month: 12, from: 9 },
  { key: "eidAdha", month: 12, from: 10 },
  { key: "newYear", month: 1, from: 1 },
  { key: "ashura", month: 1, from: 10 },
];

export type Upcoming = { key: EventKey; month: number; startEpochDay: number; endEpochDay: number; hijriYear: number; daysLeft: number; ongoing: boolean; dayOf: number };

/** The next (or current) occurrence of each event, soonest first. `today` is an epoch day. */
export function upcomingEvents(today: number, offset = 0): Upcoming[] {
  const d = new Date(today * 86_400_000);
  const h = toHijri({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }, offset);
  if (!h) return [];
  const out: Upcoming[] = [];
  for (const e of EVENTS) {
    for (const year of [h.year, h.year + 1]) {
      const m = hijriMonth(year, e.month, offset);
      if (!m) continue;
      const start = m.startEpochDay + e.from - 1;
      const last = e.to === "end" ? m.length : (e.to ?? e.from);
      const end = m.startEpochDay + Math.min(last, m.length) - 1;
      if (end < today) continue;
      out.push({ key: e.key, month: e.month, startEpochDay: start, endEpochDay: end, hijriYear: year, daysLeft: Math.max(0, start - today), ongoing: start <= today, dayOf: today - start + 1 });
      break;
    }
  }
  return out.sort((a, b) => a.startEpochDay - b.startEpochDay || a.endEpochDay - b.endEpochDay);
}
