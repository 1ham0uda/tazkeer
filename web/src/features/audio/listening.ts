"use client";

import { useMemo, useSyncExternalStore } from "react";
import { api, hasAuthHint } from "@/features/account/client";
import { localDate } from "@/features/tracker/definitions";
import { addListening, addTo as add, emptyListening, isEmptyListening, KEEP_DAYS, parseListeningValue, type Buckets, type ListeningData } from "./listening-data";

export type { Buckets, ListeningData } from "./listening-data";

/**
 * Listening time by day, reciter and surah: wall-clock time while audio actually plays.
 *
 * Signed out it is kept in this browser. Signed in it follows the account
 * (ADR 0015): the device sends only the time added since its last send, kept
 * meanwhile in UNSENT so a closed tab loses nothing; the account adds it up,
 * so two devices never overwrite each other. Time recorded in this browser
 * before signing in is sent once and then removed from the browser.
 */
const KEY = "tazkeer.listen.stats";
const UNSENT = "tazkeer.listen.unsent";
const FLUSH_MS = 15_000;

export function parseListening(raw: string | null): ListeningData {
  if (!raw) return emptyListening();
  try {
    return parseListeningValue(JSON.parse(raw));
  } catch {
    return emptyListening();
  }
}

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

/** Account totals as last fetched (signed in), or null before the first fetch. */
let remote: ListeningData | null = null;
let local: ListeningData | null = null;
let pending: Buckets = {};
let pendingDay = "";
let timer: ReturnType<typeof setTimeout> | null = null;
let sending: Promise<void> | null = null;
let version = 0;
const listeners = new Set<() => void>();

const readKey = (key: string) => {
  try {
    return parseListening(localStorage.getItem(key));
  } catch {
    return emptyListening();
  }
};
const writeKey = (key: string, d: ListeningData) => {
  try {
    if (isEmptyListening(d)) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(d));
  } catch {
    // Storage full or blocked: kept in memory for this tab.
  }
};

function changed() {
  version += 1;
  listeners.forEach((l) => l());
}

/** Moves buffered time into this browser's record, or (signed in) into the unsent record and sends it. */
export function flushListening() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (Object.keys(pending).length > 0) {
    const add1: ListeningData = { v: 1, days: { [pendingDay]: pending }, old: {} };
    const key = hasAuthHint() ? UNSENT : KEY;
    // Re-read so time written by other tabs meanwhile is kept.
    const next = compact(addListening(readKey(key), add1), localDate());
    writeKey(key, next);
    if (key === KEY) local = next;
    pending = {};
    changed();
  }
  if (hasAuthHint()) void sendUnsent();
}

/** Sends this browser's unsent time (and, once, time from before signing in) to the account. */
export function sendUnsent(): Promise<void> {
  if (!hasAuthHint()) return Promise.resolve();
  sending ??= (async () => {
    const guest = readKey(KEY);
    if (!isEmptyListening(guest)) {
      writeKey(UNSENT, addListening(readKey(UNSENT), guest));
      writeKey(KEY, emptyListening());
      local = null;
    }
    const batch = readKey(UNSENT);
    if (isEmptyListening(batch)) return;
    const r = await api("/api/listening", { method: "POST", body: { days: batch.days, old: batch.old } });
    if (!r.ok) return; // stays unsent; tried again on the next flush or visit
    // Remove exactly what was sent; anything added meanwhile stays.
    const now = readKey(UNSENT);
    for (const [d, b] of Object.entries(batch.days)) for (const [k, s] of Object.entries(b)) if (now.days[d]?.[k] !== undefined) now.days[d][k] -= s;
    for (const [k, s] of Object.entries(batch.old)) if (now.old[k] !== undefined) now.old[k] -= s;
    writeKey(UNSENT, parseListeningValue(now));
    if (remote) remote = addListening(remote, batch);
    changed();
  })().finally(() => {
    sending = null;
  });
  return sending;
}

async function fetchRemote() {
  await sendUnsent();
  const r = await api<ListeningData>("/api/listening");
  if (r.ok) {
    remote = parseListeningValue(r.data);
    changed();
  }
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

/** Deletes the record: this browser's copy, and the account's when signed in. */
export async function clearListening(): Promise<boolean> {
  if (hasAuthHint()) {
    const r = await api("/api/listening", { method: "DELETE", body: {} });
    if (!r.ok) return false;
    remote = emptyListening();
  }
  pending = {};
  writeKey(KEY, emptyListening());
  writeKey(UNSENT, emptyListening());
  local = emptyListening();
  changed();
  return true;
}

/** Removes this browser's copy only (after signing out; the account keeps its record). */
export function forgetListening() {
  pending = {};
  remote = null;
  local = null;
  writeKey(UNSENT, emptyListening());
  changed();
}

let wired = false;
function wire() {
  if (wired || typeof window === "undefined") return;
  wired = true;
  window.addEventListener("pagehide", flushListening);
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flushListening());
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY && e.key !== UNSENT) return;
    local = null;
    changed();
  });
  if (hasAuthHint()) void fetchRemote();
}

const subscribe = (l: () => void) => {
  wire();
  listeners.add(l);
  return () => listeners.delete(l);
};

function current(): ListeningData | null {
  if (!hasAuthHint()) return (local ??= readKey(KEY));
  if (!remote) return null; // still loading from the account
  return addListening(remote, readKey(UNSENT));
}

/** The record (account totals plus time not yet sent when signed in); null while loading. */
export function useListening(): ListeningData | null {
  const v = useSyncExternalStore(subscribe, () => version, () => -1);
  return useMemo(() => (v === -1 ? null : current()), [v]);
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
