import { readFileSync } from "node:fs";
import path from "node:path";

import { buildPages, juzStartPages as juzStarts, type QuranPage, type SurahFile, type SurahSummary } from "@tazkeer/core/quran/pages";

export { PAGE_COUNT } from "@tazkeer/core/quran/pages";
export type { Ayah, PageSegment, QuranPage, SurahFile, SurahSummary } from "@tazkeer/core/quran/pages";
export type QuranManifest = {
  exportedAt: string;
  quran: {
    edition: { edition_id: string; source_version: string; scholarly_status: string };
    source: { display_name: string; source_url: string; attribution_text: string };
    notice: string;
    ayahCount: number;
    textSha256: string;
  };
  font: { file: string; version: string; licence: string };
};

const dir = path.join(process.cwd(), "content", "quran");
const read = <T,>(rel: string): T => JSON.parse(readFileSync(path.join(dir, rel), "utf8")) as T;

/**
 * The Quran export (scripts/export_web_content.py) is read at build time.
 * Publication follows the owner decision in ADR 0006.
 */
export function quranAvailable(): boolean {
  try {
    readFileSync(path.join(dir, "manifest.json"));
    return true;
  } catch {
    return false;
  }
}

export const loadManifest = () => read<QuranManifest>("manifest.json");
export const loadSurahList = () => read<{ surahs: SurahSummary[] }>("surahs.json").surahs;
export const loadSurah = (n: number) => read<SurahFile>(`surah/${String(n).padStart(3, "0")}.json`);

let pageIndex: QuranPage[] | null = null;

/** Groups every ayah by its Madani page number, keeping the text untouched. */
export const loadPages = (): QuranPage[] => (pageIndex ??= buildPages(loadSurah));

export const loadPage = (p: number) => loadPages()[p - 1];

/**
 * Where a surah (or one of its ayahs) is read: the Mushaf page that holds it,
 * scrolled to the ayah. Reading is by page only (owner decision, 2026-12-10).
 */
export function surahHref(locale: string, surah: number, ayah = 1): string {
  const ayahs = loadSurah(surah).ayahs;
  const a = ayahs[ayah - 1] ?? ayahs[0];
  return `/${locale}/quran/page/${a.p}#a${surah}-${a.n}`;
}

/** First page of each juz, for the index. */
export const juzStartPages = () => juzStarts(loadPages());
