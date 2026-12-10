// Names of Allah from al-Qahtani's Sharh Asma' Allah al-Husna (ADR 0009, 0019).
import { foldForSearch } from "@tazkeer/core/search/fold";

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
type Edition = { edition_id: string; source_version: string; source_url: string; scholarly_status: string; source_name?: string; source_home?: string };
export type NamesManifest = { exportedAt: string; names: { edition: Edition; book: { ar: string; authorAr: string } } };

let cache: AllahName[] | null = null;
/* eslint-disable @typescript-eslint/no-require-imports */
export const loadNames = () => (cache ??= (require("../../content/names/names.json") as { names: AllahName[] }).names);
export const loadName = (id: number) => loadNames().find((n) => n.id === id);
export const namesManifest = () => require("../../content/names/manifest.json") as NamesManifest;

/** Links a related-name string from the book to a name, matching without diacritics (lookup only). */
export function findByPlain(plain: string): AllahName | undefined {
  const key = foldForSearch(plain);
  return loadNames().find((n) => foldForSearch(n.ar) === key);
}
