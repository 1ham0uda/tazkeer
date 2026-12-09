/**
 * Pure helpers for continuous playback (continuous.ts). Kept apart so they are
 * tested without a browser.
 */

/** Below this a sample is digital or encoder silence (about -74 dBFS). */
export const SILENT = 2e-4;
/** Kept on each side of the audible part, so nothing heard is ever skipped. */
export const MARGIN = 0.005;
/** Fade at each join, to remove the click where a source file was cut mid-sound. */
export const FADE = 0.008;

/**
 * Seconds where the sound starts and ends in a decoded ayah. Only near-digital
 * silence at the edges is passed over (some files open with 80 ms of zeros);
 * anything audible, however quiet, is kept.
 */
export function audibleSpan(channels: ArrayLike<number>[], sampleRate: number): { from: number; to: number } {
  const length = channels[0]?.length ?? 0;
  const duration = length / sampleRate;
  const loud = (i: number) => channels.some((c) => Math.abs(c[i]) >= SILENT);
  let a = 0;
  while (a < length && !loud(a)) a++;
  if (a === length) return { from: 0, to: duration };
  let b = length - 1;
  while (b > a && !loud(b)) b--;
  return { from: Math.max(0, a / sampleRate - MARGIN), to: Math.min(duration, (b + 1) / sampleRate + MARGIN) };
}

/** Gain points for one ayah played from `start` for `length` seconds: fade in, hold, fade out. */
export function fadePoints(start: number, length: number): [number, number][] {
  if (length < FADE * 4) return [[start, 1]];
  return [
    [start, 0],
    [start + FADE, 1],
    [start + length - FADE, 1],
    [start + length, 0],
  ];
}
