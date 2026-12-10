// The Quran pack inside the app (Tanzil Uthmani 1.1, verbatim; ADR 0019).
import { buildPages, juzStartPages, type QuranPage, type SurahFile, type SurahSummary } from "@tazkeer/core/quran/pages";
import { surahFiles } from "./files";

export type { Ayah, PageSegment, QuranPage, SurahFile, SurahSummary } from "@tazkeer/core/quran/pages";
export { PAGE_COUNT } from "@tazkeer/core/quran/pages";

/* eslint-disable @typescript-eslint/no-require-imports */
const surahList = (require("../../content/quran/surahs.json") as { surahs: SurahSummary[] }).surahs;
export type QuranManifest = {
  exportedAt: string;
  quran: { edition: { edition_id: string; source_version: string; scholarly_status: string }; source: { display_name: string; source_url: string; attribution_text: string }; notice: string };
  font: { file: string; version: string; licence: string };
};
export const quranManifest = () => require("../../content/quran/manifest.json") as QuranManifest;

export const loadSurahList = () => surahList;
const surahCache = new Map<number, SurahFile>();
export function loadSurah(n: number): SurahFile {
  let f = surahCache.get(n);
  if (!f) surahCache.set(n, (f = surahFiles[n]() as SurahFile));
  return f;
}

let pages: QuranPage[] | null = null;
export const loadPages = () => (pages ??= buildPages(loadSurah));
export const loadPage = (p: number) => loadPages()[p - 1];
let juz: { juz: number; page: number }[] | null = null;
export const loadJuzStarts = () => (juz ??= juzStartPages(loadPages()));

/** First page of a surah (and of an ayah within it). */
export const pageOf = (surah: number, ayah = 1) => loadSurah(surah).ayahs[Math.max(0, ayah - 1)]?.p ?? 1;
