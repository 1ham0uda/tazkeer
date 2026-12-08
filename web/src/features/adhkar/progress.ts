"use client";

import { useSyncExternalStore } from "react";
import { hasAuthHint } from "@/features/account/client";
import { fetchState, pushState } from "@/features/sync/client";
import { countsName, maxMerge, parseCounts, type Counts } from "@/features/sync/state";
import { localDate } from "@/features/tracker/definitions";

/**
 * Today's tap counts (adhkar items and tasbih), reset each day.
 * Signed out: kept in this browser only. Signed in: saved to the account
 * (ADR 0010) so the count continues on any device; the newer copy wins, and
 * counts made before signing in are merged in (larger value per key).
 *
 * Keys: `<category>:<session>:<item>` for adhkar (session is "morning"/
 * "evening", the prayer on the after-prayer page, or ""), `t:<id>` for tasbih.
 */
const KEY = "tazkeer-adhkar-progress-v1";

export type Session = string;
type Progress = { date: string; counts: Counts; updatedAt: number; guest: boolean };

export const countKey = (category: number, session: Session, item: number) => `${category}:${session}:${item}`;

/** Keeps only today's well-formed counts. */
export function normalize(raw: unknown, today: string): Progress {
  const value = raw as Partial<Progress> | null;
  const fresh = { date: today, counts: {}, updatedAt: 0, guest: false };
  if (!value || value.date !== today) return fresh;
  const counts: Counts = {};
  for (const [k, n] of Object.entries(value.counts ?? {})) {
    const one = parseCounts({ [k]: n });
    if (one) Object.assign(counts, one);
  }
  return { date: today, counts, updatedAt: Number.isFinite(value.updatedAt) ? (value.updatedAt as number) : 0, guest: value.guest === true };
}

const EMPTY: Progress = { date: "", counts: {}, updatedAt: 0, guest: false };
let state: Progress | null = null;
const listeners = new Set<() => void>();

function read(): Progress {
  try {
    return normalize(JSON.parse(window.localStorage.getItem(KEY) ?? "null"), localDate());
  } catch {
    return { date: localDate(), counts: {}, updatedAt: 0, guest: false };
  }
}

function get(): Progress {
  if (!state || state.date !== localDate()) state = read();
  return state;
}

function save(next: Progress) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage blocked: counts last for this visit only
  }
  listeners.forEach((l) => l());
}

// Taps made while signed in before the first sync of this page load; merged, not overwritten.
let syncedOnce = false;
let tappedBeforeSync = false;

let timer: ReturnType<typeof setTimeout> | null = null;
function schedulePush() {
  // Before the first sync, the sync itself merges and saves.
  if (!hasAuthHint() || !syncedOnce) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(async () => {
    timer = null;
    const p = get();
    const r = await pushState(countsName(p.date), p.counts, p.updatedAt);
    const counts = r?.newer && parseCounts(r.newer.data);
    if (counts && r?.newer && get().date === p.date) save({ ...get(), counts, updatedAt: r.newer.updatedAt, guest: false });
  }, 600);
}

function write(counts: Counts) {
  if (!syncedOnce && hasAuthHint()) tappedBeforeSync = true;
  save({ date: localDate(), counts, updatedAt: Date.now(), guest: get().guest || !hasAuthHint() });
  schedulePush();
}

let inFlight: Promise<void> | null = null;

/** Brings today's counts in line with the account (on load and when the tab returns). */
export function syncProgress(): Promise<void> {
  if (!hasAuthHint()) return Promise.resolve();
  inFlight ??= (async () => {
    const local = get();
    const remote = await fetchState<Counts>(countsName(local.date));
    if (!remote) return;
    const remoteCounts = (remote.data && parseCounts(remote.data)) || {};
    const now = get();
    const merge = now.guest || tappedBeforeSync;
    syncedOnce = true;
    tappedBeforeSync = false;
    if (merge) {
      // Counted before signing in, or before this page heard from the account: add to the account's copy.
      save({ ...now, counts: maxMerge(remoteCounts, now.counts), updatedAt: Date.now(), guest: false });
      schedulePush();
    } else if (remote.updatedAt > now.updatedAt) save({ ...now, counts: remoteCounts, updatedAt: remote.updatedAt });
    else if (now.updatedAt > remote.updatedAt) schedulePush();
  })().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

let watching = false;
function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    state = read();
    listeners.forEach((l) => l());
  };
  window.addEventListener("storage", onStorage);
  if (!watching) {
    watching = true;
    void syncProgress();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void syncProgress();
    });
  }
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAdhkarProgress() {
  const progress = useSyncExternalStore(subscribe, get, () => EMPTY);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return { counts: progress.counts, ready };
}

/** Adds one tap (never past `max`, if given) and returns the updated counts. */
export function tap(key: string, max?: number): Counts {
  const counts = { ...get().counts };
  counts[key] = Math.min(max ?? Number.MAX_SAFE_INTEGER, (counts[key] ?? 0) + 1);
  write(counts);
  return counts;
}

export function resetKeys(keys: string[]) {
  const counts = { ...get().counts };
  for (const k of keys) delete counts[k];
  write(counts);
}

/** Removes today's counts from this browser (on sign-out). */
export function clearProgress() {
  save({ date: localDate(), counts: {}, updatedAt: 0, guest: false });
}
