import "server-only";
import { adhkarAvailable, loadCategories, MORNING_EVENING } from "@/features/adhkar/content";
import { hadithAvailable } from "@/features/hadith/content";
import { searchHadith, type SearchHit } from "@/features/hadith/search";
import { loadNames, namesAvailable } from "@/features/names/content";
import { quranSearchAvailable, searchQuran, type QuranHit } from "@/features/quran/search";
import { foldForSearch } from "@/lib/search-fold";
import { matchAdhkar, matchNames, type AdhkarMatch, type NameMatch } from "@tazkeer/core/search/sections";

/**
 * One query across the site's sections (Quran, hadith, adhkar, Names of
 * Allah). Each section returns its first few matches and its total; the
 * section's own search page has the rest. Matching uses folded copies only;
 * every excerpt is cut verbatim from the original text (AGENTS.md §3).
 */

export const SITE_LIMIT = { quran: 4, hadith: 4, adhkar: 5, names: 6 };

export type AdhkarHit = AdhkarMatch & { href: string };
export type NameHit = NameMatch;
export type Section<T> = { total: number; hits: T[] } | null;
export type SiteResult = { quran: Section<QuranHit>; hadith: Section<SearchHit>; adhkar: Section<AdhkarHit>; names: Section<NameHit> };

const wordsOf = (q: string) => foldForSearch(q).split(" ").filter(Boolean);
const chapterHref = (chapter: number) => (chapter === MORNING_EVENING ? "morning" : String(chapter));

export function searchAdhkar(query: string, english: boolean): Section<AdhkarHit> {
  const words = wordsOf(query);
  if (words.join("").length < 2) return { total: 0, hits: [] };
  const hits = matchAdhkar(loadCategories(), words, english).map((h) => ({ ...h, href: h.dhikr === null ? chapterHref(h.chapter) : `${chapterHref(h.chapter)}#d${h.dhikr}` }));
  return { total: hits.length, hits: hits.slice(0, SITE_LIMIT.adhkar) };
}

export function searchNames(query: string): Section<NameHit> {
  const words = wordsOf(query);
  if (words.join("").length < 2) return { total: 0, hits: [] };
  const hits = matchNames(loadNames(), words);
  return { total: hits.length, hits: hits.slice(0, SITE_LIMIT.names) };
}

export function searchSite(query: string, english: boolean): SiteResult {
  const q = quranSearchAvailable() ? searchQuran(query, { english, page: 0 }) : null;
  const h = hadithAvailable() ? searchHadith(query, { english, page: 0 }) : null;
  return {
    quran: q && { total: q.total, hits: q.hits.slice(0, SITE_LIMIT.quran) },
    hadith: h && { total: h.total, hits: h.hits.slice(0, SITE_LIMIT.hadith) },
    adhkar: adhkarAvailable() ? searchAdhkar(query, english) : null,
    names: namesAvailable() ? searchNames(query) : null,
  };
}
