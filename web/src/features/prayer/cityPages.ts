import data from "@/data/prayer-cities.json";
import type { Locale } from "@/i18n/config";
import { addDays, computeDay, dateInZone, type DayTimes, type YMD } from "./calc";
import { countryDefault } from "./defaults";

/** A city with its own prayer-times page (scripts/prayer-cities). */
export type PrayerCity = { slug: string; en: string; ar: string; cc: string; lat: number; lon: number; tz: string };

export const prayerCities = data.cities as PrayerCity[];
export const findPrayerCity = (slug: string) => prayerCities.find((c) => c.slug === slug);
export const cityName = (c: PrayerCity, locale: Locale) => (locale === "ar" ? c.ar : c.en);

/** Countries in the order of the list (Arab countries first), each with its cities. */
export function citiesByCountry(): { cc: string; cities: PrayerCity[] }[] {
  const out = new Map<string, PrayerCity[]>();
  for (const c of prayerCities) out.set(c.cc, [...(out.get(c.cc) ?? []), c]);
  return [...out].map(([cc, cities]) => ({ cc, cities }));
}

export function countryLabel(cc: string, locale: Locale): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(cc) ?? cc;
  } catch {
    return cc;
  }
}

/** The country's usual method and Asr school, as the prayer-times tool uses by default. */
export function citySettings(c: PrayerCity) {
  const d = countryDefault(c.cc);
  return { method: d.method, madhab: d.madhab, highLatitude: "auto" as const };
}

/** Today in the city's time zone, its times, and every day of the current month. */
export function cityTimes(c: PrayerCity, now = new Date()): { today: YMD; times: DayTimes; month: { ymd: YMD; times: DayTimes }[] } {
  const s = citySettings(c);
  const today = dateInZone(now, c.tz);
  const month: { ymd: YMD; times: DayTimes }[] = [];
  for (let d: YMD = { ...today, day: 1 }; d.month === today.month; d = addDays(d, 1)) month.push({ ymd: d, times: computeDay(c.lat, c.lon, d, s) });
  return { today, times: month[today.day - 1].times, month };
}
