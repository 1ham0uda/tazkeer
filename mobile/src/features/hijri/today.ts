import { dateInZone, type YMD } from "@tazkeer/core/prayer/calc";
import { deviceTimeZone } from "@/features/prayer/PrayerPrefs";

const DAY_MS = 86_400_000;

/** Today's date on this phone, and its day number since 1970 (as the website uses). */
export function localToday(now = new Date()): { ymd: YMD; epochDay: number } {
  const ymd = dateInZone(now, deviceTimeZone());
  return { ymd, epochDay: Math.floor(Date.UTC(ymd.year, ymd.month - 1, ymd.day) / DAY_MS) };
}
