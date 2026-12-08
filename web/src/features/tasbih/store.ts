"use client";

import { useSyncExternalStore } from "react";
import { hasAuthHint } from "@/features/account/client";
import { fetchState, pushState } from "@/features/sync/client";
import { parseTasbih, type Tasbih } from "@/features/sync/state";

/**
 * The user's tasbih counters (labels they write themselves, targets, and
 * lifetime totals). Today's count per counter lives with the adhkar counts
 * (`t:<id>`). Signed in, the list follows the account (ADR 0010): newer copy
 * wins; a list made before signing in is merged in by id.
 */
const KEY = "tazkeer-tasbih-v1";
type Doc = { items: Tasbih[]; updatedAt: number; guest: boolean };

const EMPTY: Doc = { items: [], updatedAt: 0, guest: false };
let state: Doc | null = null;
const listeners = new Set<() => void>();

function read(): Doc {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    const items = raw && parseTasbih(raw.items);
    return items ? { items, updatedAt: Number(raw.updatedAt) || 0, guest: raw.guest === true } : { ...EMPTY };
  } catch {
    return { ...EMPTY };
  }
}

const get = () => (state ??= read());

function save(next: Doc) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage blocked: this visit only
  }
  listeners.forEach((l) => l());
}

// Changes made while signed in before the first sync of this page load; merged, not overwritten.
let syncedOnce = false;
let changedBeforeSync = false;

let timer: ReturnType<typeof setTimeout> | null = null;
function schedulePush() {
  // Before the first sync, the sync itself merges and saves.
  if (!hasAuthHint() || !syncedOnce) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(async () => {
    timer = null;
    const d = get();
    const r = await pushState("tasbih", d.items, d.updatedAt);
    const items = r?.newer && parseTasbih(r.newer.data);
    if (items && r?.newer) save({ items, updatedAt: r.newer.updatedAt, guest: false });
  }, 800);
}

function update(items: Tasbih[]) {
  if (!syncedOnce && hasAuthHint()) changedBeforeSync = true;
  save({ items, updatedAt: Date.now(), guest: get().guest || !hasAuthHint() });
  schedulePush();
}

/** Same ids: larger total wins; other ids are added (guest list joining the account's). */
export function mergeLists(account: Tasbih[], local: Tasbih[]): Tasbih[] {
  const out = account.map((a) => {
    const l = local.find((x) => x.id === a.id);
    return l ? { ...a, total: Math.max(a.total, l.total) } : a;
  });
  for (const l of local) if (!out.some((x) => x.id === l.id)) out.push(l);
  return out.slice(0, 50);
}

let inFlight: Promise<void> | null = null;
/** Brings the list in line with the account; concurrent calls share one request. */
export function syncTasbih(): Promise<void> {
  if (!hasAuthHint()) return Promise.resolve();
  inFlight ??= (async () => {
    const remote = await fetchState<Tasbih[]>("tasbih");
    if (!remote) return;
    const remoteItems = (remote.data && parseTasbih(remote.data)) || [];
    const now = get();
    const merge = now.guest || changedBeforeSync;
    syncedOnce = true;
    changedBeforeSync = false;
    if (merge) {
      save({ items: mergeLists(remoteItems, now.items), updatedAt: Date.now(), guest: false });
      schedulePush();
    } else if (remote.updatedAt > now.updatedAt) save({ items: remoteItems, updatedAt: remote.updatedAt, guest: false });
    else if (now.updatedAt > remote.updatedAt) schedulePush();
  })().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

let watching = false;
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!watching) {
    watching = true;
    void syncTasbih();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void syncTasbih();
    });
  }
  return () => listeners.delete(listener);
}

export function useTasbihList() {
  const doc = useSyncExternalStore(subscribe, get, () => EMPTY);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return { items: doc.items, ready };
}

const newId = () => Math.random().toString(36).slice(2, 10);

export function addCounter(label: string, target: number | null): string {
  const id = newId();
  update([...get().items, { id, label: label.trim().slice(0, 60), target, total: 0 }]);
  return id;
}

export function editCounter(id: string, label: string, target: number | null) {
  update(get().items.map((x) => (x.id === id ? { ...x, label: label.trim().slice(0, 60), target } : x)));
}

export function removeCounter(id: string) {
  update(get().items.filter((x) => x.id !== id));
}

export function addToTotal(id: string, n: number) {
  update(get().items.map((x) => (x.id === id ? { ...x, total: x.total + n } : x)));
}

/** Makes sure there is at least one counter, labelled with the given default. */
export function ensureDefault(label: string): void {
  if (get().items.length === 0) update([{ id: "main", label, target: 33, total: 0 }]);
}

export function clearTasbih() {
  save({ ...EMPTY });
}
