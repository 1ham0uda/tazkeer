import counts from "@/features/quran/ayah-counts.json";

/**
 * Playback order for per-ayah recitation audio (ADR 0012). Pure functions so
 * the order (basmala, repeats, ranges, moving to the next surah) is tested
 * without a browser. Ayah files are numbered 1..6236 across the Quran.
 */

export const AYAH_COUNTS: number[] = counts.ayahCounts;
export const TOTAL_AYAHS = 6236;

const starts: number[] = [];
{
  let g = 1;
  for (const c of AYAH_COUNTS) {
    starts.push(g);
    g += c;
  }
}

export const globalOf = (surah: number, ayah: number) => starts[surah - 1] + ayah - 1;

export function surahAyahOf(g: number): { surah: number; ayah: number } {
  let lo = 0, hi = 113;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= g) lo = mid;
    else hi = mid - 1;
  }
  return { surah: lo + 1, ayah: g - starts[lo] + 1 };
}

/** Every surah but al-Fatiha (whose first ayah is the basmala) and at-Tawba opens with the basmala. */
export const opensWithBasmala = (surah: number) => surah !== 1 && surah !== 9;

/** The basmala is played from the reciter's own recording of al-Fatiha 1:1. */
export const BASMALA_FILE = 1;

export type Ranges = [number, number][];

export const inRanges = (ranges: Ranges, g: number) => ranges.some(([a, b]) => g >= a && g <= b);

/** A position in the queue. `basmala` plays file 1 before ayah 1 of `surah`. */
export type Position = { surah: number; ayah: number; basmala: boolean; repeat: number; loop: number };

export type Settings = {
  /** Plays of each ayah; 0 = without end. */
  repeatEach: number;
  /** Optional range within one surah, played `loops` times (0 = without end). */
  range: { surah: number; from: number; to: number; loops: number } | null;
  /** After the last ayah of a surah, go on to the next one. */
  continueNext: boolean;
};

export const DEFAULT_SETTINGS: Settings = { repeatEach: 1, range: null, continueNext: true };

export const fileOf = (p: Position) => (p.basmala ? BASMALA_FILE : globalOf(p.surah, p.ayah));

/** Where playback starts for a chosen ayah: the basmala comes first at the top of a surah. */
export function startAt(surah: number, ayah: number): Position {
  return { surah, ayah, basmala: ayah === 1 && opensWithBasmala(surah), repeat: 1, loop: 1 };
}

/** The position after `p` finishes, or null when playback should stop. */
export function nextPosition(p: Position, s: Settings): Position | null {
  if (p.basmala) return { ...p, basmala: false, repeat: 1 };
  if (s.repeatEach === 0 || p.repeat < s.repeatEach) return { ...p, repeat: p.repeat + 1 };

  const r = s.range;
  if (r && r.surah === p.surah && p.ayah === r.to) {
    if (r.loops === 0 || p.loop < r.loops) return { ...startAt(r.surah, r.from), loop: p.loop + 1 };
    return null;
  }
  if (p.ayah < AYAH_COUNTS[p.surah - 1]) return { surah: p.surah, ayah: p.ayah + 1, basmala: false, repeat: 1, loop: p.loop };
  if (!r && s.continueNext && p.surah < 114) return startAt(p.surah + 1, 1);
  return null;
}

/** Moves forward to the next position whose file exists (skipping gaps); counts the skipped ayahs. */
export function nextPlayable(p: Position, s: Settings, missing: Ranges): { pos: Position | null; skipped: number } {
  let pos = nextPosition(p, s);
  let skipped = 0;
  // A missing file is passed over once, whatever the repeat setting.
  const pass = { ...s, repeatEach: 1 };
  for (let guard = 0; pos && inRanges(missing, fileOf(pos)); guard++) {
    if (guard > TOTAL_AYAHS * 2) return { pos: null, skipped };
    if (!pos.basmala) skipped++;
    pos = nextPosition(pos, pass);
  }
  return { pos, skipped };
}

/** The first playable position at or after a chosen ayah. */
export function firstPlayable(start: Position, s: Settings, missing: Ranges): { pos: Position | null; skipped: number } {
  if (!inRanges(missing, fileOf(start))) return { pos: start, skipped: 0 };
  const r = nextPlayable(start, { ...s, repeatEach: 1 }, missing);
  return { pos: r.pos, skipped: r.skipped + (start.basmala ? 0 : 1) };
}

/** Previous ayah in the same surah (for the "previous" button). */
export function previousAyah(p: Position): Position {
  if (p.basmala || p.ayah === 1) return startAt(p.surah, 1);
  return { surah: p.surah, ayah: p.ayah - 1, basmala: false, repeat: 1, loop: p.loop };
}

/** Next ayah, ignoring repeats (for the "next" button). */
export function followingAyah(p: Position, s: Settings): Position | null {
  if (p.basmala) return { ...p, basmala: false, repeat: 1 };
  return nextPosition({ ...p, repeat: Number.MAX_SAFE_INTEGER }, { ...s, repeatEach: 1 });
}

/** Seconds per surah from per-ayah durations (ms, index 0 = file 1). */
export function surahSeconds(durationsMs: number[]): number[] {
  return AYAH_COUNTS.map((c, i) => {
    let sum = 0;
    for (let g = starts[i]; g < starts[i] + c; g++) sum += durationsMs[g - 1] ?? 0;
    if (opensWithBasmala(i + 1)) sum += durationsMs[0] ?? 0;
    return Math.round(sum / 1000);
  });
}

export function formatDuration(seconds: number, locale: string): string {
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), s = seconds % 60;
  const nf = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  const n1 = new Intl.NumberFormat(locale, { useGrouping: false });
  return h ? `${n1.format(h)}:${nf.format(m)}:${nf.format(s)}` : `${n1.format(m)}:${nf.format(s)}`;
}
