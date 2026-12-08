"use client";

import { useSyncExternalStore } from "react";
import { localDate } from "@/features/tracker/definitions";

/**
 * Today's tap counts for adhkar, kept only in this browser and reset each
 * day. Counts are never sent anywhere; completion of morning/evening adhkar
 * goes to the tracker, which has its own privacy rules (ADR 0008).
 *
 * Key: `<category>:<session>:<item>`, where session is "morning" or "evening"
 * for the morning and evening chapter and "" elsewhere.
 */
const KEY = "tazkeer-adhkar-progress-v1";

export type Session = "morning" | "evening" | "";
type Progress = { date: string; counts: Record<string, number> };

export const countKey = (category: number, session: Session, item: number) => `${category}:${session}:${item}`;

/** Morning before noon, evening after; the reader can always switch. */
export const defaultSession = (hour: number): Exclude<Session, ""> => (hour < 12 ? "morning" : "evening");

/** Keeps only today's counts, dropping malformed values. */
export function normalize(raw: unknown, today: string): Progress {
  const value = raw as Partial<Progress> | null;
  if (!value || value.date !== today || typeof value.counts !== "object" || value.counts === null) return { date: today, counts: {} };
  const counts: Record<string, number> = {};
  for (const [k, n] of Object.entries(value.counts)) if (/^\d+:(morning|evening)?:\d+$/.test(k) && Number.isInteger(n) && (n as number) > 0) counts[k] = n as number;
  return { date: today, counts };
}

const EMPTY: Progress = { date: "", counts: {} };
let state: Progress | null = null;
const listeners = new Set<() => void>();

function read(): Progress {
  const today = localDate();
  try {
    return normalize(JSON.parse(window.localStorage.getItem(KEY) ?? "null"), today);
  } catch {
    return { date: today, counts: {} };
  }
}

function get(): Progress {
  if (!state || state.date !== localDate()) state = read();
  return state;
}

function write(counts: Record<string, number>) {
  state = { date: localDate(), counts };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage blocked: counts last for this visit only
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    state = read();
    listeners.forEach((l) => l());
  };
  window.addEventListener("storage", onStorage);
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

/** Adds one tap (never past `max`) and returns the updated counts. */
export function tap(key: string, max: number): Record<string, number> {
  const counts = { ...get().counts };
  counts[key] = Math.min(max, (counts[key] ?? 0) + 1);
  write(counts);
  return counts;
}

export function resetKeys(keys: string[]) {
  const counts = { ...get().counts };
  for (const k of keys) delete counts[k];
  write(counts);
}
