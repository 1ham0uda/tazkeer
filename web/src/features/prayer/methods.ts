import { CalculationMethod } from "adhan";

// Calculation presets offered to users (adhan-js 4.4.6, METHODS.md). "Other"
// is excluded because it has no angles of its own.
export const methodKeys = [
  "MuslimWorldLeague",
  "Egyptian",
  "Karachi",
  "UmmAlQura",
  "Dubai",
  "MoonsightingCommittee",
  "NorthAmerica",
  "Kuwait",
  "Qatar",
  "Singapore",
  "Tehran",
  "Turkey",
] as const satisfies readonly (keyof typeof CalculationMethod)[];

export type MethodKey = (typeof methodKeys)[number];

export function isMethodKey(value: unknown): value is MethodKey {
  return typeof value === "string" && (methodKeys as readonly string[]).includes(value);
}

export const madhabKeys = ["shafi", "hanafi"] as const;
export type MadhabKey = (typeof madhabKeys)[number];

export const highLatitudeKeys = ["auto", "middleofthenight", "seventhofthenight", "twilightangle"] as const;
export type HighLatitudeKey = (typeof highLatitudeKeys)[number];

export const prayerKeys = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"] as const;
export type PrayerKey = (typeof prayerKeys)[number];
