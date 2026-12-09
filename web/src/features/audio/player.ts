"use client";

import {
  DEFAULT_SETTINGS,
  fileOf,
  firstPlayable,
  followingAyah,
  nextPlayable,
  previousAyah,
  startAt,
  type Position,
  type Ranges,
  type Settings,
} from "./model";
import { flushListening, recordListening } from "./listening";
import { getSetting, setSetting, subscribeSettings } from "@/features/sync/settingsStore";
import * as continuous from "./continuous";

/**
 * One recitation player for the whole site (ADR 0012). It lives outside React
 * so playback carries on while the reader moves between pages. Preferences,
 * the last position and listening time (listening.ts) stay in this browser
 * only; nothing is sent anywhere except the audio file requests to this site.
 */

export type ReciterInfo = { id: string; nameAr: string; nameEn: string; style: string; riwayaReviewed: boolean; missing: Ranges };

export type PlayerState = {
  reciters: ReciterInfo[] | null;
  reciter: string | null;
  pos: Position | null;
  playing: boolean;
  loading: boolean;
  settings: Settings;
  /** Ayahs skipped because this reciter's file is missing. */
  skipped: number;
  error: "load" | "unavailable" | null;
  /** True once the user started playback in this tab (shows the dock). */
  active: boolean;
  /** Joins ayahs without a break (continuous.ts); on by default for every reciter. */
  continuous: boolean;
  /** Why continuous playback failed on this device in this tab, if it did (the player fell back). */
  continuousIssue: string | null;
};


let state: PlayerState = {
  reciters: null,
  reciter: null,
  pos: null,
  playing: false,
  loading: false,
  settings: DEFAULT_SETTINGS,
  skipped: 0,
  error: null,
  active: false,
  continuous: true,
  continuousIssue: null,
};

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
function set(patch: Partial<PlayerState>) {
  state = { ...state, ...patch };
  emit();
}

export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const getState = () => state;
const SERVER_STATE = state;
export const getServerState = () => SERVER_STATE;

// --- audio elements --------------------------------------------------------

let current: HTMLAudioElement | null = null;
let spare: HTMLAudioElement | null = null;
let spareFor = "";
let errors = 0;
let metaLabels: (pos: Position, reciter: ReciterInfo | undefined) => { title: string; artist: string } = () => ({ title: "", artist: "" });

const urlOf = (reciter: string, file: number) => `/api/audio/${reciter}/${file}.mp3`;

// Listening time: wall-clock time between ticks while the current element plays.
let lastTick = 0;
function tick(a: HTMLAudioElement, stopping = false) {
  const now = performance.now();
  if (a === current && lastTick && state.pos && state.reciter) {
    const gap = now - lastTick;
    // A long gap means the tab was asleep or the audio stalled: count nothing for it.
    if (gap < 2000) recordListening(state.reciter, state.pos.surah, gap / 1000);
  }
  lastTick = stopping ? 0 : now;
}

// Real ayah lengths in ms per reciter (index = file number - 1), from the server.
// Some source files carry a VBR header claiming a far longer length (556 of Ajamy's
// files, 9 December 2026); browsers, Safari above all, may then sit in silence until
// that length runs out. For those files the player moves on when the real audio ends.
const lengths = new Map<string, number[] | null>();
function loadLengths(id: string) {
  if (lengths.has(id)) return;
  lengths.set(id, null);
  fetch(`/api/audio/reciters/${id}/lengths`)
    .then((r) => (r.ok ? r.json() : null))
    .then((d: { ms?: unknown } | null) => {
      if (Array.isArray(d?.ms) && d.ms.length === 6236) lengths.set(id, d.ms as number[]);
    })
    .catch(() => lengths.delete(id));
}

let endTimer: ReturnType<typeof setTimeout> | null = null;
function watchEnd(a: HTMLAudioElement) {
  if (endTimer) clearTimeout(endTimer);
  endTimer = null;
  if (a !== current || a.paused || !state.pos || !state.reciter) return;
  const ms = lengths.get(state.reciter)?.[fileOf(state.pos) - 1];
  if (!ms) return;
  const end = ms / 1000;
  // Only when the browser's idea of the length is wrong; otherwise "ended" does the job.
  if (!(a.duration > end + 1)) return;
  const left = (end - a.currentTime) / (a.playbackRate || 1);
  if (left <= 0.02) {
    tick(a, true);
    advance();
    return;
  }
  endTimer = setTimeout(() => watchEnd(a), Math.min(left * 1000, 1000));
}

function element(): HTMLAudioElement {
  const a = new Audio();
  a.preload = "auto";
  a.addEventListener("timeupdate", () => a === current && !a.paused && tick(a));
  a.addEventListener("ended", () => {
    if (a !== current) return;
    tick(a, true);
    advance();
  });
  a.addEventListener("playing", () => {
    if (a !== current) return;
    lastTick = performance.now();
    errors = 0;
    set({ playing: true, loading: false, error: null });
    preloadNext();
    watchEnd(a);
  });
  a.addEventListener("durationchange", () => watchEnd(a));
  a.addEventListener("ratechange", () => watchEnd(a));
  a.addEventListener("seeked", () => watchEnd(a));
  a.addEventListener("pause", () => {
    if (a !== current || a.ended) return;
    tick(a, true);
    flushListening();
    set({ playing: false });
  });
  a.addEventListener("waiting", () => {
    if (a !== current) return;
    tick(a, true);
    set({ loading: true });
  });
  a.addEventListener("error", () => {
    if (a !== current || !a.src) return;
    errors += 1;
    if (errors >= 3) {
      set({ playing: false, loading: false, error: "load" });
      return;
    }
    advance();
  });
  return a;
}

function ensureElements() {
  if (!current) current = element();
  if (!spare) spare = element();
}

const reciterInfo = (id: string | null) => state.reciters?.find((r) => r.id === id);
const missingOf = (id: string | null) => reciterInfo(id)?.missing ?? [];

function preloadNext() {
  if (!state.pos || !state.reciter || !spare) return;
  const { pos } = nextPlayable(state.pos, state.settings, missingOf(state.reciter));
  if (!pos) return;
  const url = urlOf(state.reciter, fileOf(pos));
  if (spareFor === url) return;
  spareFor = url;
  spare.src = url;
  spare.load();
}

// Which engine plays now: audio elements, or Web Audio for continuous playback.
let engine: "html" | "web" = "html";
const wantsWeb = () => state.continuous && !state.continuousIssue && continuous.supported();

const webHooks: continuous.Hooks = {
  next: (p) => nextPlayable(p, state.settings, missingOf(state.reciter)),
  urlOf: (p) => urlOf(state.reciter!, fileOf(p)),
  onStart(pos, skipped) {
    errors = 0;
    set({ pos, playing: true, loading: false, error: null, skipped: state.skipped + skipped });
    saveLast();
    updateMediaSession();
  },
  onLoading: () => set({ loading: true }),
  onEnd() {
    set({ playing: false, loading: false });
    flushListening();
  },
  onError(reason) {
    // Fall back to the audio elements for this tab, from the ayah that failed or is playing.
    const pos = state.pos;
    continuous.stop();
    engine = "html";
    set({ continuousIssue: reason || "unknown" });
    if (pos) playPosition({ ...pos, repeat: 1 });
  },
  onTime: (seconds, pos) => state.reciter && recordListening(state.reciter, pos.surah, seconds),
};

function playPosition(pos: Position | null, skipped = 0) {
  ensureElements();
  if (pos && state.reciter && wantsWeb()) {
    current!.pause();
    engine = "web";
    set({ pos, loading: true, error: null, active: true, skipped: state.skipped + skipped });
    saveLast();
    continuous.start(pos, webHooks);
    return;
  }
  if (engine === "web") {
    continuous.stop();
    flushListening();
    engine = "html";
  }
  if (!pos || !state.reciter) {
    current!.pause();
    set({ playing: false, loading: false, skipped: state.skipped + skipped });
    return;
  }
  if (endTimer) clearTimeout(endTimer);
  endTimer = null;
  loadLengths(state.reciter);
  const url = urlOf(state.reciter, fileOf(pos));
  if (spareFor === url) {
    const old = current!;
    current = spare;
    spare = old;
    old.pause();
    old.removeAttribute("src");
    old.load();
  } else {
    current!.src = url;
  }
  spareFor = "";
  set({ pos, loading: true, skipped: state.skipped + skipped, error: null, active: true });
  saveLast();
  updateMediaSession();
  current!.play().catch(() => set({ playing: false, loading: false }));
}

function advance() {
  if (!state.pos) return;
  const { pos, skipped } = nextPlayable(state.pos, state.settings, missingOf(state.reciter));
  playPosition(pos, skipped);
}

// --- reciters & preferences -----------------------------------------------

let loadingReciters: Promise<ReciterInfo[]> | null = null;
let loadedAt = 0;
const RECITERS_MAX_AGE = 2 * 60_000;

/**
 * The reciters on the server. Reciters are added while the site runs (ADR 0012),
 * so the list is fetched again when it is older than two minutes, or on request.
 */
export function loadReciters(opts: { fresh?: boolean } = {}): Promise<ReciterInfo[]> {
  const stale = opts.fresh || Date.now() - loadedAt > RECITERS_MAX_AGE;
  if (state.reciters && !stale) return Promise.resolve(state.reciters);
  if (loadingReciters) return loadingReciters;
  loadingReciters = fetch("/api/audio/reciters", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : { reciters: [] }))
    .then((d: { reciters: ReciterInfo[] }) => {
      const list = Array.isArray(d.reciters) ? d.reciters : [];
      const prefs = readPrefs();
      const reciter = list.find((r) => r.id === (state.reciter ?? prefs.reciter))?.id ?? list[0]?.id ?? null;
      loadedAt = Date.now();
      set({ reciters: list, reciter });
      return list;
    })
    .catch(() => state.reciters ?? [])
    .finally(() => {
      loadingReciters = null;
    });
  return loadingReciters;
}

// Reciter, playback choices and the last place follow the account (ADR 0015).
function readPrefs(): { reciter?: string; continueNext?: boolean; continuous?: boolean } {
  return { reciter: getSetting("reciter"), continueNext: getSetting("continueNext"), continuous: getSetting("continuous") };
}

function savePrefs() {
  if (state.reciter) setSetting("reciter", state.reciter);
  setSetting("continueNext", state.settings.continueNext);
  setSetting("continuous", state.continuous);
}

function saveLast() {
  if (!state.pos || !state.reciter) return;
  setSetting("audioLast", { reciter: state.reciter, surah: state.pos.surah, ayah: state.pos.ayah });
}

export function lastListened(): { reciter: string; surah: number; ayah: number } | null {
  return getSetting("audioLast") ?? null;
}

let prefsRead = false;
function applyPrefs() {
  if (prefsRead) return;
  prefsRead = true;
  const p = readPrefs();
  set({ continuous: p.continuous ?? true, settings: { ...state.settings, continueNext: p.continueNext ?? true } });
  // Choices made on another device arrive later; take them while nothing is playing here.
  subscribeSettings(() => {
    if (state.pos) return;
    const q = readPrefs();
    const reciter = q.reciter && state.reciters?.some((r) => r.id === q.reciter) ? q.reciter : state.reciter;
    const continuous = q.continuous ?? state.continuous;
    const continueNext = q.continueNext ?? state.settings.continueNext;
    if (reciter !== state.reciter || continuous !== state.continuous || continueNext !== state.settings.continueNext)
      set({ reciter, continuous, settings: { ...state.settings, continueNext } });
  });
}

// --- actions --------------------------------------------------------------

export async function play(opts: { surah: number; ayah?: number; reciter?: string; settings?: Partial<Settings> }) {
  applyPrefs();
  ensureElements();
  // Inside the click, before any await: iOS only lets audio start from a user gesture.
  if (wantsWeb()) continuous.unlock();
  let list = await loadReciters();
  // A reciter added on the server since the list was loaded.
  if (opts.reciter && !list.some((r) => r.id === opts.reciter)) list = await loadReciters({ fresh: true });
  if (!list.length) {
    set({ error: "unavailable", active: true });
    return;
  }
  const reciter = list.find((r) => r.id === opts.reciter)?.id ?? state.reciter ?? list[0].id;
  const settings = { ...state.settings, range: null, ...opts.settings };
  set({ reciter, settings, skipped: 0 });
  savePrefs();
  const { pos, skipped } = firstPlayable(startAt(opts.surah, opts.ayah ?? 1), settings, missingOf(reciter));
  playPosition(pos, skipped);
}

export function toggle() {
  if (!current || !state.pos) return;
  if (engine === "web") {
    if (!continuous.active()) playPosition(state.pos);
    else if (continuous.paused()) {
      continuous.resume();
      set({ playing: true });
    } else {
      continuous.pause();
      flushListening();
      set({ playing: false });
    }
    return;
  }
  if (current.paused) {
    if (current.ended || !current.src) playPosition(state.pos);
    else current.play().catch(() => {});
  } else current.pause();
}

export function stop() {
  current?.pause();
  if (engine === "web") continuous.stop();
  flushListening();
  set({ playing: false, loading: false, active: false, pos: null, skipped: 0, error: null });
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
}

export function nextAyah() {
  if (!state.pos) return;
  let pos = followingAyah(state.pos, state.settings);
  while (pos && missingOf(state.reciter).length && fileOfMissing(pos)) pos = followingAyah(pos, state.settings);
  if (pos) playPosition(pos);
}

const fileOfMissing = (p: Position) => missingOf(state.reciter).some(([a, b]) => fileOf(p) >= a && fileOf(p) <= b);

export function previous() {
  if (!state.pos) return;
  if (engine === "web" && continuous.elapsed() > 3 && !state.pos.basmala) {
    playPosition(state.pos);
    return;
  }
  if (engine === "html" && current && current.currentTime > 3 && !state.pos.basmala) {
    current.currentTime = 0;
    return;
  }
  playPosition(previousAyah(state.pos));
}

export function setReciter(id: string) {
  if (!reciterInfo(id)) return;
  set({ reciter: id, skipped: 0 });
  spareFor = "";
  savePrefs();
  if (state.pos) {
    const { pos, skipped } = firstPlayable({ ...state.pos, repeat: 1 }, state.settings, missingOf(id));
    if (state.playing || state.loading) playPosition(pos, skipped);
    else set({ pos });
  }
}

export function setSettings(patch: Partial<Settings>) {
  set({ settings: { ...state.settings, ...patch } });
  spareFor = "";
  preloadNext();
  if (engine === "web") continuous.refreshNext();
  savePrefs();
}

export function setContinuous(on: boolean) {
  set({ continuous: on });
  savePrefs();
  if (state.pos && (state.playing || state.loading) && (engine === "web") !== wantsWeb()) playPosition({ ...state.pos, repeat: 1 });
}

// --- lock screen / headset controls ---------------------------------------

export function setMetaLabels(fn: typeof metaLabels) {
  metaLabels = fn;
}

function updateMediaSession() {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !state.pos) return;
  const { title, artist } = metaLabels(state.pos, reciterInfo(state.reciter));
  navigator.mediaSession.metadata = new MediaMetadata({ title, artist, album: "Tazkeer" });
  const ms = navigator.mediaSession;
  ms.setActionHandler("play", () => toggle());
  ms.setActionHandler("pause", () => toggle());
  ms.setActionHandler("nexttrack", () => nextAyah());
  ms.setActionHandler("previoustrack", () => previous());
  ms.setActionHandler("stop", () => stop());
}
