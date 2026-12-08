import { readFileSync } from "node:fs";
import path from "node:path";
import { foldForSearch } from "@/lib/search-fold";

/** Al-Qahtani, Sharh Asma' Allah al-Husna, as exported by scripts/export_web_sections.py (ADR 0009). */
export type QuranEvidence = { s?: number; a?: number; a2?: number; ref: string; ayahs?: { n: number; text: string }[] };
export type AllahName = {
  id: number;
  ar: string;
  meaning: string;
  explanation: string;
  related: string[];
  quran: QuranEvidence[];
  hadith: { text: string; ref?: string }[];
  statements: string[];
  sources: string[];
  book: { page: number | null; chapter: string | null; url: string | null };
};
type Edition = { edition_id: string; source_version: string; source_url: string; scholarly_status: string };
export type NamesManifest = { exportedAt: string; names: { edition: Edition; book: { ar: string; authorAr: string }; nameCount: number } };

const dir = path.join(process.cwd(), "content", "names");

export function namesAvailable(): boolean {
  try {
    readFileSync(path.join(dir, "manifest.json"));
    return true;
  } catch {
    return false;
  }
}

let cache: AllahName[] | null = null;
export function loadNames(): AllahName[] {
  cache ??= (JSON.parse(readFileSync(path.join(dir, "names.json"), "utf8")) as { names: AllahName[] }).names;
  return cache;
}

export const loadName = (id: number) => loadNames().find((n) => n.id === id);
export const loadNamesManifest = () => JSON.parse(readFileSync(path.join(dir, "manifest.json"), "utf8")) as NamesManifest;

/** Links a related-name string from the book to a name page, matching without diacritics (lookup only). */
export function findByPlain(plain: string): AllahName | undefined {
  const key = foldForSearch(plain);
  return loadNames().find((n) => foldForSearch(n.ar) === key);
}
