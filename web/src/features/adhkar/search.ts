/**
 * Folding for matching a typed query against titles. Used only to compare;
 * the displayed text is never changed (AGENTS.md §3).
 */
const MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

export function foldForSearch(text: string): string {
  return text
    .normalize("NFKC")
    .replace(MARKS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function matches(haystack: string, query: string): boolean {
  const q = foldForSearch(query);
  return q === "" || foldForSearch(haystack).includes(q);
}
