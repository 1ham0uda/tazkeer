import { excerpt, foldForSearch, locateInOriginal } from "./fold";

/**
 * Adhkar and Names of Allah matching for the site-wide search, shared by the
 * website (server) and the app (on the phone). Matching uses folded copies
 * only; every excerpt is cut verbatim from the original (AGENTS.md section 3).
 */
export type Snip = ReturnType<typeof excerpt>;
export type AdhkarCategoryLike = { id: number; ar: string; en: string; items: { id: number; ar: string; en?: string }[] };
export type NameLike = { id: number; ar: string; meaning: string };
export type AdhkarMatch = { chapter: number; title: string; dhikr: number | null; snip: Snip | null; lang: "ar" | "en" };
export type NameMatch = { id: number; ar: string; meaning: Snip | null };

const allIn = (folded: string, words: string[]) => words.every((w) => folded.includes(w));
const longest = (words: string[]) => [...words].sort((a, b) => b.length - a.length)[0];

type Row = { chapter: number; title: { ar: string; en: string }; fTitle: { ar: string; en: string }; items: { id: number; ar: string; en?: string; fAr: string; fEn: string }[] };
const rowsCache = new WeakMap<object, Row[]>();
function rows(categories: AdhkarCategoryLike[]): Row[] {
  let r = rowsCache.get(categories);
  if (!r) {
    r = categories.map((c) => ({
      chapter: c.id,
      title: { ar: c.ar, en: c.en },
      fTitle: { ar: foldForSearch(c.ar), en: foldForSearch(c.en) },
      items: c.items.map((d) => ({ id: d.id, ar: d.ar, en: d.en, fAr: foldForSearch(d.ar), fEn: foldForSearch(d.en ?? "") })),
    }));
    rowsCache.set(categories, r);
  }
  return r;
}

/** Chapter titles first, then the adhkar themselves. `words` are folded query words. */
export function matchAdhkar(categories: AdhkarCategoryLike[], words: string[], english: boolean): AdhkarMatch[] {
  const key = longest(words);
  const hits: AdhkarMatch[] = [];
  for (const r of rows(categories)) {
    if (allIn(r.fTitle.ar, words) || (english && allIn(r.fTitle.en, words)))
      hits.push({ chapter: r.chapter, title: english ? r.title.en : r.title.ar, dhikr: null, snip: null, lang: english ? "en" : "ar" });
  }
  for (const r of rows(categories)) {
    for (const d of r.items) {
      const inAr = allIn(d.fAr, words);
      const inEn = !inAr && english && !!d.en && allIn(d.fEn, words);
      if (!inAr && !inEn) continue;
      const text = inAr ? d.ar : d.en!;
      hits.push({ chapter: r.chapter, title: english ? r.title.en : r.title.ar, dhikr: d.id, snip: excerpt(text, locateInOriginal(text, key), 50, 130), lang: inAr ? "ar" : "en" });
    }
  }
  return hits;
}

/** Names whose Arabic name, or else whose meaning, contains every word. */
export function matchNames(names: NameLike[], words: string[]): NameMatch[] {
  const key = longest(words);
  const hits: NameMatch[] = [];
  for (const n of names) {
    if (allIn(foldForSearch(n.ar), words)) hits.push({ id: n.id, ar: n.ar, meaning: null });
    else if (allIn(foldForSearch(n.meaning), words)) hits.push({ id: n.id, ar: n.ar, meaning: excerpt(n.meaning, locateInOriginal(n.meaning, key), 40, 100) });
  }
  return hits;
}
