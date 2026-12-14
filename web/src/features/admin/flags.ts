/**
 * Feature flags and maintenance mode (owner instruction «كمل», 14 December 2026).
 *
 * Pure rules only: which path each flag covers, the defaults, what stays
 * reachable during maintenance and the small pages a blocked visitor sees.
 * The database half lives in `server/flags.ts`; nothing here knows about SQL.
 */

/** A feature of the site that can be switched off without touching the code. */
export type FeatureFlag =
  | "prayer"
  | "qibla"
  | "quran"
  | "listen"
  | "adhkar"
  | "hadith"
  | "names"
  | "tasbih"
  | "tracker"
  | "search"
  | "reminders";

/** Every switchable thing, including the site-wide maintenance gate. */
export type FlagId = FeatureFlag | "maintenance";

export const FEATURE_FLAGS: FeatureFlag[] = [
  "prayer",
  "qibla",
  "quran",
  "listen",
  "adhkar",
  "hadith",
  "names",
  "tasbih",
  "tracker",
  "search",
  "reminders",
];

/** Page sections and API prefixes each feature flag governs. */
const RULES: { flag: FeatureFlag; pages: string[]; apis: string[] }[] = [
  { flag: "prayer", pages: ["/prayer-times"], apis: [] },
  { flag: "qibla", pages: ["/qibla"], apis: [] },
  { flag: "quran", pages: ["/quran"], apis: ["/api/quran"] },
  { flag: "listen", pages: ["/listen"], apis: ["/api/audio", "/api/listening"] },
  { flag: "adhkar", pages: ["/adhkar"], apis: [] },
  { flag: "hadith", pages: ["/hadith"], apis: ["/api/hadith", "/api/packs/hadith"] },
  { flag: "names", pages: ["/names"], apis: [] },
  { flag: "tasbih", pages: ["/tasbih"], apis: [] },
  { flag: "tracker", pages: ["/tracker"], apis: ["/api/tracker"] },
  { flag: "search", pages: ["/search"], apis: ["/api/search"] },
  { flag: "reminders", pages: [], apis: ["/api/reminders"] },
];

/** Everything is on except maintenance, which is a deliberate act. */
export function defaultFlags(): Record<FlagId, boolean> {
  const flags = { maintenance: false } as Record<FlagId, boolean>;
  for (const flag of FEATURE_FLAGS) flags[flag] = true;
  return flags;
}

export function isFlagId(value: unknown): value is FlagId {
  return typeof value === "string" && (value === "maintenance" || (FEATURE_FLAGS as string[]).includes(value));
}

/** `/ar/quran/2` -> `/quran/2`; API paths and unknown locales pass through. */
export function stripLocale(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] === "ar" || segments[0] === "en") segments.shift();
  return `/${segments.join("/")}`;
}

/** A prefix match on whole segments: `/quran` matches `/quran/2`, never `/quranx`. */
const hasPrefix = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/** The flag governing a page or API path, or null when nothing gates it. */
export function flagForPath(pathname: string): FlagId | null {
  const path = stripLocale(pathname.split(/[?#]/)[0] ?? pathname);
  for (const rule of RULES) {
    if (rule.pages.some((p) => hasPrefix(path, p)) || rule.apis.some((p) => hasPrefix(path, p))) return rule.flag;
  }
  return null;
}

/**
 * True when a feature block may be shown — a home widget, for example.
 * A feature with no switch of its own (the Hijri card) always shows, and
 * `maintenance` never hides a block: it takes the whole page instead.
 */
export function widgetEnabled(flags: Record<FlagId, boolean>, feature: FlagId | "hijri"): boolean {
  if (feature === "hijri" || feature === "maintenance") return true;
  return flags[feature];
}

/** Endpoints that stay reachable while the site is closed for maintenance. */
const MAINTENANCE_EXEMPT = ["/api/admin", "/api/auth/logout", "/api/telemetry"];

/**
 * What maintenance mode lets through: the admin page and its endpoints (so the
 * site can be reopened), signing out, and the telemetry beacon. Everything
 * else — pages and APIs alike — gets a 503.
 */
export function maintenanceAllows(pathname: string): boolean {
  const path = stripLocale(pathname.split(/[?#]/)[0] ?? pathname);
  if (hasPrefix(path, "/admin")) return true;
  if (path.startsWith("/api/")) return MAINTENANCE_EXEMPT.some((p) => hasPrefix(path, p));
  return false;
}

/**
 * The whole response a blocked visitor gets: one self-contained page, both
 * languages, no assets and no scripts, so it works before any CSS loads.
 */
export function blockedPageHtml(status: 404 | 503): string {
  const title = status === 503 ? "الصيانة · Maintenance" : "غير متاح · Not available";
  const body =
    status === 503
      ? "الموقع مغلق مؤقتًا للصيانة. <span dir=\"ltr\">The site is temporarily closed for maintenance.</span>"
      : "هذه الميزة غير متاحة حاليًا. <span dir=\"ltr\">This feature is not available right now.</span>";
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;margin:0;display:grid;place-items:center;min-height:100vh;background:#faf7f2;color:#2b2620}main{text-align:center;padding:2rem;max-width:32rem}h1{font-size:1.4rem;margin:0 0 .75rem}p{line-height:1.8;margin:0;color:#5b534a}</style></head><body><main><h1>${title}</h1><p>${body}</p></main></body></html>`;
}
