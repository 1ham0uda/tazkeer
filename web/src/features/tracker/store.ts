"use client";

import { markUsed } from "@/features/guide/store";
import { useSyncExternalStore } from "react";
import { api, hasAuthHint } from "@/features/account/client";
import { MAX_BATCH, entryKey, keyToEntry, parseEntry, type Entry } from "./definitions";
import type { Entries } from "./stats";

/**
 * Tracker data follows the account (owner decision, ADR 0008 update of
 * 8 December 2026):
 *  - Signed out: entries live in this browser only, and every change is
 *    queued in `pending`.
 *  - Signed in: the queue is sent to the account, and the account copy then
 *    replaces this browser's, so the same record appears on every device.
 *    Anything recorded before signing in is added to the account.
 *  - `owner` remembers which account this browser's copy came from. If a
 *    different account signs in, that copy is discarded, not merged.
 *  - Signing out clears this browser's copy (it stays in the account).
 */
const KEY = "tazkeer-tracker-v1";

type Op = { put?: Entry; del?: string };
export type TrackerState = { entries: Entries; pending: Op[]; owner: string | null; syncing: boolean; syncError: boolean };

const EMPTY: TrackerState = { entries: {}, pending: [], owner: null, syncing: false, syncError: false };
let state: TrackerState | null = null;
const listeners = new Set<() => void>();

const opKey = (o: Op) => (o.put ? entryKey(o.put) : (o.del ?? ""));

/** Keeps only the last change per entry, so the queue stays as small as the record. */
export function compact(ops: Op[]): Op[] {
  const last = new Map<string, Op>();
  for (const o of ops) {
    const k = opKey(o);
    last.delete(k);
    last.set(k, o);
  }
  return [...last.values()];
}

function load(): TrackerState {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    if (!raw || (raw.v !== 1 && raw.v !== 2)) return { ...EMPTY };
    const entries: Entries = {};
    for (const [k, on] of Object.entries(raw.entries ?? {})) if (keyToEntry(k, on as string)) entries[k] = on as string;
    let pending: Op[] = Array.isArray(raw.pending) ? (raw.pending as Op[]).filter((o) => (o.put && parseEntry(o.put)) || typeof o.del === "string") : [];
    // Version 1 kept unsynced records only in this browser: queue them so they reach the account.
    if (raw.v === 1 && raw.sync !== true)
      pending = compact([
        ...Object.entries(entries)
          .map(([k, on]) => keyToEntry(k, on))
          .filter((e): e is Entry => !!e)
          .map((put) => ({ put })),
        ...pending,
      ]);
    return { entries, pending, owner: typeof raw.owner === "string" ? raw.owner : null, syncing: false, syncError: false };
  } catch {
    return { ...EMPTY };
  }
}

function set(next: Partial<TrackerState>) {
  state = { ...get(), ...next };
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ v: 2, entries: state.entries, pending: state.pending, owner: state.owner }));
  } catch {
    // storage full or blocked: keep the in-memory copy for this visit
  }
  listeners.forEach((l) => l());
}

const get = () => (state ??= load());

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    state = load();
    listeners.forEach((l) => l());
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useTracker() {
  const s = useSyncExternalStore(subscribe, get, () => EMPTY);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return { ...s, ready };
}

export function isDone(entries: Entries, e: Pick<Entry, "kind" | "ref" | "period">) {
  return entryKey(e) in entries;
}

export function mark(entry: Entry, done: boolean) {
  if (done && entry.kind === "prayer") markUsed("prayer.mark");
  if (done && entry.ref.startsWith("plan-")) markUsed("tracker.plan");
  if (!parseEntry(entry)) return;
  const k = entryKey(entry);
  const entries = { ...get().entries };
  if (done) entries[k] = entry.on;
  else delete entries[k];
  set({ entries, pending: compact([...get().pending, done ? { put: entry } : { del: k }]) });
  void flush();
}

let flushing: Promise<void> | null = null;

/** Sends queued changes to the account when signed in, oldest first. Safe to call often. */
export function flush(): Promise<void> {
  if (flushing) return flushing;
  flushing = (async () => {
    while (get().pending.length && hasAuthHint()) {
      const batch = get().pending.slice(0, MAX_BATCH);
      const r = await api("/api/tracker", {
        method: "POST",
        body: { ops: batch.map((o) => (o.put ? { put: o.put } : { del: o.del })) },
      });
      if (!r.ok) {
        set({ syncError: true });
        break;
      }
      set({ pending: get().pending.slice(batch.length), syncError: false });
    }
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

type Remote = { entries: Entry[]; account: string };

/**
 * When signed in: drops a copy that belongs to another account, sends what
 * was recorded here, then replaces this browser's copy with the account's.
 */
export async function pull(): Promise<void> {
  if (!hasAuthHint()) return;
  set({ syncing: true });
  let r = await api<Remote>("/api/tracker");
  if (!r.ok) return set({ syncing: false, syncError: r.status !== 401 });
  if (get().owner && get().owner !== r.data.account) set({ entries: {}, pending: [] });
  if (get().pending.length) {
    await flush();
    if (get().pending.length) return set({ syncing: false, owner: r.data.account });
    r = await api<Remote>("/api/tracker");
    if (!r.ok) return set({ syncing: false, syncError: true });
  }
  const entries: Entries = {};
  for (const e of r.data.entries) if (parseEntry(e)) entries[entryKey(e)] = e.on;
  set({ entries, owner: r.data.account, syncing: false, syncError: false });
}

/** Removes the tracker copy from this browser (on sign-out, account deletion, or a guest's request). */
export function clearLocal() {
  set({ entries: {}, pending: [], owner: null, syncError: false });
}
