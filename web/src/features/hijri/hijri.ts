import table from "./ummalqura.json";
import type { YMD } from "@/features/prayer/calc";

export type HijriDate = { year: number; month: number; day: number };

const starts: number[] = table.monthStartsEpochDays;
const DAY_MS = 86_400_000;

/**
 * Gregorian civil date -> Umm al-Qura date, by table lookup only.
 * Returns null outside the table (before 1343-01-01 AH or on/after the start
 * of its last month, whose length the table does not give).
 */
export function toHijri({ year, month, day }: YMD): HijriDate | null {
  const epochDay = Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);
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

/** First Gregorian day (UTC epoch day) and length of a Hijri month, from the table; null outside it. */
export function hijriMonth(year: number, month: number): { startEpochDay: number; length: number } | null {
  const i = (year - table.firstYear) * 12 + (month - 1);
  if (!Number.isInteger(i) || i < 0 || i + 1 >= starts.length) return null;
  return { startEpochDay: starts[i], length: starts[i + 1] - starts[i] };
}

export const shiftHijriMonth = (year: number, month: number, by: number) => {
  const i = year * 12 + (month - 1) + by;
  return { year: Math.floor(i / 12), month: (i % 12) + 1 };
};

export const epochDayToDate = (epochDay: number) => new Date(epochDay * DAY_MS);
