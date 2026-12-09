"use client";

import type { Position } from "./model";
import { audibleSpan, fadePoints } from "./seamless";

/**
 * Continuous playback through Web Audio (owner request, 9 December 2026). Each
 * ayah file is decoded in the browser and the next one is scheduled to start on
 * the exact sample where the current one ends, with an 8 ms fade at the join.
 * Some recordings (Sudais, Maher, Ajamy) are cut while the voice is still
 * sounding, so separate audio elements leave an audible break between ayahs.
 *
 * The files are not changed: decoding happens in memory, only near-digital
 * silence at the edges is passed over (seamless.ts), and nothing audible is
 * dropped. It is the default for every reciter; the audio-element player
 * remains for browsers without Web Audio or when the listener turns it off.
 */

export type Hooks = {
  next(pos: Position): { pos: Position | null; skipped: number };
  urlOf(pos: Position): string;
  onStart(pos: Position, skipped: number): void;
  onLoading(): void;
  onEnd(): void;
  /** Continuous playback failed on this device; `reason` says where. */
  onError(reason: string): void;
  onTime(seconds: number, pos: Position): void;
};

type Slot = { pos: Position; src: AudioBufferSourceNode; gain: GainNode; start: number; end: number; skipped: number };

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };
type SessionNavigator = Navigator & { audioSession?: { type: string } };

let ctx: AudioContext | null = null;
let hooks: Hooks | null = null;
let slots: Slot[] = [];
let token = 0;
let pendingNext = false;
let finishAt: number | null = null;
let lastT = 0;
let loadingShown = false;
let pump: ReturnType<typeof setInterval> | null = null;

export function supported(): boolean {
  if (typeof window === "undefined") return false;
  return "AudioContext" in window || "webkitAudioContext" in window;
}

/** Creates and resumes the audio context. Call it inside the click that starts playback (iOS). */
export function unlock() {
  if (!supported()) return;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext!;
    ctx = new Ctor();
  }
  try {
    // Safari: play like media (through the silent switch and with the screen locked).
    const session = (navigator as SessionNavigator).audioSession;
    if (session && session.type !== "playback") session.type = "playback";
  } catch {}
  if (ctx.state !== "running") void ctx.resume().catch(() => {});
}

// --- decoded files: a few kept, the rest dropped ------------------------------

const buffers = new Map<string, Promise<AudioBuffer>>();
const KEEP = 4;

function load(url: string): Promise<AudioBuffer> {
  const hit = buffers.get(url);
  if (hit) {
    buffers.delete(url);
    buffers.set(url, hit);
    return hit;
  }
  const get = (mode: RequestCache) =>
    fetch(url, { cache: mode })
      .then((r) => {
        if (r.status !== 200) throw new Error(`http ${r.status}`);
        return r.arrayBuffer();
      })
      .then(decode);
  // A second try skips the browser cache, in case it holds a partial copy.
  const p = get("default").catch(() => get("reload"));
  p.catch(() => buffers.delete(url));
  buffers.set(url, p);
  while (buffers.size > KEEP) buffers.delete(buffers.keys().next().value!);
  return p;
}

/** decodeAudioData with both the callback form (older Safari) and the promise form. */
function decode(data: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    if (!ctx) return reject(new Error("no audio context"));
    try {
      const r = ctx.decodeAudioData(data, resolve, (e) => reject(e ?? new Error("decode")));
      if (r && typeof r.then === "function") r.then(resolve, reject);
    } catch (e) {
      reject(e);
    }
  });
}

export const describe = (e: unknown) => (e instanceof Error ? `${e.name}: ${e.message}` : String(e)).slice(0, 120);

function schedule(pos: Position, buf: AudioBuffer, when: number, skipped: number): Slot {
  const channels = Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i));
  const { from, to } = audibleSpan(channels, buf.sampleRate);
  const length = to - from;
  const src = ctx!.createBufferSource();
  src.buffer = buf;
  const gain = ctx!.createGain();
  src.connect(gain).connect(ctx!.destination);
  const points = fadePoints(when, length);
  gain.gain.setValueAtTime(points[0][1], points[0][0]);
  for (const [t, v] of points.slice(1)) gain.gain.linearRampToValueAtTime(v, t);
  src.start(when, from, length);
  return { pos, src, gain, start: when, end: when + length, skipped };
}

function release(s: Slot) {
  try {
    s.src.stop();
  } catch {}
  s.src.disconnect();
  s.gain.disconnect();
}

function started(s: Slot) {
  loadingShown = false;
  hooks?.onStart(s.pos, s.skipped);
  scheduleNext(token);
}

/** Loads and schedules what follows the last slot; a file that fails is passed over (three at most). */
function scheduleNext(t: number, after?: Position, carried = 0, failures = 0) {
  const last = slots.at(-1);
  if (!last || !hooks) return;
  const { pos, skipped } = hooks.next(after ?? last.pos);
  if (!pos) {
    finishAt = last.end;
    return;
  }
  pendingNext = true;
  load(hooks.urlOf(pos)).then(
    (buf) => {
      if (t !== token) return;
      pendingNext = false;
      const tail = slots.at(-1)!;
      slots.push(schedule(pos, buf, Math.max(tail.end, ctx!.currentTime + 0.02), skipped + carried));
    },
    () => {
      if (t !== token) return;
      pendingNext = false;
      if (failures >= 2) {
        finishAt = slots.at(-1)!.end;
        hooks?.onError("next files failed");
      } else scheduleNext(t, pos, carried + skipped + 1, failures + 1);
    },
  );
}

function tick() {
  if (!ctx || !hooks) return;
  const now = ctx.currentTime;
  const cur = slots[0];
  if (cur && ctx.state === "running" && now >= cur.start) {
    const d = now - Math.max(lastT, cur.start);
    if (d > 0 && d < 2) hooks.onTime(d, cur.pos);
  }
  lastT = now;
  while (slots.length > 1 && now >= slots[1].start) {
    release(slots.shift()!);
    started(slots[0]);
  }
  if (slots.length === 1 && now >= slots[0].end) {
    if (finishAt !== null) {
      release(slots[0]);
      slots = [];
      stopPump();
      hooks.onEnd();
    } else if (pendingNext && !loadingShown) {
      loadingShown = true;
      hooks.onLoading();
    }
  }
}

const startPump = () => {
  pump ??= setInterval(tick, 40);
};
function stopPump() {
  if (pump) clearInterval(pump);
  pump = null;
}

function clear() {
  token += 1;
  slots.forEach(release);
  slots = [];
  pendingNext = false;
  finishAt = null;
  loadingShown = false;
}

// --- controls ---------------------------------------------------------------------

/** Starts at `pos`, replacing whatever was playing. */
export function start(pos: Position, h: Hooks) {
  hooks = h;
  userPaused = false;
  unlock();
  clear();
  const t = token;
  h.onLoading();
  if (!ctx) return h.onError("no audio context");
  load(h.urlOf(pos))
    .then((buf) => {
      if (t !== token) return;
      if (ctx!.state !== "running") void ctx!.resume().catch(() => {});
      const s = schedule(pos, buf, ctx!.currentTime + 0.03, 0);
      slots = [s];
      lastT = ctx!.currentTime;
      startPump();
      started(s);
      // Some phones leave the context suspended without an error: then nothing would be heard.
      const startedAt = ctx!.currentTime;
      setTimeout(() => {
        if (t === token && ctx && ctx.currentTime - startedAt < 0.5 && !userPaused) h.onError(`audio context ${ctx.state}`);
      }, 2000);
    })
    .catch((e) => t === token && h.onError(describe(e)));
}

export function stop() {
  clear();
  stopPump();
  if (ctx && ctx.state === "running") void ctx.suspend().catch(() => {});
}

export const active = () => slots.length > 0;
export const paused = () => !!ctx && ctx.state !== "running";

let userPaused = false;

export function pause() {
  userPaused = true;
  if (ctx) void ctx.suspend().catch(() => {});
}

export function resume() {
  userPaused = false;
  unlock();
}

/** Seconds into the ayah now playing. */
export const elapsed = () => (ctx && slots[0] ? Math.max(0, ctx.currentTime - slots[0].start) : 0);

/** Settings changed (repeat, range, next surah): drop what was queued and queue again. */
export function refreshNext() {
  if (!slots.length) return;
  const keep = slots[0];
  slots.slice(1).forEach(release);
  slots = [keep];
  token += 1;
  pendingNext = false;
  finishAt = null;
  scheduleNext(token);
}
