import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes } from "adhan";
import type { HighLatitudeKey, MadhabKey, MethodKey, PrayerKey } from "./methods";

export type CalcSettings = {
  method: MethodKey;
  madhab: MadhabKey;
  highLatitude: HighLatitudeKey;
};

export type DayTimes = Record<PrayerKey, Date | null>;

export type YMD = { year: number; month: number; day: number };

/** The calendar date at `instant` in the IANA time zone `timeZone`. */
export function dateInZone(instant: Date, timeZone: string): YMD {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

export function addDays({ year, month, day }: YMD, days: number): YMD {
  const d = new Date(Date.UTC(year, month - 1, day + days));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/**
 * Prayer times for one calendar day at a place. adhan reads the day from the
 * Date's local year/month/day fields, so the day is passed as a local date;
 * the returned instants are absolute and are formatted in the place's zone.
 */
export function computeDay(lat: number, lon: number, ymd: YMD, settings: CalcSettings): DayTimes {
  const coordinates = new Coordinates(lat, lon);
  const params = CalculationMethod[settings.method]();
  params.madhab = settings.madhab === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  params.highLatitudeRule =
    settings.highLatitude === "auto" ? HighLatitudeRule.recommended(coordinates) : settings.highLatitude;
  const times = new PrayerTimes(coordinates, new Date(ymd.year, ymd.month - 1, ymd.day), params);
  const valid = (d: Date) => (Number.isNaN(d.getTime()) ? null : d);
  return {
    fajr: valid(times.fajr),
    sunrise: valid(times.sunrise),
    dhuhr: valid(times.dhuhr),
    asr: valid(times.asr),
    maghrib: valid(times.maghrib),
    isha: valid(times.isha),
  };
}

const obligatory: PrayerKey[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

/** The next obligatory prayer after `now`, looking into tomorrow after Isha. */
export function nextPrayer(now: Date, today: DayTimes, tomorrow: DayTimes): { key: PrayerKey; at: Date } | null {
  for (const key of obligatory) {
    const at = today[key];
    if (at && at.getTime() > now.getTime()) return { key, at };
  }
  const fajr = tomorrow.fajr;
  return fajr ? { key: "fajr", at: fajr } : null;
}

export function formatTime(instant: Date, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone }).format(instant);
}
