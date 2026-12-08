import { readFileSync } from "node:fs";
import path from "node:path";

/** Kutub al-Sittah as exported by scripts/export_web_sections.py (ADR 0009). */
export type ChapterInfo = { i: number; ar: string; en: string; count: number; first: number; last: number };
export type BookInfo = { slug: string; ar: string; en: string; authorAr: string; authorEn: string; count: number; chapters: ChapterInfo[] };
/** `n` is the number in this edition (sequential per book), not the standard reference number. */
export type Hadith = { n: number; ar: string; nr?: string; en?: string };
type Edition = { edition_id: string; source_version: string; source_url: string; scholarly_status: string };
export type HadithManifest = { exportedAt: string; hadith: { edition: Edition; originalSource: { name: string; url: string }; bookCount: number; hadithCount: number } };

/** Hadiths per page inside a chapter. */
export const PART_SIZE = 40;

const dir = path.join(process.cwd(), "content", "hadith");

export function hadithAvailable(): boolean {
  try {
    readFileSync(path.join(dir, "manifest.json"));
    return true;
  } catch {
    return false;
  }
}

let index: BookInfo[] | null = null;
export function loadBooks(): BookInfo[] {
  index ??= (JSON.parse(readFileSync(path.join(dir, "index.json"), "utf8")) as { books: BookInfo[] }).books;
  return index;
}

export const loadBook = (slug: string) => loadBooks().find((b) => b.slug === slug);
export const loadHadithManifest = () => JSON.parse(readFileSync(path.join(dir, "manifest.json"), "utf8")) as HadithManifest;

// Recently used chapters, kept in memory (pages render on request).
const chapterCache = new Map<string, Hadith[]>();
const CACHE_LIMIT = 48;

export function loadChapter(slug: string, chapter: number): Hadith[] {
  const book = loadBook(slug);
  if (!book || !book.chapters.some((c) => c.i === chapter)) return [];
  const key = `${slug}/${chapter}`;
  let hadiths = chapterCache.get(key);
  if (hadiths) chapterCache.delete(key);
  else hadiths = (JSON.parse(readFileSync(path.join(dir, slug, `${chapter}.json`), "utf8")) as { hadiths: Hadith[] }).hadiths;
  chapterCache.set(key, hadiths);
  if (chapterCache.size > CACHE_LIMIT) chapterCache.delete(chapterCache.keys().next().value!);
  return hadiths;
}

export const partCount = (count: number) => Math.max(1, Math.ceil(count / PART_SIZE));

/** The chapter and page that hold hadith number `n` of a book, if it exists. */
export function locate(book: BookInfo, n: number): { chapter: number; part: number } | null {
  const c = book.chapters.find((x) => n >= x.first && n <= x.last);
  return c ? { chapter: c.i, part: Math.floor((n - c.first) / PART_SIZE) + 1 } : null;
}

/** Parses a strictly positive integer route segment ("1", not "01" or "1.0"). */
export function parsePositive(value: string): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && String(n) === value ? n : null;
}
