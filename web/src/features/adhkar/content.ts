import { readFileSync } from "node:fs";
import path from "node:path";

/** One dhikr, verbatim from Hisn al-Muslim (ADR 0009). `en`/`tl` come from the English edition. */
export type Dhikr = { id: number; ar: string; repeat: number; en?: string; tl?: string };
export type AdhkarCategory = { id: number; ar: string; en: string; items: Dhikr[] };
type Edition = { edition_id: string; source_version: string; source_url: string; scholarly_status: string };
export type AdhkarManifest = {
  exportedAt: string;
  adhkar: {
    editions: { ar: Edition; en: Edition };
    book: { ar: string; en: string; authorAr: string; authorEn: string };
    categoryCount: number;
    itemCount: number;
  };
};

/** The morning and evening chapter, and other chapters shown first on the index. */
export const MORNING_EVENING = 27;
export const AFTER_PRAYER = 25;
/** Morning and evening are one chapter in the source; the site gives each its own page. */
export const SESSIONS = ["morning", "evening"] as const;
export type SessionSlug = (typeof SESSIONS)[number];
export const WAKING = 1;
export const SLEEP = 28;
export const FEATURED_AFTER_SESSIONS = [AFTER_PRAYER, WAKING, SLEEP] as const;
/** Chapters recorded once a day in the tracker (ADR 0008), besides morning/evening and after-prayer. */
export const DAILY_CHAPTER_REFS: Record<number, "waking" | "sleep"> = { [WAKING]: "waking", [SLEEP]: "sleep" };

const dir = path.join(process.cwd(), "content", "adhkar");

export function adhkarAvailable(): boolean {
  try {
    readFileSync(path.join(dir, "manifest.json"));
    return true;
  } catch {
    return false;
  }
}

let cache: AdhkarCategory[] | null = null;

export function loadCategories(): AdhkarCategory[] {
  cache ??= (JSON.parse(readFileSync(path.join(dir, "adhkar.json"), "utf8")) as { categories: AdhkarCategory[] }).categories;
  return cache;
}

export const loadCategory = (id: number) => loadCategories().find((c) => c.id === id);
export const loadAdhkarManifest = () => JSON.parse(readFileSync(path.join(dir, "manifest.json"), "utf8")) as AdhkarManifest;
