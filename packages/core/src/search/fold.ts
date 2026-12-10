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

const VARIANTS: Record<string, string> = { "ا": "اأإآٱ", "ي": "يىئ", "ه": "هة", "و": "وؤ" };
const MARK_CLASS = "[\\u0610-\\u061A\\u064B-\\u065F\\u0670\\u06D6-\\u06ED\\u0640]*";

/**
 * Finds a folded word in the original, unchanged text, allowing diacritics
 * and letter variants between letters. Returns [start, end) or null.
 */
export function locateInOriginal(text: string, foldedWord: string): [number, number] | null {
  if (!foldedWord) return null;
  const source = [...foldedWord]
    .map((ch) => {
      const v = VARIANTS[ch];
      const cls = v ? `[${v}]` : ch.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
      return cls + MARK_CLASS;
    })
    .join("");
  const m = new RegExp(source, "iu").exec(text);
  return m ? [m.index, m.index + m[0].length] : null;
}

/** A verbatim excerpt of `text` around [start, end), cut at spaces, with the match offsets inside it. */
export function excerpt(text: string, at: [number, number] | null, before = 70, after = 170): { text: string; hl: [number, number] | null; cutStart: boolean; cutEnd: boolean } {
  const [s, e] = at ?? [0, 0];
  let from = Math.max(0, s - before);
  let to = Math.min(text.length, e + after);
  if (from > 0) {
    const sp = text.indexOf(" ", from);
    if (sp !== -1 && sp < s) from = sp + 1;
  }
  if (to < text.length) {
    const sp = text.lastIndexOf(" ", to);
    if (sp > e) to = sp;
  }
  return { text: text.slice(from, to), hl: at ? [s - from, e - from] : null, cutStart: from > 0, cutEnd: to < text.length };
}
