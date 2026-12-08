import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { excerpt, foldForSearch, locateInOriginal } from "@/lib/search-fold";
import { loadLineIndex, matchingLines, type LineIndex } from "@/server/line-index";
import { loadSurah, loadSurahList } from "./content";

/**
 * Quran search. Arabic matches against a folded copy of Tanzil simple-clean
 * (content/quran-search/ar.txt, matching only); results always show the
 * Uthmani text from the published export. English matches the translation.
 * Queries are not logged or stored.
 */
const dir = path.join(process.cwd(), "content", "quran-search");
const indexes: Partial<Record<"ar" | "en", LineIndex>> = {};
const index = (lang: "ar" | "en") => (indexes[lang] ??= loadLineIndex(path.join(dir, `${lang}.txt`)));

export function quranSearchAvailable(): boolean {
  try {
    readFileSync(path.join(dir, "manifest.json"));
    return true;
  } catch {
    return false;
  }
}

let starts: number[] | null = null;
/** Global ayah index (0-based, Mushaf order) -> surah and ayah. */
function place(i: number): { s: number; a: number } {
  if (!starts) {
    starts = [];
    let acc = 0;
    for (const s of loadSurahList()) {
      starts.push(acc);
      acc += s.ayahs;
    }
  }
  let s = starts.length - 1;
  while (starts[s] > i) s--;
  return { s: s + 1, a: i - starts[s] + 1 };
}

export const QURAN_PAGE = 30;
export type QuranHit = { s: number; a: number; p: number; text: string; lang: "ar" | "en"; en?: { text: string; hl: [number, number] | null; cutStart: boolean; cutEnd: boolean } };
export type QuranResult = { total: number; hits: QuranHit[] };

export function searchQuran(query: string, opts: { english: boolean; page: number; surah?: number }): QuranResult {
  const words = foldForSearch(query).split(" ").filter(Boolean);
  if (words.join("").length < 2) return { total: 0, hits: [] };
  const needles = words.map((w) => Buffer.from(w, "utf8"));
  const ar = matchingLines(index("ar"), needles);
  const arSet = new Set(ar);
  const en = opts.english ? matchingLines(index("en"), needles).filter((l) => !arSet.has(l)) : [];
  let all = [...ar.map((l) => ({ l, lang: "ar" as const })), ...en.map((l) => ({ l, lang: "en" as const }))].sort((x, y) => x.l - y.l);
  if (opts.surah) all = all.filter((m) => place(m.l).s === opts.surah);
  const longest = [...words].sort((a, b) => b.length - a.length)[0];
  const hits = all.slice(opts.page * QURAN_PAGE, (opts.page + 1) * QURAN_PAGE).map(({ l, lang }) => {
    const { s, a } = place(l);
    const ayah = loadSurah(s).ayahs[a - 1];
    const hit: QuranHit = { s, a, p: ayah.p, text: ayah.text, lang };
    if (lang === "en") {
      const t = readTranslation(s, a);
      if (t) hit.en = excerpt(t, locateInOriginal(t, longest), 80, 200);
    }
    return hit;
  });
  return { total: all.length, hits };
}

const notesCache = new Map<number, { n: number; en: string }[]>();
function readTranslation(s: number, a: number): string | null {
  let notes = notesCache.get(s);
  if (!notes) {
    try {
      notes = (JSON.parse(readFileSync(path.join(process.cwd(), "content", "quran-notes", "surah", `${String(s).padStart(3, "0")}.json`), "utf8")) as { ayahs: { n: number; en: string }[] }).ayahs;
    } catch {
      return null;
    }
    notesCache.set(s, notes);
  }
  return notes[a - 1]?.en ?? null;
}
