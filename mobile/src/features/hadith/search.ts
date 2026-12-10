// Hadith search on the phone, over the downloaded books that include search
// files. Same rules as the website (web/src/features/hadith/search.ts): all
// words must appear; Arabic is always searched, English when asked; results
// quote a verbatim excerpt of the original. Local queries are not stored or
// sent; books that are not downloaded are searched through the website.
import { chapterOf } from "@tazkeer/core/hadith/pack";
import { excerpt, locateInOriginal } from "@tazkeer/core/search/fold";
import { queryWords } from "@tazkeer/core/search/lines";
import { api } from "@/features/account/api";
import { HadithPackError, installedBook, loadChapter, matchLines, type Installed } from "./pack";

export const PAGE = 20;
export type Match = { slug: string; version: string; n: number; lang: "ar" | "en" };
export type SearchHit = Match & { chapter: number; text: string; hl: [number, number] | null; cutStart: boolean; cutEnd: boolean };

/** Every match, in book then number order; null if the query is too short. */
export async function findMatches(query: string, books: [string, Installed][], english: boolean): Promise<{ words: string[]; matches: Match[] } | null> {
  const words = queryWords(query);
  if (!words) return null;
  const matches: Match[] = [];
  for (const [slug, { version }] of books) {
    const ar = await matchLines(slug, version, "ar", words);
    const seen = new Set(ar);
    const en = english ? (await matchLines(slug, version, "en", words)).filter((n) => !seen.has(n)) : [];
    const all = [...ar.map((n) => ({ n, lang: "ar" as const })), ...en.map((n) => ({ n, lang: "en" as const }))].sort((x, y) => x.n - y.n);
    for (const m of all) matches.push({ slug, version, ...m });
  }
  return { words, matches };
}

/** Excerpts for one page of matches, from the checked chapter files. */
export async function loadHits(matches: Match[], words: string[]): Promise<SearchHit[]> {
  const longest = [...words].sort((a, b) => b.length - a.length)[0];
  const out: SearchHit[] = [];
  for (const m of matches) {
    const book = await installedBook(m.slug, m.version);
    const c = book && chapterOf(book, m.n);
    if (!c) continue;
    const h = (await loadChapter(m.slug, m.version, c.i)).find((x) => x.n === m.n);
    if (!h) continue;
    const original = m.lang === "ar" ? h.ar : `${h.nr ? `${h.nr} ` : ""}${h.en ?? ""}`;
    out.push({ ...m, chapter: c.i, ...excerpt(original, locateInOriginal(original, longest)) });
  }
  return out;
}

// ---- Online (books not downloaded) --------------------------------------------

/**
 * The website's hadith search (the same index and rules as above). The query
 * goes in a POST body, never in a URL, and the website does not keep it.
 */
export async function searchOnline(query: string, book: string | null, english: boolean, page: number): Promise<{ total: number; hits: SearchHit[] }> {
  const r = await api<{ total: number; hits: { book: string; n: number; chapter: number; lang: "ar" | "en"; text: string; hl: [number, number] | null; cutStart: boolean; cutEnd: boolean }[] }>("/api/hadith/search", {
    method: "POST",
    auth: false,
    body: { q: query, book: book ?? undefined, page, lang: english ? "en" : "ar" },
  });
  if (!r.ok) throw new HadithPackError(r.status === 0 ? "offline" : "server");
  const hits = (r.data?.hits ?? []).map((h) => ({ slug: h.book, version: "", n: h.n, lang: h.lang, chapter: h.chapter, text: h.text, hl: h.hl, cutStart: h.cutStart, cutEnd: h.cutEnd }));
  return { total: r.data?.total ?? 0, hits };
}
