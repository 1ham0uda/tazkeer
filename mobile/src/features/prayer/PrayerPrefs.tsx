// The saved location and calculation choices, shared by the prayer-times and
// Qibla screens. Kept on this phone; signed in, they follow the account
// (document "prayer", coordinates rounded to about 1 km, ADR 0015, stage M4).
// `now` ticks every 30 seconds and when the app comes back to the foreground.
//
// When the location came from GPS, "follow" is on and the phone already allows
// location, the position is checked again on opening and on returning to the
// app; moving more than a few kilometres updates the location. It never asks
// for permission (AGENTS.md: ask at the point of need only).
import * as Location from "expo-location";
import { getCalendars } from "expo-localization";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { gpsLocation, shouldFollow } from "@tazkeer/core/location/gps";
import { PRAYER_STORAGE_KEY, parsePrefs, parsePrefsValue, type PrayerPrefs } from "@tazkeer/core/prayer/prefs";
import { markDirty } from "@/features/sync/dirty";
import { readText, writeText } from "@/lib/kv";
import { cities } from "./cities";

const RECHECK_MS = 5 * 60_000;
const UPDATED_KEY = "tazkeer-prayer-updated-v1";

/** When the prayer choices last changed on this phone (ms), for "newer copy wins". */
export const prayerUpdatedAt = () => Number(readText(UPDATED_KEY)) || 0;
export const readPrayerPrefs = () => parsePrefs(readText(PRAYER_STORAGE_KEY));
const reloaders = new Set<() => void>();
/** Saves the account's copy on this phone (no change mark) and shows it. */
export function applyPrayerFromAccount(p: PrayerPrefs, updatedAt: number) {
  writeText(PRAYER_STORAGE_KEY, JSON.stringify(parsePrefsValue(p)));
  writeText(UPDATED_KEY, String(updatedAt));
  reloaders.forEach((r) => r());
}

export type Moved = { from: string; to: string };

export const deviceTimeZone = () => getCalendars()[0]?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;

type Value = {
  prefs: PrayerPrefs;
  update: (p: PrayerPrefs) => void;
  now: Date;
  refresh: () => void;
  moved: Moved | null;
  dismissMoved: () => void;
};

const Ctx = createContext<Value | null>(null);

export function PrayerPrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<PrayerPrefs>(() => parsePrefs(readText(PRAYER_STORAGE_KEY)));
  const [now, setNow] = useState(() => new Date());
  const [moved, setMoved] = useState<Moved | null>(null);
  const prefsRef = useRef(prefs);
  const lastCheck = useRef(0);

  const update = useCallback((raw: PrayerPrefs) => {
    const next = parsePrefsValue(raw); // validates and rounds coordinates
    prefsRef.current = next;
    setPrefs(next);
    writeText(PRAYER_STORAGE_KEY, JSON.stringify(next));
    writeText(UPDATED_KEY, String(Date.now()));
    markDirty("prayer");
  }, []);

  useEffect(() => {
    const r = () => {
      const next = readPrayerPrefs();
      prefsRef.current = next;
      setPrefs(next);
    };
    reloaders.add(r);
    return () => {
      reloaders.delete(r);
    };
  }, []);

  const follow = useCallback(async () => {
    const p = prefsRef.current;
    if (!p.location || p.location.source !== "gps" || !p.autoLocation) return;
    if (Date.now() - lastCheck.current < RECHECK_MS) return;
    lastCheck.current = Date.now();
    try {
      const perm = await Location.getForegroundPermissionsAsync();
      if (perm.status !== "granted") return;
      const pos = await Location.getLastKnownPositionAsync({ maxAge: RECHECK_MS }) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      const current = prefsRef.current;
      const { latitude: lat, longitude: lon } = pos.coords;
      if (!shouldFollow(current.location, current.autoLocation, lat, lon)) return;
      const loc = gpsLocation(cities(), lat, lon, deviceTimeZone());
      if (!loc || !current.location) return;
      if (loc.name !== current.location.name) setMoved({ from: current.location.name, to: loc.name });
      update({ ...current, location: loc });
    } catch {
      // Position unavailable: keep the saved location.
    }
  }, [update]);

  useEffect(() => {
    void follow();
    const timer = setInterval(() => setNow(new Date()), 30_000);
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      setNow(new Date());
      void follow();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [follow]);

  const value = useMemo<Value>(
    () => ({ prefs, update, now, refresh: () => setNow(new Date()), moved, dismissMoved: () => setMoved(null) }),
    [prefs, update, now, moved],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrayerPrefs(): Value {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrayerPrefs outside PrayerPrefsProvider");
  return v;
}
