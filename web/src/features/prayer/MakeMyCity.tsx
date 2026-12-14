"use client";

import { useRouter } from "next/navigation";
import { PRAYER_STORAGE_KEY, parsePrefs, parsePrefsValue } from "./storage";
import type { PrayerCity } from "./cityPages";

const UPDATED_KEY = "tazkeer-prayer-updated"; // as in location/usePrayerPrefs.ts

/** Saves this city as the visitor's place (this browser; the account follows on the next visit) and opens the prayer-times tool. */
export function MakeMyCity({ city, name, label, locale }: { city: PrayerCity; name: string; label: string; locale: string }) {
  const router = useRouter();
  const choose = () => {
    try {
      const prefs = parsePrefs(window.localStorage.getItem(PRAYER_STORAGE_KEY));
      const next = parsePrefsValue({
        ...prefs,
        location: { source: "city", name, countryCode: city.cc, lat: city.lat, lon: city.lon, timeZone: city.tz },
      });
      window.localStorage.setItem(PRAYER_STORAGE_KEY, JSON.stringify(next));
      window.localStorage.setItem(UPDATED_KEY, String(Date.now()));
    } catch {
      // Storage unavailable: the tool will ask for the city.
    }
    router.push(`/${locale}/prayer-times`);
  };
  return (
    <button type="button" className="button button-primary" onClick={choose}>
      {label}
    </button>
  );
}
