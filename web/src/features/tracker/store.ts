"use client";

import { useSyncExternalStore } from "react";
import { api, hasAuthHint } from "@/features/account/client";
import { MAX_BATCH, MAX_ENTRIES, entryKey, keyToEntry, parseEntry, type Entry } from "./definitions";
import type { Entries } from "./stats";

/**
 * Tracker data lives in this browser by default (AGENTS.md §5: worship
 * activity is not sent to the server by default). Only when a signed-in user
 * turns on sync are entries sent to their account, and from then on the
 * account copy is the source of truth for that browser.
 */
const KEY = "tazkeer-tracker-v1";

type Op = { put?: Entry; del?: string };
export type TrackerState = { entries: Entries; sync: boolean; pending: Op[]; syncing: boolean; syncError: boolean };

const EMPTY: TrackerState = { entries: {}, sync: false, pending: [], syncing: false, syncError: false };
let state: TrackerState | null = null;
const listeners = new Set<() => void>();

function load(): TrackerState {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    if (!raw || raw.v !== 1) return { ...EMPTY };
    const entries: Entries = {};
    for (const [k, on] of Object.entries(raw.entries ?? {})) if (keyToEntry(k, on as string)) entries[k] = on as string;
    const pending = Array.isArray(raw.pending) ? (raw.pending as Op[]).filter((o) => (o.put && parseEntry(o.put)) || typeof o.del === "string") : [];
    return { entries, sync: raw.sync === true, pending, syncing: false, syncError: false };
  } catch {
    return { ...EMPTY };
  }
}

function set(next: Partial<TrackerState>) {
  state = { ...get(), ...next };
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ v: 1, entries: state.entries, sync: state.sync, pending: state.pending }));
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
  if (!parseEntry(entry)) return;
  const k = entryKey(entry);
  const entries = { ...get().entries };
  if (done) entries[k] = entry.on;
  else delete entries[k];
  const pending = get().sync ? [...get().pending, done ? { put: entry } : { del: k }] : get().pending;
  set({ entries, pending });
  void flush();
}

let flushing: Promise<void> | null = null;

/** Sends queued changes to the account, oldest first. Safe to call often. */
export function flush(): Promise<void> {
  if (flushing) return flushing;
  flushing = (async () => {
    while (get().sync && get().pending.length && hasAuthHint()) {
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

/** Sends pending changes, then replaces this browser's copy with the account's. */
export async function pull(): Promise<void> {
  if (!get().sync || !hasAuthHint()) return;
  set({ syncing: true });
  await flush();
  if (get().pending.length) return set({ syncing: false });
  const r = await api<{ entries: Entry[] }>("/api/tracker");
  if (!r.ok) return set({ syncing: false, syncError: true });
  const entries: Entries = {};
  for (const e of r.data.entries) if (parseEntry(e)) entries[entryKey(e)] = e.on;
  set({ entries, syncing: false, syncError: false });
}

/** Turns sync on: uploads everything recorded in this browser, then pulls. */
export async function enableSync(): Promise<boolean> {
  const all = Object.entries(get().entries)
    .map(([k, on]) => keyToEntry(k, on))
    .filter((e): e is Entry => !!e)
    .map((put) => ({ put }));
  set({ sync: true, pending: [...all, ...get().pending.filter((o) => o.del)] });
  await pull();
  return !get().syncError;
}

/** Turns sync off. With deleteRemote, also erases the account copy (this browser keeps its own). */
export async function disableSync(deleteRemote: boolean): Promise<boolean> {
  if (deleteRemote) {
    const r = await api("/api/tracker", { method: "DELETE", body: {} });
    if (!r.ok) return false;
  }
  set({ sync: false, pending: [], syncError: false });
  return true;
}

/** Removes all tracker data from this browser. */
export function clearLocal() {
  set({ entries: {}, pending: [] });
}

/**
 * Adds entries from a backup file. Existing entries are kept; with sync on,
 * the new ones are queued for the account like any other change.
 */
export function importEntries(list: Entry[]): { added: number } {
  const entries = { ...get().entries };
  const added: Entry[] = [];
  let size = Object.keys(entries).length;
  for (const e of list) {
    const k = entryKey(e);
    if (k in entries || size >= MAX_ENTRIES) continue;
    entries[k] = e.on;
    added.push(e);
    size++;
  }
  const pending = get().sync ? [...get().pending, ...added.map((put) => ({ put }))] : get().pending;
  set({ entries, pending });
  void flush();
  return { added: added.length };
}
