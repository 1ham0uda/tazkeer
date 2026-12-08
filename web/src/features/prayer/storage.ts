import { highLatitudeKeys, isMethodKey, madhabKeys, type HighLatitudeKey, type MadhabKey, type MethodKey } from "./methods";

/** Saved only in this browser's localStorage; never sent to a server. */
export type SavedLocation = {
  source: "gps" | "city";
  name: string;
  countryCode: string;
  lat: number;
  lon: number;
  timeZone: string;
};

export type PrayerPrefs = {
  location: SavedLocation | null;
  /** null = use the country default */
  method: MethodKey | null;
  madhab: MadhabKey | null;
  highLatitude: HighLatitudeKey;
  /** Follow the device when a GPS location was chosen (default on). */
  autoLocation: boolean;
};

export const PRAYER_STORAGE_KEY = "tazkeer-prayer-v1";

export const emptyPrefs: PrayerPrefs = { location: null, method: null, madhab: null, highLatitude: "auto", autoLocation: true };

function isFiniteIn(n: unknown, min: number, max: number): n is number {
  return typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
}

function isTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || tz.length === 0) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function parsePrefs(raw: string | null): PrayerPrefs {
  if (!raw) return emptyPrefs;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return emptyPrefs;
  }
  if (!value || typeof value !== "object") return emptyPrefs;
  const v = value as Record<string, unknown>;
  const loc = v.location as Record<string, unknown> | null | undefined;
  const location: SavedLocation | null =
    loc &&
    (loc.source === "gps" || loc.source === "city") &&
    typeof loc.name === "string" &&
    typeof loc.countryCode === "string" &&
    /^[A-Z]{2}$/.test(loc.countryCode) &&
    isFiniteIn(loc.lat, -90, 90) &&
    isFiniteIn(loc.lon, -180, 180) &&
    isTimeZone(loc.timeZone)
      ? { source: loc.source, name: loc.name.slice(0, 120), countryCode: loc.countryCode, lat: loc.lat, lon: loc.lon, timeZone: loc.timeZone }
      : null;
  return {
    location,
    method: isMethodKey(v.method) ? v.method : null,
    madhab: (madhabKeys as readonly unknown[]).includes(v.madhab) ? (v.madhab as MadhabKey) : null,
    highLatitude: (highLatitudeKeys as readonly unknown[]).includes(v.highLatitude) ? (v.highLatitude as HighLatitudeKey) : "auto",
    autoLocation: v.autoLocation !== false,
  };
}
