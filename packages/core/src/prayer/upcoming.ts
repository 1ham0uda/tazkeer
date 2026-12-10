import { addDays, computeDay, dateInZone, type CalcSettings } from "./calc";
import type { PrayerKey } from "./methods";

const OBLIGATORY: PrayerKey[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

/**
 * Every obligatory prayer after `now` at a place, over the next `days` days,
 * in order (used for the phone's widget timeline).
 */
export function upcomingPrayers(place: { lat: number; lon: number; timeZone: string }, settings: CalcSettings, now: Date, days: number): { key: PrayerKey; at: Date }[] {
  const today = dateInZone(now, place.timeZone);
  const list: { key: PrayerKey; at: Date }[] = [];
  for (let d = 0; d <= days; d++) {
    const times = computeDay(place.lat, place.lon, addDays(today, d), settings);
    for (const key of OBLIGATORY) {
      const at = times[key];
      if (at && at.getTime() > now.getTime()) list.push({ key, at });
    }
  }
  return list.sort((a, b) => a.at.getTime() - b.at.getTime());
}
