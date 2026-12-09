import table from "./ummalqura.json";
import type { YMD } from "@/features/prayer/calc";
import { getSetting, setSetting, subscribeSettings } from "@/features/sync/settingsStore";

export type HijriDate = { year: number; month: number; day: number };

const starts: number[] = table.monthStartsEpochDays;
const DAY_MS = 86_400_000;

/**
 * Local adjustment, in days, for readers whose country starts the month on a
 * different day than Umm al-Qura (for example by local moon sighting).
 * +1 shows the Hijri date one day ahead of the table, -1 one day behind.
 * Kept in this browser only; every Hijri date on the site follows it.
 */
export const HIJRI_OFFSETS = [-2, -1, 0, 1, 2] as const;
/** The local adjustment follows the account when signed in (ADR 0015). */
export const getHijriOffset = (): number => {
  const v = getSetting("hijriOffset");
  return v !== undefined && (HIJRI_OFFSETS as readonly number[]).includes(v) ? v : 0;
};

export function setHijriOffset(value: number) {
  if (!(HIJRI_OFFSETS as readonly number[]).includes(value)) return;
  setSetting("hijriOffset", value);
}

export const subscribeHijriOffset = subscribeSettings;

/**
 * Gregorian civil date -> Umm al-Qura date (with the local adjustment), by table lookup only.
 * Returns null outside the table (before 1343-01-01 AH or on/after the start
 * of its last month, whose length the table does not give).
 */
export function toHijri({ year, month, day }: YMD): HijriDate | null {
  const epochDay = Math.floor(Date.UTC(year, month - 1, day) / DAY_MS) + getHijriOffset();
  if (epochDay < starts[0] || epochDay >= starts[starts.length - 1]) return null;
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= epochDay) lo = mid;
    else hi = mid - 1;
  }
  return { year: table.firstYear + Math.floor(lo / 12), month: (lo % 12) + 1, day: epochDay - starts[lo] + 1 };
}

export function formatHijri(h: HijriDate, monthNames: readonly string[], template: string, locale: string): string {
  const n = new Intl.NumberFormat(locale, { useGrouping: false });
  return template.replace("{day}", n.format(h.day)).replace("{month}", monthNames[h.month - 1]).replace("{year}", n.format(h.year));
}

/** First Gregorian day (UTC epoch day, with the local adjustment) and length of a Hijri month, from the table; null outside it. */
export function hijriMonth(year: number, month: number): { startEpochDay: number; length: number } | null {
  const i = (year - table.firstYear) * 12 + (month - 1);
  if (!Number.isInteger(i) || i < 0 || i + 1 >= starts.length) return null;
  return { startEpochDay: starts[i] - getHijriOffset(), length: starts[i + 1] - starts[i] };
}

export const shiftHijriMonth = (year: number, month: number, by: number) => {
  const i = year * 12 + (month - 1) + by;
  return { year: Math.floor(i / 12), month: (i % 12) + 1 };
};

export const epochDayToDate = (epochDay: number) => new Date(epochDay * DAY_MS);
