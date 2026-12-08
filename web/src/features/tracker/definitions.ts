/**
 * Tracker contract (ADR 0008), shared by the browser store, the API and later
 * the mobile app. An entry says "the user marked <kind>/<ref> as done for
 * <period>, on date <on>". Entries hold IDs only, never religious text.
 *
 *   kind        cadence  ref                               period
 *   prayer      daily    fajr | dhuhr | asr | maghrib | isha   YYYY-MM-DD
 *   adhkar      daily    morning | evening | waking | sleep  YYYY-MM-DD
 *                        | after_<prayer> (fajr..isha)
 *   quran_page  khatma   "1".."604" (Madani page)            k<n>
 *   khatma      khatma   "start" | "plan-<days>" (1..365)    k<n>
 *   hadith      once     stable content ID                   ""
 *   fast        daily    ramadan | qada | voluntary          YYYY-MM-DD
 */
export const TRACKER_VERSION = 1;

export const PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;
/** Adhkar tied to a time of day, recorded once a day each. */
export const DAILY_ADHKAR = ["morning", "evening", "waking", "sleep"] as const;
/** Adhkar after each obligatory prayer, recorded per prayer per day. */
export const AFTER_PRAYER_ADHKAR = ["after_fajr", "after_dhuhr", "after_asr", "after_maghrib", "after_isha"] as const;
export const ADHKAR = [...DAILY_ADHKAR, ...AFTER_PRAYER_ADHKAR] as const;
export type AdhkarRef = (typeof ADHKAR)[number];
export const QURAN_PAGES = 604;

export const FASTS = ["ramadan", "qada", "voluntary"] as const;
export type TrackerKind = "prayer" | "adhkar" | "quran_page" | "khatma" | "hadith" | "fast";
export type Entry = { kind: TrackerKind; ref: string; period: string; on: string };

export const MAX_ENTRIES = 50_000;
export const MAX_BATCH = 1_000;

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const KHATMA = /^k[1-9]\d{0,3}$/;
/** A reading plan for a khatma: finish it in this many days (owner request, 8 December 2026). */
const PLAN = /^plan-(36[0-5]|3[0-5]\d|[12]\d\d|[1-9]\d?)$/;
const CONTENT_ID = /^[a-z0-9][a-z0-9:._-]{0,79}$/;

export function isDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const m = DATE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return y >= 2020 && y <= 2100 && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

export const entryKey = (e: Pick<Entry, "kind" | "ref" | "period">) => `${e.kind}|${e.ref}|${e.period}`;

export function keyToEntry(key: string, on: string): Entry | null {
  const [kind, ref, period, ...rest] = key.split("|");
  return rest.length ? null : parseEntry({ kind, ref, period, on });
}

/** Validates a bare key (for deletions), where the completion date is not known. */
export function parseKey(key: unknown): Entry | null {
  if (typeof key !== "string") return null;
  const period = key.split("|")[2] ?? "";
  return keyToEntry(key, isDate(period) ? period : "2020-01-01");
}

/** Validates an entry from any untrusted source (browser storage, API body). */
export function parseEntry(value: unknown): Entry | null {
  if (!value || typeof value !== "object") return null;
  const { kind, ref, period, on } = value as Record<string, unknown>;
  if (typeof ref !== "string" || typeof period !== "string" || !isDate(on)) return null;
  switch (kind) {
    case "prayer":
      return (PRAYERS as readonly string[]).includes(ref) && period === on ? { kind, ref, period, on } : null;
    case "adhkar":
      return (ADHKAR as readonly string[]).includes(ref) && period === on ? { kind, ref, period, on } : null;
    case "quran_page": {
      const n = Number(ref);
      return Number.isInteger(n) && n >= 1 && n <= QURAN_PAGES && String(n) === ref && KHATMA.test(period) ? { kind, ref, period, on } : null;
    }
    case "khatma":
      return (ref === "start" || PLAN.test(ref)) && KHATMA.test(period) ? { kind, ref, period, on } : null;
    case "fast":
      return (FASTS as readonly string[]).includes(ref) && period === on ? { kind, ref, period, on } : null;
    case "hadith":
      return CONTENT_ID.test(ref) && period === "" ? { kind, ref, period, on } : null;
    default:
      return null;
  }
}

/** The user's calendar date in this browser, YYYY-MM-DD. */
export function localDate(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDaysTo(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}
