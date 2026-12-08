"use client";

import { useSyncExternalStore } from "react";
import { hasAuthHint } from "@/features/account/client";
import { fetchState, pushState } from "@/features/sync/client";
import { parseFasting, type Fasting } from "@/features/sync/state";

/**
 * The qada count the user enters (ADR 0010 document "fasting"). Signed out it
 * stays in this browser; signed in it follows the account, newer copy wins.
 */
const KEY = "tazkeer-fasting-v1";
type Doc = { value: Fasting | null; updatedAt: number };
const EMPTY: Doc = { value: null, updatedAt: 0 };
let state: Doc | null = null;
const listeners = new Set<() => void>();

function read(): Doc {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    return raw ? { value: parseFasting(raw.value), updatedAt: Number(raw.updatedAt) || 0 } : { ...EMPTY };
  } catch {
    return { ...EMPTY };
  }
}
const get = () => (state ??= read());
function save(next: Doc) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // this visit only
  }
  listeners.forEach((l) => l());
}

let synced = false;
export async function syncFasting(): Promise<void> {
  if (!hasAuthHint()) return;
  const remote = await fetchState<Fasting>("fasting");
  synced = true;
  if (!remote) return;
  const local = get();
  const value = remote.data ? parseFasting(remote.data) : null;
  if (remote.updatedAt > local.updatedAt) save({ value, updatedAt: remote.updatedAt });
  else if (local.updatedAt > remote.updatedAt && local.value) void pushState("fasting", local.value, local.updatedAt);
}

let watching = false;
function subscribe(l: () => void) {
  listeners.add(l);
  if (!watching) {
    watching = true;
    void syncFasting();
  }
  return () => listeners.delete(l);
}

export function useFasting() {
  const doc = useSyncExternalStore(subscribe, get, () => EMPTY);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return { fasting: doc.value, ready };
}

export async function setQada(owed: number, since: string) {
  if (hasAuthHint() && !synced) await syncFasting();
  const doc = { value: { qadaOwed: owed, since }, updatedAt: Date.now() };
  save(doc);
  if (hasAuthHint()) void pushState("fasting", doc.value, doc.updatedAt);
}

export function clearFasting() {
  save({ ...EMPTY });
}
