import "server-only";
import { adhkarAvailable, loadCategories, MORNING_EVENING } from "@/features/adhkar/content";
import { hadithAvailable } from "@/features/hadith/content";
import { searchHadith, type SearchHit } from "@/features/hadith/search";
import { loadNames, namesAvailable } from "@/features/names/content";
import { quranSearchAvailable, searchQuran, type QuranHit } from "@/features/quran/search";
import { excerpt, foldForSearch, locateInOriginal } from "@/lib/search-fold";

/**
 * One query across the site's sections (Quran, hadith, adhkar, Names of
 * Allah). Each section returns its first few matches and its total; the
 * section's own search page has the rest. Matching uses folded copies only;
 * every excerpt is cut verbatim from the original text (AGENTS.md §3).
 */

export const SITE_LIMIT = { quran: 4, hadith: 4, adhkar: 5, names: 6 };

type Snip = ReturnType<typeof excerpt>;
export type AdhkarHit = { chapter: number; href: string; title: string; dhikr: number | null; snip: Snip | null; lang: "ar" | "en" };
export type NameHit = { id: number; ar: string; meaning: Snip | null };
export type Section<T> = { total: number; hits: T[] } | null;
export type SiteResult = { quran: Section<QuranHit>; hadith: Section<SearchHit>; adhkar: Section<AdhkarHit>; names: Section<NameHit> };

const wordsOf = (q: string) => foldForSearch(q).split(" ").filter(Boolean);
const allIn = (folded: string, words: string[]) => words.every((w) => folded.includes(w));
const longest = (words: string[]) => [...words].sort((a, b) => b.length - a.length)[0];

type AdhkarRow = { chapter: number; title: { ar: string; en: string }; fTitle: { ar: string; en: string }; items: { id: number; ar: string; en?: string; fAr: string; fEn: string }[] };
let adhkarIndex: AdhkarRow[] | null = null;
function adhkarRows(): AdhkarRow[] {
  adhkarIndex ??= loadCategories().map((c) => ({
    chapter: c.id,
    title: { ar: c.ar, en: c.en },
    fTitle: { ar: foldForSearch(c.ar), en: foldForSearch(c.en) },
    items: c.items.map((d) => ({ id: d.id, ar: d.ar, en: d.en, fAr: foldForSearch(d.ar), fEn: foldForSearch(d.en ?? "") })),
  }));
  return adhkarIndex;
}

const chapterHref = (chapter: number) => (chapter === MORNING_EVENING ? "morning" : String(chapter));

export function searchAdhkar(query: string, english: boolean): Section<AdhkarHit> {
  const words = wordsOf(query);
  if (words.join("").length < 2) return { total: 0, hits: [] };
  const key = longest(words);
  const hits: AdhkarHit[] = [];
  // Chapter titles first, then the adhkar themselves.
  for (const r of adhkarRows()) {
    if (allIn(r.fTitle.ar, words) || (english && allIn(r.fTitle.en, words)))
      hits.push({ chapter: r.chapter, href: chapterHref(r.chapter), title: english ? r.title.en : r.title.ar, dhikr: null, snip: null, lang: english ? "en" : "ar" });
  }
  for (const r of adhkarRows()) {
    for (const d of r.items) {
      const inAr = allIn(d.fAr, words);
      const inEn = !inAr && english && !!d.en && allIn(d.fEn, words);
      if (!inAr && !inEn) continue;
      const text = inAr ? d.ar : d.en!;
      hits.push({
        chapter: r.chapter,
        href: `${chapterHref(r.chapter)}#d${d.id}`,
        title: english ? r.title.en : r.title.ar,
        dhikr: d.id,
        snip: excerpt(text, locateInOriginal(text, key), 50, 130),
        lang: inAr ? "ar" : "en",
      });
    }
  }
  return { total: hits.length, hits: hits.slice(0, SITE_LIMIT.adhkar) };
}

export function searchNames(query: string): Section<NameHit> {
  const words = wordsOf(query);
  if (words.join("").length < 2) return { total: 0, hits: [] };
  const key = longest(words);
  const hits: NameHit[] = [];
  for (const n of loadNames()) {
    if (allIn(foldForSearch(n.ar), words)) hits.push({ id: n.id, ar: n.ar, meaning: null });
    else if (allIn(foldForSearch(n.meaning), words)) hits.push({ id: n.id, ar: n.ar, meaning: excerpt(n.meaning, locateInOriginal(n.meaning, key), 40, 100) });
  }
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
