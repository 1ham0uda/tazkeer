"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadCities } from "@/features/prayer/cities";
import { hasAuthHint } from "@/features/account/client";
import { PRAYER_STORAGE_KEY, emptyPrefs, parsePrefs, parsePrefsValue, type PrayerPrefs } from "@/features/prayer/storage";
import { fetchState, pushState } from "@/features/sync/client";
import { gpsLocation, locationAlreadyAllowed, shouldFollow } from "./gps";

const UPDATED_KEY = "tazkeer-prayer-updated";
const storedTime = () => {
  try {
    return Number(window.localStorage.getItem(UPDATED_KEY)) || 0;
  } catch {
    return 0;
  }
};

/** After signing out: the location is account data, so this browser forgets it. */
export function forgetPrayerPrefs() {
  try {
    window.localStorage.removeItem(PRAYER_STORAGE_KEY);
    window.localStorage.removeItem(UPDATED_KEY);
  } catch {}
}

/** How often the device position is checked again while the page is open or reopened. */
const RECHECK_MS = 5 * 60_000;

export type Moved = { from: string; to: string };

/**
 * The saved location and calculation choices, shared by the prayer-times and
 * Qibla pages. Kept in this browser and, when signed in, in the account
 * document "prayer" (newer copy wins; coordinates rounded to about 1 km, ADR 0015).
 * `now` ticks every 30 seconds.
 *
 * When the location came from GPS and the browser already allows location,
 * the position is checked again on opening and on returning to the page; if
 * the device has moved more than a few kilometres the location follows it, and
 * so does the account. The check never asks for permission.
 */
export function usePrayerPrefs() {
  const [ready, setReady] = useState(false);
  const [prefs, setPrefs] = useState<PrayerPrefs>(emptyPrefs);
  const [now, setNow] = useState(() => new Date());
  const [moved, setMoved] = useState<Moved | null>(null);
  const prefsRef = useRef(prefs);
  const lastCheck = useRef(0);

  const save = useCallback((next: PrayerPrefs, updatedAt: number) => {
    prefsRef.current = next;
    setPrefs(next);
    try {
      window.localStorage.setItem(PRAYER_STORAGE_KEY, JSON.stringify(next));
      window.localStorage.setItem(UPDATED_KEY, String(updatedAt));
    } catch {
      // Not saved; still used for this visit.
    }
  }, []);

  const update = useCallback(
    (raw: PrayerPrefs) => {
      const next = parsePrefsValue(raw); // rounds the coordinates
      const at = Date.now();
      save(next, at);
      if (hasAuthHint()) void pushState("prayer", next, at);
    },
    [save],
  );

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
    let cancelled = false;
    (async () => {
      // Signed in: the account's copy if it is newer, otherwise this browser's is sent to it.
      if (hasAuthHint()) {
        const localAt = storedTime();
        const remote = await fetchState<PrayerPrefs>("prayer");
        if (cancelled) return;
        if (remote && remote.data && remote.updatedAt > localAt) save(parsePrefsValue(remote.data), remote.updatedAt);
        else if (remote && initial.location && (localAt > remote.updatedAt || !remote.data)) void pushState("prayer", initial, localAt || Date.now());
      }
      setReady(true);
      void follow();
    })();
    const tick = () => setNow(new Date());
    const onVisible = () => {
      tick();
      if (document.visibilityState === "visible") void follow();
    };
    const timer = window.setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [follow, save]);

  const refresh = useCallback(() => setNow(new Date()), []);
  const dismissMoved = useCallback(() => setMoved(null), []);

  return { ready, prefs, update, now, refresh, moved, dismissMoved };
}
