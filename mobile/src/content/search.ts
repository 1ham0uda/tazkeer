// Quran search on the phone. Arabic matches a folded copy of Tanzil
// simple-clean, English the translation; results show the Uthmani text.
// Queries are not stored or sent anywhere.
import { ayahStarts, placeOf } from "@tazkeer/core/quran/pages";
import { matchingLineIndexes, queryWords } from "@tazkeer/core/search/lines";
import { loadSurah, loadSurahList } from "./quran";

let ar: string[] | null = null;
let en: string[] | null = null;
let starts: number[] | null = null;
/* eslint-disable @typescript-eslint/no-require-imports */
const arLines = () => (ar ??= (require("../../content/quran-search/ar.json") as { lines: string[] }).lines);
const enLines = () => (en ??= (require("../../content/quran-search/en.json") as { lines: string[] }).lines);

export type QuranHit = { s: number; a: number; p: number; text: string; lang: "ar" | "en" };
export const MAX_HITS = 200;

export function searchQuran(query: string, english: boolean): { total: number; hits: QuranHit[] } | null {
  const words = queryWords(query);
  if (!words) return null;
  starts ??= ayahStarts(loadSurahList());
  const a = matchingLineIndexes(arLines(), words);
  const seen = new Set(a);
  const e = english ? matchingLineIndexes(enLines(), words).filter((l) => !seen.has(l)) : [];
  const all = [...a.map((l) => ({ l, lang: "ar" as const })), ...e.map((l) => ({ l, lang: "en" as const }))].sort((x, y) => x.l - y.l);
  const hits = all.slice(0, MAX_HITS).map(({ l, lang }) => {
    const { s, a: n } = placeOf(starts!, l);
    const ayah = loadSurah(s).ayahs[n - 1];
    return { s, a: n, p: ayah.p, text: ayah.text, lang };
  });
  return { total: all.length, hits };
}
