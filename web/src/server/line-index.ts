import "server-only";
import { readFileSync } from "node:fs";

/**
 * A folded text index held as a byte buffer (outside the JS heap): one record
 * per line. Used by the hadith and Quran searches; matching only, never shown.
 */
export type LineIndex = { buf: Buffer; starts: Int32Array };

export function loadLineIndex(file: string): LineIndex {
  const buf = readFileSync(file);
  const starts: number[] = [0];
  for (let i = buf.indexOf(10); i !== -1 && i + 1 < buf.length; i = buf.indexOf(10, i + 1)) starts.push(i + 1);
  return { buf, starts: Int32Array.from(starts) };
}

/** Line (0-based) that contains byte offset `pos`. */
function lineOf(starts: Int32Array, pos: number): number {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= pos) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** Lines that contain every word, in order. */
export function matchingLines({ buf, starts }: LineIndex, words: Buffer[]): number[] {
  const [first, ...rest] = [...words].sort((a, b) => b.length - a.length);
  const lines: number[] = [];
  let pos = buf.indexOf(first);
  while (pos !== -1) {
    const line = lineOf(starts, pos);
    const end = line + 1 < starts.length ? starts[line + 1] - 1 : buf.length;
    const row = buf.subarray(starts[line], end);
    if (rest.every((w) => row.includes(w))) lines.push(line);
    pos = buf.indexOf(first, end);
  }
  return lines;
}
