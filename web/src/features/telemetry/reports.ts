/**
 * Pure helpers for the admin reports (ADR 0025): query validation, grouping
 * and the report shapes shared by the API route and the admin page. No
 * database here, so all of it is testable on its own.
 */

export type RangeDays = 7 | 30 | 90;
export const RANGES: RangeDays[] = [7, 30, 90];

export type ReportKind = "pages" | "trend" | "api" | "errors" | "features" | "listening" | "signups" | "accounts" | "tracker" | "messages";
export const REPORT_KINDS: ReportKind[] = ["pages", "trend", "api", "errors", "features", "listening", "signups", "accounts", "tracker", "messages"];

/** Validates `?kind=&range=`; null for anything else. */
export function parseReportQuery(kind: unknown, range: unknown): { kind: ReportKind; range: RangeDays } | null {
  if (!REPORT_KINDS.includes(kind as ReportKind)) return null;
  const days = Number(range);
  if (!RANGES.includes(days as RangeDays)) return null;
  return { kind: kind as ReportKind, range: days as RangeDays };
}

/** Today as `YYYY-MM-DD` in UTC, the day boundary every report uses. */
export function utcDay(now = Date.now()): string {
  return new Date(Math.floor(now / 86_400_000) * 86_400_000).toISOString().slice(0, 10);
}

/** The UTC day a report starts on: today and the (range − 1) days before it. */
export function rangeStart(range: number, now = Date.now()): string {
  const day = Math.floor(now / 86_400_000) - (range - 1);
  return new Date(day * 86_400_000).toISOString().slice(0, 10);
}

/** Every UTC day from `start` to `end` inclusive, so gaps in a series show as zeros. */
export function daysBetween(start: string, end: string): string[] {
  const out: string[] = [];
  let t = Date.parse(`${start}T00:00:00.000Z`);
  const last = Date.parse(`${end}T00:00:00.000Z`);
  while (Number.isFinite(t) && t <= last) {
    out.push(new Date(t).toISOString().slice(0, 10));
    t += 86_400_000;
  }
  return out;
}

export type PageRow = { path: string; locale: string; n: number };

/** The most visited paths, with the two languages side by side. */
export function topPaths(rows: PageRow[], limit = 30): { path: string; ar: number; en: number; total: number }[] {
  const byPath = new Map<string, { ar: number; en: number; total: number }>();
  for (const r of rows) {
    const cur = byPath.get(r.path) ?? { ar: 0, en: 0, total: 0 };
    if (r.locale === "ar") cur.ar += r.n;
    else cur.en += r.n;
    cur.total += r.n;
    byPath.set(r.path, cur);
  }
  return [...byPath]
    .map(([path, v]) => ({ path, ...v }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}

/** Which product feature a page path belongs to, for the adoption report. */
const FEATURE_BY_SECTION: Record<string, string> = {
  "": "home",
  quran: "quran",
  listen: "listen",
  adhkar: "adhkar",
  hadith: "hadith",
  names: "names",
  tasbih: "tasbih",
  tracker: "tracker",
  "prayer-times": "prayer",
  qibla: "qibla",
  hijri: "hijri",
  search: "search",
  account: "account",
};

export function featureOf(path: string): string {
  return FEATURE_BY_SECTION[path.split("/")[1]?.toLowerCase() ?? ""] ?? "site";
}

/** Adds each path's views up per feature, as a share of all views in the range. */
/** The parts of the product, so one that nobody opened still shows in the report with a zero. */
export const PRODUCT_FEATURES = ["prayer", "qibla", "quran", "listen", "adhkar", "hadith", "names", "tasbih", "tracker", "hijri", "search"];

export function featureTotals(rows: { path: string; n: number; client?: string }[]): { feature: string; views: number; app: number; share: number }[] {
  const totals = new Map<string, number>(PRODUCT_FEATURES.map((f) => [f, 0]));
  const inApp = new Map<string, number>();
  let all = 0;
  for (const r of rows) {
    const feature = featureOf(r.path);
    if (r.client === "app") inApp.set(feature, (inApp.get(feature) ?? 0) + r.n);
    totals.set(feature, (totals.get(feature) ?? 0) + r.n);
    all += r.n;
  }
  return [...totals]
    .map(([feature, views]) => ({ feature, views, app: inApp.get(feature) ?? 0, share: all > 0 ? views / all : 0 }))
    .sort((a, b) => b.views - a.views);
}

/* ------------------------------------------------------------------ Shapes */

export type PagesReport = { rows: { path: string; ar: number; en: number; total: number }[]; total: number };
/** `previous` is the total of the same number of days just before, or null unless all of them were measured. */
export type TrendReport = { rows: { day: string; views: number }[]; total: number; app: number; previous: number | null };
export type ApiReport = { rows: { route: string; calls: number; avgMs: number; errorRate: number }[] };
export type ErrorsReport = { rows: { path: string; kind: "server" | "client"; message: string; count: number; lastDay: string }[] };
export type FeaturesReport = { rows: { feature: string; views: number; app: number; share: number }[] };
export type ListeningReport = {
  minutes: number;
  listeners: number;
  reciters: { id: string; nameAr: string; nameEn: string; minutes: number }[];
  surahs: { surah: number; ar: string; tr: string; minutes: number }[];
  /** Ayah files played per reciter by everyone, signed in or not (from the API counters). */
  plays: { id: string; nameAr: string; nameEn: string; n: number }[];
};

/* Growth and accounts: counts only, never an e-mail address or a user id (ADR 0025). */

export type SignupsReport = {
  rows: { day: string; signups: number; sessions: number }[];
  totals: { users: number; verified: number; resets: number };
};
export type AccountsReport = {
  users: number;
  verified: number;
  active30d: number;
  liveSessions: number;
  remindersOn: number;
  remindersOff: number;
  ar: number;
  en: number;
};
export type TrackerReport = { rows: { kind: string; entries: number; accounts: number }[] };
export type MessagesReport = {
  totals: { new: number; open: number; closed: number };
  byKind: { kind: string; n: number }[];
  avgCloseHours: number | null;
};

export type ReportData = PagesReport | TrendReport | ApiReport | ErrorsReport | FeaturesReport | ListeningReport | SignupsReport | AccountsReport | TrackerReport | MessagesReport;
