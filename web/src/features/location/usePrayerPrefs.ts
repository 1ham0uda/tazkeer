"use client";

import { useCallback, useEffect, useState } from "react";
import { PRAYER_STORAGE_KEY, emptyPrefs, parsePrefs, type PrayerPrefs } from "@/features/prayer/storage";

/**
 * The saved location and calculation choices, shared by the prayer-times and
 * Qibla pages. Stored only in this browser. `now` ticks every 30 seconds.
 */
export function usePrayerPrefs() {
  const [ready, setReady] = useState(false);
  const [prefs, setPrefs] = useState<PrayerPrefs>(emptyPrefs);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(PRAYER_STORAGE_KEY);
    } catch {
      // Storage unavailable: start empty.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read saved choice after hydration
    setPrefs(parsePrefs(stored));
    setReady(true);
    const tick = () => setNow(new Date());
    const timer = window.setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  const refresh = useCallback(() => setNow(new Date()), []);

  const update = useCallback((next: PrayerPrefs) => {
    setPrefs(next);
    try {
      window.localStorage.setItem(PRAYER_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Not saved; still used for this visit.
    }
  }, []);

  return { ready, prefs, update, now, refresh };
}
