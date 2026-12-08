import { readFileSync } from "node:fs";
import path from "node:path";

export type SurahSummary = { n: number; ar: string; tr: string; en: string; ayahs: number; type: string };
export type Ayah = { n: number; g: number; p: number; text: string; juzStart?: number; sajda?: string };
export type SurahFile = { notice: string; edition: string; surah: number; bismillah: string | null; ayahs: Ayah[] };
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

/** One surah's part of a Madani page. */
export type PageSegment = { surah: number; bismillah: string | null; startsSurah: boolean; ayahs: Ayah[] };
export type QuranPage = { p: number; juz: number; segments: PageSegment[] };

export const PAGE_COUNT = 604;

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
export function loadPages(): QuranPage[] {
  if (pageIndex) return pageIndex;
  const pages: QuranPage[] = [];
  let juz = 1;
  for (let s = 1; s <= 114; s++) {
    const file = loadSurah(s);
    for (const ayah of file.ayahs) {
      if (ayah.juzStart) juz = ayah.juzStart;
      let page = pages[ayah.p - 1];
      if (!page) page = pages[ayah.p - 1] = { p: ayah.p, juz, segments: [] };
      let seg = page.segments.at(-1);
      if (!seg || seg.surah !== s) {
        seg = { surah: s, bismillah: ayah.n === 1 ? file.bismillah : null, startsSurah: ayah.n === 1, ayahs: [] };
        page.segments.push(seg);
      }
      seg.ayahs.push(ayah);
    }
  }
  pageIndex = pages;
  return pages;
}

export const loadPage = (p: number) => loadPages()[p - 1];

/** First page of each juz, for the index. */
export function juzStartPages(): { juz: number; page: number }[] {
  const out: { juz: number; page: number }[] = [];
  for (const page of loadPages())
    for (const seg of page.segments) for (const a of seg.ayahs) if (a.juzStart) out.push({ juz: a.juzStart, page: page.p });
  return out;
}
