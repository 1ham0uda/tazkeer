/**
 * Shared contract for per-user state documents (ADR 0010), used by the
 * browser and the API (and later the mobile app). Each document is replaced
 * whole; the newer `updatedAt` wins.
 */
import { parsePrefsValue } from "../prayer/prefs";
import { isDate } from "../tracker/definitions";
import { parseSettings } from "./settings";

export const COUNT_KEY = /^(\d{1,3}:[a-z]{0,10}:\d{1,4}|t:[a-z0-9]{1,16})$/;
export const MAX_COUNT = 1_000_000;
export const MAX_COUNT_KEYS = 400; // keeps a day within the 10 KB request limit
export const MAX_TASBIH = 50;
export const KEEP_COUNT_DAYS = 400;

export type Counts = Record<string, number>;
export type Tasbih = { id: string; label: string; target: number | null; total: number };
/** Qada days the user owes, as they enter it, and the date they set it (fasts on or after it count against it). */
export type Fasting = { qadaOwed: number; since: string };

export const countsName = (day: string) => `counts:${day}`;

export function isStateName(name: unknown): name is string {
  if (typeof name !== "string") return false;
  if (name === "tasbih" || name === "fasting" || name === "prayer" || name === "settings") return true;
  return name.startsWith("counts:") && isDate(name.slice(7));
}

/** Validates counts: known key shapes, whole numbers in range. */
export function parseCounts(value: unknown): Counts | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length > MAX_COUNT_KEYS) return null;
  const out: Counts = {};
  for (const [k, n] of entries) {
    if (!COUNT_KEY.test(k) || !Number.isInteger(n) || (n as number) < 0 || (n as number) > MAX_COUNT) return null;
    if ((n as number) > 0) out[k] = n as number;
  }
  return out;
}

/** Validates the tasbih list: user-written labels (not religious source text), optional target. */
export function parseTasbih(value: unknown): Tasbih[] | null {
  if (!Array.isArray(value) || value.length > MAX_TASBIH) return null;
  const out: Tasbih[] = [];
  const ids = new Set<string>();
  for (const v of value) {
    const { id, label, target, total } = (v ?? {}) as Record<string, unknown>;
    if (typeof id !== "string" || !/^[a-z0-9]{1,16}$/.test(id) || ids.has(id)) return null;
    if (typeof label !== "string" || label.trim().length === 0 || label.length > 60) return null;
    if (target !== null && !(Number.isInteger(target) && (target as number) >= 1 && (target as number) <= 100_000)) return null;
    if (!Number.isInteger(total) || (total as number) < 0 || (total as number) > 100_000_000) return null;
    ids.add(id);
    out.push({ id, label: label.trim(), target: target as number | null, total: total as number });
  }
  return out;
}

export function parseFasting(value: unknown): Fasting | null {
  const { qadaOwed, since } = (value ?? {}) as Record<string, unknown>;
  if (!Number.isInteger(qadaOwed) || (qadaOwed as number) < 0 || (qadaOwed as number) > 10_000 || !isDate(since)) return null;
  return { qadaOwed: qadaOwed as number, since: since as string };
}

export function parseState(name: string, data: unknown): unknown | null {
  if (name === "prayer") return data && typeof data === "object" ? parsePrefsValue(data) : null;
  if (name === "settings") return parseSettings(data);
  return name === "tasbih" ? parseTasbih(data) : name === "fasting" ? parseFasting(data) : parseCounts(data);
}

/** Merges two count maps by taking the larger value per key (used once, when a guest signs in). */
export function maxMerge(a: Counts, b: Counts): Counts {
  const out: Counts = { ...a };
  for (const [k, n] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, n);
  return out;
}

/** Tasbih lists joining (a guest list into the account's): same ids keep the larger total; other ids are added. */
export function mergeTasbih(account: Tasbih[], local: Tasbih[]): Tasbih[] {
  const out = account.map((a) => {
    const l = local.find((x) => x.id === a.id);
    return l ? { ...a, total: Math.max(a.total, l.total) } : a;
  });
  for (const l of local) if (!out.some((x) => x.id === l.id)) out.push(l);
  return out.slice(0, MAX_TASBIH);
}
