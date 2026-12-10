// Account sync on the phone (stage M4), with the website's documents and rules
// (ADR 0008, 0010, 0015): today's counts, tasbih, prayer choices, settings,
// Quran bookmarks, the last reading place, listening time (stage M5), and the
// tracker record and qada count (stage M6).
//
// - Whole documents: the newer copy wins. Changes not yet sent from this
//   phone are merged instead of dropped (counts: larger value per key;
//   tasbih: by id), as the website does for a guest joining an account.
// - Settings merge field by field.
// - Bookmarks: queued changes are sent in order, then the account's list is
//   taken. At sign-in, bookmarks saved on the phone are added to the account.
// - Changes made with no connection stay marked and are sent at the next
//   chance: after a change, when the app comes back, and every minute while
//   something waits.
// Nothing is sent while signed out.
import { parsePrefsValue, type PrayerPrefs } from "@tazkeer/core/prayer/prefs";
import { parseSettings } from "@tazkeer/core/sync/settings";
import { countsName, maxMerge, mergeTasbih, parseCounts, parseFasting, parseTasbih, type Counts, type Fasting, type Tasbih } from "@tazkeer/core/sync/state";
import { AppState } from "react-native";
import { useSyncExternalStore } from "react";
import { api } from "@/features/account/api";
import { syncListening } from "@/features/audio/listening";
import { fastingDoc, setFastingFromAccount } from "@/features/tracker/fasting";
import { syncTracker } from "@/features/tracker/store";
import { signedIn } from "@/features/account/session";
import { countsToday, setCountsFromAccount } from "@/features/counts/counts";
import { applyPrayerFromAccount, prayerUpdatedAt, readPrayerPrefs } from "@/features/prayer/PrayerPrefs";
import { bookmarkQueue, bookmarks, lastPlace, readerPrefs, type Bookmark } from "@/features/quran/reading";
import { setTasbihFromAccount, tasbihDoc } from "@/features/tasbih/store";
import { anyDirty, clearDirty, isDirty, markDirty, markDirtyQuiet, onDirty, type DocName } from "./dirty";
import { applySettings, settingsDoc } from "./settings";

class Offline extends Error {}

type Remote<T> = { data: T | null; updatedAt: number };
async function getState<T>(name: string): Promise<Remote<T>> {
  const r = await api<Remote<T>>(`/api/state?name=${encodeURIComponent(name)}`);
  if (!r.ok) throw new Offline(r.error);
  return r.data;
}
/** PUT a document; returns the account's newer copy if it refused this one. */
async function putState<T>(name: string, data: T, updatedAt: number): Promise<Remote<T> | null> {
  const r = await api<{ ok: boolean; data?: T; updatedAt: number }>("/api/state", { method: "PUT", body: { name, data, updatedAt } });
  if (!r.ok) throw new Offline(r.error);
  return r.data.ok ? null : { data: r.data.data ?? null, updatedAt: r.data.updatedAt };
}

// ---- Documents --------------------------------------------------------------

async function syncCounts(join: boolean) {
  const local = countsToday();
  const name = countsName(local.date);
  const remote = await getState<Counts>(name);
  const remoteCounts = (remote.data && parseCounts(remote.data)) || {};
  const now = countsToday();
  if (now.date !== local.date) return; // midnight passed meanwhile; next run
  const unsent = isDirty("counts");
  clearDirty("counts");
  if (join || now.guest || (unsent && remote.updatedAt > now.updatedAt)) {
    const merged = { date: now.date, counts: maxMerge(remoteCounts, now.counts), updatedAt: Date.now(), guest: false };
    setCountsFromAccount(merged);
    const newer = await putState(name, merged.counts, merged.updatedAt);
    if (newer?.data) setCountsFromAccount({ ...merged, counts: parseCounts(newer.data) ?? merged.counts, updatedAt: newer.updatedAt });
  } else if (remote.updatedAt > now.updatedAt) setCountsFromAccount({ ...now, counts: remoteCounts, updatedAt: remote.updatedAt, guest: false });
  else if (now.updatedAt > remote.updatedAt) {
    const newer = await putState(name, now.counts, now.updatedAt);
    if (newer?.data) setCountsFromAccount({ ...now, counts: parseCounts(newer.data) ?? now.counts, updatedAt: newer.updatedAt, guest: false });
  }
}

async function syncTasbih(join: boolean) {
  const remote = await getState<Tasbih[]>("tasbih");
  const remoteItems = (remote.data && parseTasbih(remote.data)) || [];
  const now = tasbihDoc();
  const unsent = isDirty("tasbih");
  clearDirty("tasbih");
  if (join || now.guest || (unsent && remote.updatedAt > now.updatedAt)) {
    const merged = { items: mergeTasbih(remoteItems, now.items), updatedAt: Date.now(), guest: false };
    setTasbihFromAccount(merged);
    const newer = await putState("tasbih", merged.items, merged.updatedAt);
    if (newer?.data) setTasbihFromAccount({ items: parseTasbih(newer.data) ?? merged.items, updatedAt: newer.updatedAt, guest: false });
  } else if (remote.updatedAt > now.updatedAt) setTasbihFromAccount({ items: remoteItems, updatedAt: remote.updatedAt, guest: false });
  else if (now.updatedAt > remote.updatedAt) {
    const newer = await putState("tasbih", now.items, now.updatedAt);
    if (newer?.data) setTasbihFromAccount({ items: parseTasbih(newer.data) ?? now.items, updatedAt: newer.updatedAt, guest: false });
  }
}

async function syncPrayer() {
  const remote = await getState<PrayerPrefs>("prayer");
  const localAt = prayerUpdatedAt();
  const local = readPrayerPrefs();
  clearDirty("prayer");
  if (remote.data && remote.updatedAt > localAt) applyPrayerFromAccount(parsePrefsValue(remote.data), remote.updatedAt);
  else if (local.location && (localAt > remote.updatedAt || !remote.data)) {
    // parsePrefsValue rounds the coordinates to about 1 km before they leave the phone.
    const newer = await putState("prayer", parsePrefsValue(local), localAt || Date.now());
    if (newer?.data) applyPrayerFromAccount(parsePrefsValue(newer.data), newer.updatedAt);
  }
}

async function syncFasting() {
  const remote = await getState<Fasting>("fasting");
  const local = fastingDoc();
  clearDirty("fasting");
  if (remote.updatedAt > local.updatedAt) setFastingFromAccount(remote.data ? parseFasting(remote.data) : null, remote.updatedAt);
  else if (local.updatedAt > remote.updatedAt && local.value) {
    const newer = await putState("fasting", local.value, local.updatedAt);
    if (newer) setFastingFromAccount(newer.data ? parseFasting(newer.data) : null, newer.updatedAt);
  }
}

async function syncSettings() {
  const remote = await getState<unknown>("settings");
  applySettings(parseSettings(remote.data) ?? {});
  clearDirty("settings");
  const mine = settingsDoc();
  const r = await api<{ ok: boolean; data?: unknown }>("/api/state", { method: "PUT", body: { name: "settings", data: mine, updatedAt: Date.now() } });
  if (!r.ok) throw new Offline(r.error);
  const merged = parseSettings(r.data.data);
  if (merged) applySettings(merged);
}

type RemoteBookmark = { surah: number; ayah: number; page: number; createdAt: string };
async function syncBookmarks(join: boolean) {
  if (join) {
    // Bookmarks saved before signing in join the account (duplicates are ignored there).
    for (const b of bookmarks.get()) bookmarkQueue.set((q) => (q.some((o) => o.s === b.s && o.a === b.a) ? q : [...q, { op: "add", s: b.s, a: b.a, p: b.p }]));
  }
  clearDirty("bookmarks");
  while (bookmarkQueue.get().length) {
    const op = bookmarkQueue.get()[0];
    const r =
      op.op === "add"
        ? await api("/api/quran/bookmarks", { method: "POST", body: { surah: op.s, ayah: op.a, page: op.p } })
        : await api("/api/quran/bookmarks", { method: "DELETE", body: { surah: op.s, ayah: op.a } });
    // A refused change (for example the 1,000 limit) is dropped; a network failure waits.
    if (!r.ok && (r.status === 0 || r.status >= 500 || r.status === 401)) throw new Offline(r.error);
    bookmarkQueue.set((q) => q.slice(1));
  }
  const r = await api<{ bookmarks: RemoteBookmark[] }>("/api/quran/bookmarks");
  if (!r.ok) throw new Offline(r.error);
  if (bookmarkQueue.get().length) return; // a change arrived meanwhile; the next run sends it
  const list: Bookmark[] = r.data.bookmarks.map((b) => ({ s: b.surah, a: b.ayah, p: b.page, at: new Date(b.createdAt).toISOString() }));
  bookmarks.set(list);
}

type RemotePosition = { surah: number; ayah: number; page: number; updatedAt: string } | null;
async function syncPosition() {
  const r = await api<{ position: RemotePosition }>("/api/quran/position");
  if (!r.ok) throw new Offline(r.error);
  const remote = r.data.position;
  const local = lastPlace.get();
  const remoteAt = remote ? Date.parse(remote.updatedAt) : 0;
  const localAt = local ? Date.parse(local.at) : 0;
  clearDirty("position");
  if (remote && remoteAt > localAt) lastPlace.set({ surah: remote.surah, ayah: remote.ayah, page: remote.page, at: new Date(remoteAt).toISOString() });
  else if (local && localAt > remoteAt) {
    const w = await api("/api/quran/position", { method: "PUT", body: { surah: local.surah, ayah: local.ayah, page: local.page } });
    if (!w.ok) throw new Offline(w.error);
  }
}

const RUNNERS: Record<DocName, (join: boolean) => Promise<void>> = {
  // Listening time is added up by the account, so joining needs no special case.
  listening: () => syncListening((msg) => new Offline(msg)),
  // The tracker sends its queue in order, then takes the account's copy (like the website).
  tracker: () => syncTracker((msg) => new Offline(msg)),
  fasting: syncFasting,
  counts: syncCounts,
  tasbih: syncTasbih,
  prayer: syncPrayer,
  settings: syncSettings,
  bookmarks: syncBookmarks,
  position: syncPosition,
};
const ALL = Object.keys(RUNNERS) as DocName[];

// ---- Scheduling and status ---------------------------------------------------

export type SyncStatus = { running: boolean; lastOk: number | null; offline: boolean };
let status: SyncStatus = { running: false, lastOk: null, offline: false };
const listeners = new Set<() => void>();
const setStatus = (s: Partial<SyncStatus>) => {
  status = { ...status, ...s };
  listeners.forEach((l) => l());
};
export const useSyncStatus = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
  );

let running: Promise<void> | null = null;
let again: { names: Set<DocName>; join: boolean } | null = null;

/** Syncs the given documents (all by default). `join` = right after signing in. */
export function syncNow(names: DocName[] = ALL, join = false): Promise<void> {
  if (!signedIn()) return Promise.resolve();
  if (running) {
    again = { names: new Set([...(again?.names ?? []), ...names]), join: join || !!again?.join };
    return running;
  }
  setStatus({ running: true });
  running = (async () => {
    let failed = false;
    for (const n of names) {
      if (!signedIn()) break;
      try {
        await RUNNERS[n](join);
      } catch (e) {
        failed = true;
        markDirtyQuiet(n); // tried again later (every minute, or when the app comes back)
        if (!(e instanceof Offline)) console.warn("sync", n, e);
      }
    }
    setStatus({ running: false, offline: failed, ...(failed ? {} : { lastOk: Date.now() }) });
  })().finally(() => {
    running = null;
    if (again) {
      const next = again;
      again = null;
      void syncNow([...next.names], next.join);
    }
  });
  return running;
}

let timer: ReturnType<typeof setTimeout> | null = null;
const pending = new Set<DocName>();
function schedule(name: DocName) {
  if (!signedIn()) return;
  pending.add(name);
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    const names = [...pending];
    pending.clear();
    void syncNow(names);
  }, 1500);
}

let started = false;
/** Starts syncing in the background (called once, from the root layout). */
export function startSync() {
  if (started) return;
  started = true;
  onDirty((n) => schedule(n));
  // Text size and notes shown are settings too.
  readerPrefs.subscribe(() => {
    if (signedIn()) markDirty("settings");
  });
  AppState.addEventListener("change", (s) => {
    if (s === "active") void syncNow();
  });
  setInterval(() => {
    if (AppState.currentState === "active" && anyDirty()) void syncNow(ALL.filter(isDirty));
  }, 60_000);
  void syncNow();
}
