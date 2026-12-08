import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { excerpt, foldForSearch, locateInOriginal } from "@/lib/search-fold";
import { PART_SIZE, loadBooks, loadChapter } from "./content";

/**
 * Search over the folded index that scripts/export_web_sections.py writes
 * (content/hadith/search/<book>.<ar|en>.txt, line i = hadith number i + 1).
 * The index is only for matching (AGENTS.md §3: the shown text is never
 * changed); results quote a verbatim excerpt of the original. The files are
 * held as byte buffers, outside the JS heap. Queries are not logged or stored.
 */
type Index = { buf: Buffer; starts: Int32Array };
const indexes = new Map<string, Index>();

function index(slug: string, lang: "ar" | "en"): Index {
  const key = `${slug}.${lang}`;
  let idx = indexes.get(key);
  if (!idx) {
    const buf = readFileSync(path.join(process.cwd(), "content", "hadith", "search", `${key}.txt`));
    const starts: number[] = [0];
    for (let i = buf.indexOf(10); i !== -1 && i + 1 < buf.length; i = buf.indexOf(10, i + 1)) starts.push(i + 1);
    idx = { buf, starts: Int32Array.from(starts) };
    indexes.set(key, idx);
  }
  return idx;
}

/** Line (0-based) that contains byte offset `pos`. */
function lineOf(starts: Int32Array, pos: number): number {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= pos) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** Lines that contain every word, in order. */
function matchingLines({ buf, starts }: Index, words: Buffer[]): number[] {
  const [first, ...rest] = [...words].sort((a, b) => b.length - a.length);
  const lines: number[] = [];
  let pos = buf.indexOf(first);
  while (pos !== -1) {
    const line = lineOf(starts, pos);
    const end = line + 1 < starts.length ? starts[line + 1] - 1 : buf.length;
    const row = buf.subarray(starts[line], end);
    if (rest.every((w) => row.includes(w))) lines.push(line);
    pos = buf.indexOf(first, end);
  }
  return lines;
}

export const MIN_QUERY = 2;
export const PAGE = 20;

export type SearchHit = { book: string; n: number; chapter: number; part: number; lang: "ar" | "en"; text: string; hl: [number, number] | null; cutStart: boolean; cutEnd: boolean };
export type SearchResult = { total: number; hits: SearchHit[] };

/** All words must appear. Arabic text is always searched; English too when `english` is set. */
export function searchHadith(query: string, opts: { book?: string; english: boolean; page: number }): SearchResult {
  const words = foldForSearch(query).split(" ").filter(Boolean);
  if (words.join("").length < MIN_QUERY) return { total: 0, hits: [] };
  const needles = words.map((w) => Buffer.from(w, "utf8"));
  const books = loadBooks().filter((b) => !opts.book || b.slug === opts.book);
  const matches: { slug: string; n: number; lang: "ar" | "en" }[] = [];
  for (const b of books) {
    const ar = new Set(matchingLines(index(b.slug, "ar"), needles));
    const en = opts.english ? matchingLines(index(b.slug, "en"), needles).filter((l) => !ar.has(l)) : [];
    const all = [...[...ar].map((l) => ({ l, lang: "ar" as const })), ...en.map((l) => ({ l, lang: "en" as const }))].sort((x, y) => x.l - y.l);
    for (const m of all) matches.push({ slug: b.slug, n: m.l + 1, lang: m.lang });
  }
  const longest = [...words].sort((a, b) => b.length - a.length)[0];
  const hits = matches.slice(opts.page * PAGE, (opts.page + 1) * PAGE).map(({ slug, n, lang }) => {
    const book = loadBooks().find((b) => b.slug === slug)!;
    const chapter = book.chapters.find((c) => n >= c.first && n <= c.last)!;
    const h = loadChapter(slug, chapter.i).find((x) => x.n === n)!;
    const original = lang === "ar" ? h.ar : `${h.nr ? `${h.nr} ` : ""}${h.en ?? ""}`;
    return { book: slug, n, chapter: chapter.i, part: Math.floor((n - chapter.first) / PART_SIZE) + 1, lang, ...excerpt(original, locateInOriginal(original, longest)) };
  });
  return { total: matches.length, hits };
}
