import { readFileSync } from "node:fs";
import path from "node:path";
import { isReviewEdition } from "@/lib/edition";

export type SurahSummary = { n: number; ar: string; tr: string; en: string; ayahs: number; type: string };
export type Ayah = { n: number; g: number; text: string; juzStart?: number; sajda?: string };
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

const dir = path.join(process.cwd(), "content", "quran");
const read = <T,>(rel: string): T => JSON.parse(readFileSync(path.join(dir, rel), "utf8")) as T;

/** Content is read at build time and only in review builds. */
export function quranAvailable(): boolean {
  if (!isReviewEdition) return false;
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
