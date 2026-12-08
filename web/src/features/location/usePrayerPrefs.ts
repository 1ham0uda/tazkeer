"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadCities } from "@/features/prayer/cities";
import { PRAYER_STORAGE_KEY, emptyPrefs, parsePrefs, type PrayerPrefs } from "@/features/prayer/storage";
import { gpsLocation, locationAlreadyAllowed, shouldFollow } from "./gps";

/** How often the device position is checked again while the page is open or reopened. */
const RECHECK_MS = 5 * 60_000;

export type Moved = { from: string; to: string };

/**
 * The saved location and calculation choices, shared by the prayer-times and
 * Qibla pages. Stored only in this browser. `now` ticks every 30 seconds.
 *
 * When the location came from GPS and the browser already allows location,
 * the position is checked again on opening and on returning to the page; if
 * the device has moved more than a few kilometres the location follows it.
 * The check never asks for permission and nothing leaves the device.
 */
export function usePrayerPrefs() {
  const [ready, setReady] = useState(false);
  const [prefs, setPrefs] = useState<PrayerPrefs>(emptyPrefs);
  const [now, setNow] = useState(() => new Date());
  const [moved, setMoved] = useState<Moved | null>(null);
  const prefsRef = useRef(prefs);
  const lastCheck = useRef(0);

  const update = useCallback((next: PrayerPrefs) => {
    prefsRef.current = next;
    setPrefs(next);
    try {
      window.localStorage.setItem(PRAYER_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Not saved; still used for this visit.
    }
  }, []);

  const follow = useCallback(async () => {
    const p = prefsRef.current;
    if (!p.location || p.location.source !== "gps" || !p.autoLocation) return;
    if (Date.now() - lastCheck.current < RECHECK_MS) return;
    lastCheck.current = Date.now();
    if (!(await locationAlreadyAllowed())) return;
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const current = prefsRef.current;
        const { latitude: lat, longitude: lon } = pos.coords;
        if (!shouldFollow(current.location, current.autoLocation, lat, lon)) return;
        try {
          const loc = gpsLocation(await loadCities(), lat, lon, Intl.DateTimeFormat().resolvedOptions().timeZone);
          if (!loc || !current.location) return;
          if (loc.name !== current.location.name) setMoved({ from: current.location.name, to: loc.name });
          update({ ...current, location: loc });
        } catch {
          // City list unavailable: keep the saved location.
        }
      },
      () => {},
      { enableHighAccuracy: false, timeout: 20_000, maximumAge: RECHECK_MS },
    );
  }, [update]);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(PRAYER_STORAGE_KEY);
    } catch {
      // Storage unavailable: start empty.
    }
    const initial = parsePrefs(stored);
    prefsRef.current = initial;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read saved choice after hydration
    setPrefs(initial);
    setReady(true);
    void follow();
    const tick = () => setNow(new Date());
    const onVisible = () => {
      tick();
      if (document.visibilityState === "visible") void follow();
    };
    const timer = window.setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [follow]);

  const refresh = useCallback(() => setNow(new Date()), []);
  const dismissMoved = useCallback(() => setMoved(null), []);

  return { ready, prefs, update, now, refresh, moved, dismissMoved };
}
