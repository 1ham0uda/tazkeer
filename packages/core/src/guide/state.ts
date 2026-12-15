/**
 * Which guide belongs to a page, and what this device has already shown.
 * Kept apart from the guide's text, so a page can decide without loading it.
 */
import type { Surface } from "./content";

const SECTION_OF: [RegExp, string][] = [
  [/^\/quran\/(read|page|tafsir)(\/|$)/, "reader"],
  [/^\/quran\/\d+(\/|$)/, "reader"],
  [/^\/(quran|listen|alerts|qibla|adhkar|tasbih|tracker|hadith|names|hijri|search|account|settings)(\/|$)/, ""],
  [/^\/(prayer-times|prayer-settings)(\/|$)/, "prayer"],
  [/^\/adhan(\/|$)/, "alerts"],
  [/^\/more(\/|$)/, "start"],
];

/** The guide section for a page (its path without the language), or null when the page has none. */
export function sectionForPath(surface: Surface, path: string): string | null {
  const p = path.replace(/\/+$/, "") || "/";
  if (p === "/") return surface === "app" ? "prayer" : "start";
  for (const [re, id] of SECTION_OF) {
    const m = re.exec(p);
    if (!m) continue;
    const found = id || m[1];
    // The website sends no prayer alerts.
    return surface === "web" && found === "alerts" ? null : found;
  }
  return null;
}

/** Pages where nothing may open by itself: signing in, the admin area, the adhan, the guide. */
export const isQuiet = (path: string) => /^\/(admin|adhan|guide|dev-alarm)(\/|$)/.test(path) || /^\/account(\/|$)/.test(path);

// ---------------------------------------------------------------- what was seen

export type GuideState = {
  /** Cards and tips may appear by themselves. */
  auto: boolean;
  /** Sections whose cards have been shown. */
  seen: string[];
  /** Tips shown since the list last ran out. */
  tips: string[];
  /** Things the person already does, never suggested. */
  used: string[];
  /** Tips shown on `day`. */
  day: string;
  count: number;
};
export const emptyGuideState: GuideState = { auto: true, seen: [], tips: [], used: [], day: "", count: 0 };
export const TIPS_A_DAY = 2;
export const TIP_AFTER_MS = 20_000;
export const TIP_FOR_MS = 12_000;

const ids = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && /^[a-z.]{1,40}$/.test(x)))].slice(0, 200) : []);
export function parseGuideState(raw: unknown): GuideState {
  if (!raw || typeof raw !== "object") return emptyGuideState;
  const o = raw as Record<string, unknown>;
  return {
    auto: o.auto !== false,
    seen: ids(o.seen),
    tips: ids(o.tips),
    used: ids(o.used),
    day: typeof o.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.day) ? o.day : "",
    count: Number.isInteger(o.count) && (o.count as number) > 0 ? (o.count as number) : 0,
  };
}

const add = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);
export const withSeen = (s: GuideState, section: string): GuideState => ({ ...s, seen: add(s.seen, section) });
export const withUsed = (s: GuideState, task: string): GuideState => (s.used.includes(task) ? s : { ...s, used: add(s.used, task) });

/** The section whose cards should open by themselves here, if any. The app starts with "start" wherever it opens. */
export function autoSection(surface: Surface, path: string, s: GuideState): string | null {
  if (!s.auto || isQuiet(path)) return null;
  if (surface === "app" && !s.seen.includes("start")) return "start";
  const id = sectionForPath(surface, path);
  return id && !s.seen.includes(id) ? id : null;
}
