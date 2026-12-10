// The hadith download pack shared by the website (which serves the files) and
// the mobile app (which downloads, checks and stores them). The files are the
// website's own export, unchanged (ADR 0009, ADR 0019); every file is checked
// against its sha256 in manifest.json before it is used.
import { BOOK_SLUGS } from "./ids";

export type ChapterInfo = { i: number; ar: string; en: string; count: number; first: number; last: number };
export type BookInfo = { slug: string; ar: string; en: string; authorAr: string; authorEn: string; count: number; chapters: ChapterInfo[] };
/** `n` is the number in this edition (sequential per book), not the standard reference number. */
export type Hadith = { n: number; ar: string; nr?: string; en?: string };

export type PackManifest = {
  exportedAt: string;
  hadith: {
    edition: { edition_id: string; source_version: string; source_url: string; scholarly_status: string };
    originalSource: { name: string; url: string };
    bookCount: number;
    hadithCount: number;
  };
  files: Record<string, string>;
};

/** Where the website serves the pack: `${PACK_PATH}/manifest.json`, `${PACK_PATH}/<file>`. */
export const PACK_PATH = "/api/packs/hadith";

const SHA256 = /^[0-9a-f]{64}$/;
const CHAPTER_FILE = /^([a-z]+)\/([1-9]\d*)\.json$/;

/** Checks the shape of a downloaded manifest; returns null if it is not usable. */
export function parsePackManifest(raw: unknown): PackManifest | null {
  if (!raw || typeof raw !== "object") return null;
  const m = raw as Partial<PackManifest>;
  if (typeof m.exportedAt !== "string" || !m.hadith?.edition?.edition_id || !m.files || typeof m.files !== "object") return null;
  for (const [file, sha] of Object.entries(m.files)) if (typeof sha !== "string" || !SHA256.test(sha) || file.includes("..")) return null;
  if (!m.files["index.json"]) return null;
  return m as PackManifest;
}

/** A pack version id: the same edition can be exported again, so both are kept. */
export const packVersion = (m: PackManifest) => `${m.hadith.edition.edition_id}@${m.exportedAt}`;

/** The files one book needs: the shared index, then its chapter files in order (search files: bookSearchFiles). */
export function bookFiles(m: PackManifest, slug: string): string[] {
  const chapters = Object.keys(m.files)
    .map((f) => CHAPTER_FILE.exec(f))
    .filter((x): x is RegExpExecArray => !!x && x[1] === slug)
    .map((x) => Number(x[2]))
    .sort((a, b) => a - b);
  return chapters.length ? ["index.json", ...chapters.map((c) => `${slug}/${c}.json`)] : [];
}

/**
 * A book's search index files (folded text, line i = hadith i + 1), used only
 * to find matches; results always show the original text from the chapter files.
 */
export const bookSearchFiles = (m: PackManifest, slug: string): string[] =>
  [`search/${slug}.ar.txt`, `search/${slug}.en.txt`].filter((f) => Object.prototype.hasOwnProperty.call(m.files, f));

/** True for a path the website may serve from the pack: manifest.json or a file listed in it. */
export function isPackFile(m: Pick<PackManifest, "files">, file: string): boolean {
  return file === "manifest.json" || Object.prototype.hasOwnProperty.call(m.files, file);
}

export const isBookSlug = (s: string): s is (typeof BOOK_SLUGS)[number] => (BOOK_SLUGS as readonly string[]).includes(s);

/** The chapter that holds hadith number `n` of a book, if it exists. */
export const chapterOf = (book: BookInfo, n: number) => book.chapters.find((c) => n >= c.first && n <= c.last) ?? null;
