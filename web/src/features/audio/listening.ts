"use client";

import { useSyncExternalStore } from "react";
import { localDate } from "@/features/tracker/definitions";

/**
 * Listening time by day, reciter and surah, kept in this browser only and never
 * sent to the server (ADR 0012 update, 9 December 2026). Time is wall-clock time
 * while audio actually plays, so a faster speed counts the minutes really spent.
 *
 * Stored shape: { v: 1, days: { "YYYY-MM-DD": { "reciter|surah": seconds } }, old: { "reciter|surah": seconds } }.
 * Days older than KEEP_DAYS are folded into `old`, so all-time totals stay while the record stays small.
 */
const KEY = "tazkeer.listen.stats";
const KEEP_DAYS = 400;
const FLUSH_MS = 15_000;

export type Buckets = Record<string, number>;
export type ListeningData = { v: 1; days: Record<string, Buckets>; old: Buckets };

const EMPTY: ListeningData = { v: 1, days: {}, old: {} };

export function parseListening(raw: string | null): ListeningData {
  if (!raw) return EMPTY;
  try {
    const v = JSON.parse(raw);
    if (!v || v.v !== 1 || typeof v.days !== "object") return EMPTY;
    const clean = (b: unknown): Buckets => {
      const out: Buckets = {};
      if (b && typeof b === "object") {
        for (const [k, s] of Object.entries(b)) if (/^[a-z0-9-]{1,40}\|([1-9]\d?|10\d|11[0-4])$/.test(k) && typeof s === "number" && s > 0 && s < 1e9) out[k] = s;
      }
      return out;
    };
    const days: Record<string, Buckets> = {};
    for (const [d, b] of Object.entries(v.days)) if (/^\d{4}-\d{2}-\d{2}$/.test(d)) days[d] = clean(b);
    return { v: 1, days, old: clean(v.old) };
  } catch {
    return EMPTY;
  }
}

const add = (b: Buckets, k: string, s: number) => {
  b[k] = (b[k] ?? 0) + s;
};

/** Folds days before `today - KEEP_DAYS` into `old`. Pure, for tests. */
export function compact(data: ListeningData, today: string): ListeningData {
  const cutoff = new Date(Date.parse(today + "T00:00:00Z") - KEEP_DAYS * 86_400_000).toISOString().slice(0, 10);
  const days: Record<string, Buckets> = {};
  const old: Buckets = { ...data.old };
  for (const [d, b] of Object.entries(data.days)) {
    if (d < cutoff) for (const [k, s] of Object.entries(b)) add(old, k, s);
    else days[d] = b;
  }
  return { v: 1, days, old };
}

// --- store -------------------------------------------------------------------

let data: ListeningData | null = null;
let pending: Buckets = {};
let pendingDay = "";
let timer: ReturnType<typeof setTimeout> | null = null;
let version = 0;
const listeners = new Set<() => void>();

function load(): ListeningData {
  if (data) return data;
  try {
    data = parseListening(localStorage.getItem(KEY));
  } catch {
    data = EMPTY;
  }
  return data;
}

function changed() {
  version += 1;
  listeners.forEach((l) => l());
}

/** Writes buffered time to localStorage (also merges what other tabs wrote meanwhile). */
export function flushListening() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (Object.keys(pending).length === 0) return;
  try {
    const stored = parseListening(localStorage.getItem(KEY));
    const day = { ...(stored.days[pendingDay] ?? {}) };
    for (const [k, s] of Object.entries(pending)) add(day, k, s);
    const next = compact({ ...stored, days: { ...stored.days, [pendingDay]: day } }, localDate());
    localStorage.setItem(KEY, JSON.stringify(next));
    data = next;
  } catch {
    // Storage full or blocked: keep counting in memory for this tab.
  }
  pending = {};
  changed();
}

/** Adds played time; called by the player while audio is playing. */
export function recordListening(reciter: string, surah: number, seconds: number) {
  if (!(seconds > 0) || seconds > 5) return;
  const today = localDate();
  if (pendingDay && pendingDay !== today) flushListening();
  pendingDay = today;
  add(pending, `${reciter}|${surah}`, seconds);
  timer ??= setTimeout(flushListening, FLUSH_MS);
}

export function clearListening() {
  pending = {};
  try {
    localStorage.removeItem(KEY);
  } catch {}
  data = EMPTY;
  changed();
}

let wired = false;
function wire() {
  if (wired || typeof window === "undefined") return;
  wired = true;
  window.addEventListener("pagehide", flushListening);
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flushListening());
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    data = null;
    changed();
  });
}

const subscribe = (l: () => void) => {
  wire();
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The stored record; re-renders when it changes in this tab or another one. */
export function useListening(): ListeningData | null {
  useSyncExternalStore(subscribe, () => version, () => -1);
  return typeof window === "undefined" ? null : load();
}

// --- summaries -----------------------------------------------------------------

export type ListeningSummary = {
  total: number;
  reciters: { id: string; seconds: number; surahs: { surah: number; seconds: number }[] }[];
  surahs: { surah: number; seconds: number; reciters: { id: string; seconds: number }[] }[];
};

/** Totals between two dates (inclusive), or over everything when no range is given. */
export function summarizeListening(d: ListeningData, range?: { from: string; to: string }): ListeningSummary {
  const all: Buckets = {};
  if (!range) for (const [k, s] of Object.entries(d.old)) add(all, k, s);
  for (const [day, b] of Object.entries(d.days)) {
    if (range && (day < range.from || day > range.to)) continue;
    for (const [k, s] of Object.entries(b)) add(all, k, s);
  }
  const byReciter = new Map<string, Map<number, number>>();
  const bySurah = new Map<number, Map<string, number>>();
  let total = 0;
  for (const [k, s] of Object.entries(all)) {
    const [id, n] = k.split("|");
    const surah = Number(n);
    total += s;
    if (!byReciter.has(id)) byReciter.set(id, new Map());
    byReciter.get(id)!.set(surah, (byReciter.get(id)!.get(surah) ?? 0) + s);
    if (!bySurah.has(surah)) bySurah.set(surah, new Map());
    bySurah.get(surah)!.set(id, (bySurah.get(surah)!.get(id) ?? 0) + s);
  }
  const sum = (m: Map<unknown, number>) => [...m.values()].reduce((a, b) => a + b, 0);
  return {
    total,
    reciters: [...byReciter]
      .map(([id, m]) => ({ id, seconds: sum(m), surahs: [...m].map(([surah, seconds]) => ({ surah, seconds })).sort((a, b) => b.seconds - a.seconds) }))
      .sort((a, b) => b.seconds - a.seconds),
    surahs: [...bySurah]
      .map(([surah, m]) => ({ surah, seconds: sum(m), reciters: [...m].map(([id, seconds]) => ({ id, seconds })).sort((a, b) => b.seconds - a.seconds) }))
      .sort((a, b) => b.seconds - a.seconds),
  };
}

/** "2 h 5 min" style parts; under a minute shows seconds. */
export function durationParts(seconds: number): { h: number; m: number; s: number } {
  const t = Math.round(seconds);
  return { h: Math.floor(t / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}
