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
