// Hisn al-Muslim adhkar, verbatim (ADR 0009, 0019).
export type Dhikr = { id: number; ar: string; repeat: number; en?: string; tl?: string };
export type AdhkarCategory = { id: number; ar: string; en: string; items: Dhikr[] };
type Edition = { edition_id: string; source_version: string; source_url: string; scholarly_status: string; source_name?: string; source_home?: string };
export type AdhkarManifest = {
  exportedAt: string;
  adhkar: { editions: { ar: Edition; en: Edition }; book: { ar: string; en: string; authorAr: string; authorEn: string } };
};

/** Same chapter numbers as the website (web/src/features/adhkar/content.ts). */
export const MORNING_EVENING = 27;
export const AFTER_PRAYER = 25;
export const WAKING = 1;
export const SLEEP = 28;
export const SESSIONS = ["morning", "evening"] as const;
export type SessionSlug = (typeof SESSIONS)[number];
export const FEATURED = [AFTER_PRAYER, WAKING, SLEEP] as const;

let cache: AdhkarCategory[] | null = null;
/* eslint-disable @typescript-eslint/no-require-imports */
export const loadCategories = () => (cache ??= (require("../../content/adhkar/adhkar.json") as { categories: AdhkarCategory[] }).categories);
export const loadCategory = (id: number) => loadCategories().find((c) => c.id === id);
export const adhkarManifest = () => require("../../content/adhkar/manifest.json") as AdhkarManifest;
