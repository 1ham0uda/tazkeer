/**
 * Listening-time records shared by the browser and the API (ADR 0012, ADR 0015).
 * Shape: { v: 1, days: { "YYYY-MM-DD": { "reciter|surah": seconds } }, old: { "reciter|surah": seconds } }.
 */
export type Buckets = Record<string, number>;
export type ListeningData = { v: 1; days: Record<string, Buckets>; old: Buckets };

/** Days kept one by one; older time is folded into `old` so all-time totals stay. */
export const KEEP_DAYS = 400;
export const BUCKET_KEY = /^[a-z0-9-]{1,40}\|([1-9]\d?|10\d|11[0-4])$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const emptyListening = (): ListeningData => ({ v: 1, days: {}, old: {} });

function cleanBuckets(b: unknown, max: number): Buckets {
  const out: Buckets = {};
  if (b && typeof b === "object") for (const [k, s] of Object.entries(b)) if (BUCKET_KEY.test(k) && typeof s === "number" && s > 0 && s <= max) out[k] = s;
  return out;
}

/** Validates stored or received data; per-day buckets are capped at a day's length. */
export function parseListeningValue(v: unknown): ListeningData {
  const o = (v ?? {}) as Record<string, unknown>;
  if (o.v !== 1 || !o.days || typeof o.days !== "object") return emptyListening();
  const days: Record<string, Buckets> = {};
  for (const [d, b] of Object.entries(o.days as object)) if (DAY.test(d)) days[d] = cleanBuckets(b, 86_400);
  return { v: 1, days, old: cleanBuckets(o.old, 1e9) };
}

export const addTo = (b: Buckets, k: string, s: number) => {
  b[k] = (b[k] ?? 0) + s;
};

/** Sum of two records (used to show the account's totals plus time not yet sent). */
export function addListening(a: ListeningData, b: ListeningData): ListeningData {
  const days: Record<string, Buckets> = {};
  for (const src of [a, b]) for (const [d, bk] of Object.entries(src.days)) for (const [k, s] of Object.entries(bk)) addTo((days[d] ??= {}), k, s);
  const old: Buckets = { ...a.old };
  for (const [k, s] of Object.entries(b.old)) addTo(old, k, s);
  return { v: 1, days, old };
}

export const isEmptyListening = (d: ListeningData) => Object.keys(d.old).length === 0 && Object.values(d.days).every((b) => Object.keys(b).length === 0);

// --- summaries -----------------------------------------------------------------

export type ListeningSummary = {
  total: number;
  reciters: { id: string; seconds: number; surahs: { surah: number; seconds: number }[] }[];
  surahs: { surah: number; seconds: number; reciters: { id: string; seconds: number }[] }[];
};

/** Totals between two dates (inclusive), or over everything when no range is given. */
export function summarizeListening(d: ListeningData, range?: { from: string; to: string }): ListeningSummary {
  const all: Buckets = {};
  if (!range) for (const [k, s] of Object.entries(d.old)) addTo(all, k, s);
  for (const [day, b] of Object.entries(d.days)) {
    if (range && (day < range.from || day > range.to)) continue;
    for (const [k, s] of Object.entries(b)) addTo(all, k, s);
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
