/**
 * Route shapes for the usage counters (ADR 0025). Everything here is pure so it
 * can be tested without a server: what reaches the database is a normalised
 * path, never a query string, an id or anything that could identify a person.
 */

/** Longest path kept, so one odd URL cannot bloat a row. */
export const MAX_PATH = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** The start of the UTC hour containing `ms`, matching the `page_views.bucket` rows. */
export function hourBucket(ms: number): number {
  return Math.floor(ms / 3_600_000) * 3_600_000;
}

/** The UTC day containing `ms` as `YYYY-MM-DD`, matching `error_events.day`. */
export function dayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * A page path for the counter: locale split off, ids collapsed.
 * `/ar/quran/page/2?x=1` -> `{ path: "/quran/page/:n", locale: "ar" }`.
 * Returns null for anything that is not a plain site path.
 */
export function normalizePath(input: unknown, locale?: unknown): { path: string; locale: "ar" | "en" } | null {
  if (typeof input !== "string" || input.length > 500 || !input.startsWith("/") || input.includes("\\")) return null;
  const clean = input.split(/[?#]/)[0] ?? "";
  const segments = clean.split("/").filter(Boolean);
  if (segments.length === 0 || segments.some((s) => /[^\p{L}\p{N}:_-]/u.test(s))) return null;
  const head = segments[0];
  const hasLocale = head === "ar" || head === "en";
  const pathLocale = hasLocale ? head : null;
  const rest = hasLocale ? segments.slice(1) : segments;
  const out = rest.map((seg) => (/^\d+$/.test(seg) ? ":n" : seg));
  const path = `/${out.join("/")}`.slice(0, MAX_PATH);
  const loc = pathLocale ?? (locale === "en" ? "en" : "ar");
  return { path, locale: loc };
}

/**
 * An API route for the counter: `/api/quran/bookmarks/<uuid>` -> `/api/quran/bookmarks/:id`.
 * Ids, file names and long tokens collapse so the table stays small.
 */
export function normalizeApiRoute(input: unknown): string {
  if (typeof input !== "string" || !input.startsWith("/api/")) return "/api/unknown";
  const clean = input.split(/[?#]/)[0] ?? "";
  const segments = clean.split("/").filter(Boolean);
  const out = segments.map((seg, i) => {
    if (i <= 1) return seg; // "api" and the section name are always kept
    if (UUID.test(seg) || /^\d+$/.test(seg) || seg.length > 32 || seg.includes(".")) return ":id";
    return seg;
  });
  return `/${out.join("/")}`.slice(0, MAX_PATH);
}
