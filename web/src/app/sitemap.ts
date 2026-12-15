import type { MetadataRoute } from "next";
import { listReciters } from "@/server/audio";
import { adhkarAvailable, loadCategories, MORNING_EVENING, SESSIONS } from "@/features/adhkar/content";
import { hadithAvailable, loadBooks } from "@/features/hadith/content";
import { loadNames, namesAvailable } from "@/features/names/content";
import { quranAvailable } from "@/features/quran/content";
import { notesAvailable } from "@/features/quran/notes";
import { isReviewEdition } from "@/lib/edition";
import { locales } from "@/i18n/config";

/** Public pages for search engines, each with its Arabic and English address (ADR 0016). */
export const dynamic = "force-dynamic";

const BASE = "https://tazkeer.app";
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

function paths(): { path: string; priority: number; freq: MetadataRoute.Sitemap[number]["changeFrequency"] }[] {
  const out: { path: string; priority: number; freq: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [];
  const add = (path: string, priority: number, freq: MetadataRoute.Sitemap[number]["changeFrequency"] = "monthly") => out.push({ path, priority, freq });
  add("", 1, "weekly");
  for (const p of ["/prayer-times", "/qibla", "/hijri", "/quran", "/adhkar", "/hadith", "/names", "/listen", "/tasbih", "/tracker"]) add(p, 0.9);
  for (const p of ["/guide", "/contact", "/credits", "/privacy", "/terms"]) add(p, 0.3, "yearly");
  if (quranAvailable()) {
    if (notesAvailable()) for (const s of range(114)) add(`/quran/${s}/tafsir`, 0.6);
    for (const p of range(604)) add(`/quran/page/${p}`, 0.5, "yearly");
    for (const s of range(114)) add(`/listen/surah/${s}`, 0.6);
    for (const r of listReciters()) {
      add(`/listen/reciter/${r.id}`, 0.6);
      for (const s of range(114)) add(`/listen/reciter/${r.id}/${s}`, 0.4);
    }
  }
  // The morning-and-evening chapter's own number redirects to its session pages.
  if (adhkarAvailable()) for (const id of [...SESSIONS, ...loadCategories().filter((c) => c.id !== MORNING_EVENING).map((c) => String(c.id))]) add(`/adhkar/${id}`, 0.7);
  if (namesAvailable()) for (const n of loadNames()) add(`/names/${n.id}`, 0.6);
  if (hadithAvailable())
    for (const b of loadBooks()) {
      add(`/hadith/${b.slug}`, 0.7);
      for (const c of b.chapters) add(`/hadith/${b.slug}/${c.i}`, 0.5);
    }
  return out;
}

export default function sitemap(): MetadataRoute.Sitemap {
  if (isReviewEdition) return [];
  return paths().flatMap(({ path, priority, freq }) =>
    locales.map((locale) => ({
      url: `${BASE}/${locale}${path}`,
      changeFrequency: freq,
      priority,
      alternates: { languages: { ar: `${BASE}/ar${path}`, en: `${BASE}/en${path}`, "x-default": `${BASE}/ar${path}` } },
    })),
  );
}
