// Hadith download pack (ADR 0019, docs/16_MOBILE_APP_PLAN.md stage M3).
//
// - One book at a time is downloaded from the website (PACK_PATH), file by
//   file. Each file is checked against the sha256 in the current manifest
//   before it is stored; a file that does not match stops the download.
// - Files are kept in a SQLite database on the phone, by pack version. A book
//   switches to a new version only when all its files are in; until then the
//   previous version stays in use (rollback), and an interrupted download
//   resumes from the files already checked.
// - Each file is checked again when it is opened, so damaged storage shows a
//   clear error with a re-download, never altered text.
// - A book that is not downloaded can be read online: the same files are
//   fetched one at a time, checked against the manifest the same way, and kept
//   in memory only.
// Only the website is contacted: when the user taps download, or opens a book
// that is not on the phone.
import { bookFiles, bookSearchFiles, packVersion, parsePackManifest, PACK_PATH, type BookInfo, type Hadith, type PackManifest } from "@tazkeer/core/hadith/pack";
import { CryptoDigestAlgorithm, digestStringAsync } from "expo-crypto";
import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";
import { useSyncExternalStore } from "react";
import { SITE } from "@/lib/site";

export type Installed = { version: string; manifest: Omit<PackManifest, "files">; at: string; search: boolean };
export type PackError = "offline" | "server" | "checksum" | "damaged" | "storage";
export class HadithPackError extends Error {
  constructor(readonly code: PackError) {
    super(code);
  }
}

const CONCURRENCY = 4;

let dbPromise: Promise<SQLiteDatabase> | null = null;
function db(): Promise<SQLiteDatabase> {
  dbPromise ??= (async () => {
    const d = await openDatabaseAsync("hadith-pack.db");
    await d.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS files (version TEXT NOT NULL, path TEXT NOT NULL, sha TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY (version, path));
      CREATE TABLE IF NOT EXISTS books (slug TEXT PRIMARY KEY, version TEXT NOT NULL, manifest TEXT NOT NULL, at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS lines (version TEXT NOT NULL, book TEXT NOT NULL, lang TEXT NOT NULL, n INTEGER NOT NULL, text TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS lines_book ON lines (book, version, lang);
    `);
    // Added after the first version of this table.
    const cols = await d.getAllAsync<{ name: string }>("PRAGMA table_info(books)");
    if (!cols.some((c) => c.name === "search")) await d.execAsync("ALTER TABLE books ADD COLUMN search INTEGER NOT NULL DEFAULT 0");
    return d;
  })();
  return dbPromise;
}

// ---- Installed books, as a React store --------------------------------------

let installed: Record<string, Installed> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

async function refreshInstalled() {
  const rows = await (await db()).getAllAsync<{ slug: string; version: string; manifest: string; at: string; search: number }>("SELECT slug, version, manifest, at, search FROM books");
  installed = Object.fromEntries(rows.map((r) => [r.slug, { version: r.version, manifest: JSON.parse(r.manifest) as Installed["manifest"], at: r.at, search: r.search === 1 }]));
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  if (installed === null) void refreshInstalled().catch(() => {});
  return () => listeners.delete(l);
};
/** Installed books by slug, or null while loading. */
export const useInstalled = () => useSyncExternalStore(subscribe, () => installed, () => installed);

// ---- Download ----------------------------------------------------------------

const sha256 = (text: string) => digestStringAsync(CryptoDigestAlgorithm.SHA256, text);

async function get(file: string): Promise<string> {
  let res: Response;
  try {
    res = await fetch(`${SITE}${PACK_PATH}/${file}`, { headers: { accept: "application/json, text/plain" } });
  } catch {
    throw new HadithPackError("offline");
  }
  if (!res.ok) throw new HadithPackError("server");
  return res.text();
}

/** The website's current pack manifest. */
export async function fetchManifest(): Promise<PackManifest> {
  let parsed: PackManifest | null = null;
  try {
    parsed = parsePackManifest(JSON.parse(await get("manifest.json")));
  } catch (e) {
    if (e instanceof HadithPackError) throw e;
  }
  if (!parsed) throw new HadithPackError("server");
  return parsed;
}

export type Progress = { done: number; total: number };

/** Search files are stored as one row per hadith (matching only), not as a file. */
async function storeSearch(d: SQLiteDatabase, version: string, file: string, sha: string, slug: string, body: string) {
  const lang = file.endsWith(".en.txt") ? "en" : "ar";
  const lines = body.replace(/\n$/, "").split("\n");
  await d.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync("DELETE FROM lines WHERE version = ? AND book = ? AND lang = ?", version, slug, lang);
    // 200 rows per statement (1,000 parameters).
    for (let i = 0; i < lines.length; i += 200) {
      const rows: (string | number)[] = [];
      for (let j = i; j < Math.min(i + 200, lines.length); j++) if (lines[j]) rows.push(version, slug, lang, j + 1, lines[j]);
      if (rows.length) await tx.runAsync(`INSERT INTO lines (version, book, lang, n, text) VALUES ${Array(rows.length / 5).fill("(?, ?, ?, ?, ?)").join(", ")}`, ...rows);
    }
    await tx.runAsync("INSERT OR REPLACE INTO files (version, path, sha, body) VALUES (?, ?, ?, '')", version, file, sha);
  });
}

/**
 * Downloads (or updates) one book, with its search files when `withSearch`.
 * `onProgress` gets file counts; `isCancelled` is checked between files.
 * Resolves true when the book is installed.
 */
export async function downloadBook(slug: string, withSearch: boolean, onProgress: (p: Progress) => void, isCancelled: () => boolean): Promise<boolean> {
  const manifest = await fetchManifest();
  const version = packVersion(manifest);
  const searchFiles = withSearch ? bookSearchFiles(manifest, slug) : [];
  const files = [...bookFiles(manifest, slug), ...searchFiles];
  if (files.length === searchFiles.length) throw new HadithPackError("server");
  const d = await db();
  const have = new Set(
    (await d.getAllAsync<{ path: string; sha: string }>("SELECT path, sha FROM files WHERE version = ?", version))
      .filter((r) => r.sha === manifest.files[r.path])
      .map((r) => r.path),
  );
  const todo = files.filter((f) => !have.has(f) && !f.startsWith("search/"));
  const searchTodo = searchFiles.filter((f) => !have.has(f));
  let done = files.length - todo.length - searchTodo.length;
  onProgress({ done, total: files.length });

  let next = 0;
  let failure: unknown = null;
  const worker = async () => {
    while (!failure && !isCancelled() && next < todo.length) {
      const file = todo[next++];
      try {
        const body = await get(file);
        if ((await sha256(body)) !== manifest.files[file]) throw new HadithPackError("checksum");
        await d.runAsync("INSERT OR REPLACE INTO files (version, path, sha, body) VALUES (?, ?, ?, ?)", version, file, manifest.files[file], body);
      } catch (e) {
        failure = e instanceof HadithPackError ? e : new HadithPackError("storage");
        return;
      }
      onProgress({ done: ++done, total: files.length });
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  if (failure) throw failure;
  // Search files after the chapters, one at a time (each is one transaction).
  for (const file of searchTodo) {
    if (isCancelled()) return false;
    const body = await get(file);
    if ((await sha256(body)) !== manifest.files[file]) throw new HadithPackError("checksum");
    try {
      await storeSearch(d, version, file, manifest.files[file], slug, body);
    } catch {
      throw new HadithPackError("storage");
    }
    onProgress({ done: ++done, total: files.length });
  }
  if (isCancelled()) return false;

  const { files: _files, ...meta } = manifest;
  await d.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync("INSERT OR REPLACE INTO books (slug, version, manifest, at, search) VALUES (?, ?, ?, ?, ?)", slug, version, JSON.stringify(meta), new Date().toISOString(), searchFiles.length ? 1 : 0);
    // The book's files from older versions are no longer used.
    await tx.runAsync("DELETE FROM files WHERE version != ? AND (path LIKE ? OR path LIKE ?)", version, `${slug}/%`, `search/${slug}.%`);
    await tx.runAsync("DELETE FROM lines WHERE book = ? AND version != ?", slug, version);
    if (!searchFiles.length) {
      await tx.runAsync("DELETE FROM lines WHERE book = ?", slug);
      await tx.runAsync("DELETE FROM files WHERE path LIKE ?", `search/${slug}.%`);
    }
    await tx.runAsync("DELETE FROM files WHERE path = 'index.json' AND version != ? AND version NOT IN (SELECT version FROM books)", version);
  });
  cache.clear();
  await refreshInstalled();
  return true;
}

/** Removes a book's files from the phone. */
export async function removeBook(slug: string): Promise<void> {
  const d = await db();
  await d.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync("DELETE FROM books WHERE slug = ?", slug);
    await tx.runAsync("DELETE FROM files WHERE path LIKE ? OR path LIKE ?", `${slug}/%`, `search/${slug}.%`);
    await tx.runAsync("DELETE FROM lines WHERE book = ?", slug);
    await tx.runAsync("DELETE FROM files WHERE path = 'index.json' AND version NOT IN (SELECT version FROM books)");
  });
  cache.clear();
  await refreshInstalled();
  await d.execAsync("VACUUM").catch(() => {});
}

// ---- Reading -----------------------------------------------------------------

const cache = new Map<string, unknown>();

/** Reads a stored file and checks it again before use. */
async function read<T>(version: string, file: string): Promise<T> {
  const key = `${version}/${file}`;
  if (cache.has(key)) return cache.get(key) as T;
  const row = await (await db()).getFirstAsync<{ sha: string; body: string }>("SELECT sha, body FROM files WHERE version = ? AND path = ?", version, file);
  if (!row || (await sha256(row.body)) !== row.sha) throw new HadithPackError("damaged");
  let value: T;
  try {
    value = JSON.parse(row.body) as T;
  } catch {
    throw new HadithPackError("damaged");
  }
  if (cache.size > 24) cache.delete(cache.keys().next().value!);
  cache.set(key, value);
  return value;
}

/** The installed index for a book's version (it can differ from the bundled one after an update). */
export async function installedBook(slug: string, version: string): Promise<BookInfo | null> {
  const index = await read<{ books: BookInfo[] }>(version, "index.json");
  return index.books.find((b) => b.slug === slug) ?? null;
}

export async function loadChapter(slug: string, version: string, chapter: number, online = false): Promise<Hadith[]> {
  const file = `${slug}/${chapter}.json`;
  return (await (online ? readOnline<{ hadiths: Hadith[] }>(file) : read<{ hadiths: Hadith[] }>(version, file))).hadiths;
}

// ---- Reading online (book not downloaded) ------------------------------------

const MANIFEST_MAX_AGE = 10 * 60_000;
let online: { manifest: PackManifest; at: number } | null = null;
const onlineCache = new Map<string, unknown>();

/** The website's manifest, kept in memory for a few minutes. */
export async function onlineManifest(): Promise<PackManifest> {
  if (online && Date.now() - online.at < MANIFEST_MAX_AGE) return online.manifest;
  const manifest = await fetchManifest();
  if (online && packVersion(online.manifest) !== packVersion(manifest)) onlineCache.clear();
  online = { manifest, at: Date.now() };
  return manifest;
}

/** One pack file from the website, checked against the manifest before use; never stored on the phone. */
async function readOnline<T>(file: string): Promise<T> {
  const manifest = await onlineManifest();
  const key = `${packVersion(manifest)}/${file}`;
  if (onlineCache.has(key)) return onlineCache.get(key) as T;
  const sha = manifest.files[file];
  if (!sha) throw new HadithPackError("server");
  const body = await get(file);
  if ((await sha256(body)) !== sha) throw new HadithPackError("checksum");
  let value: T;
  try {
    value = JSON.parse(body) as T;
  } catch {
    throw new HadithPackError("server");
  }
  if (onlineCache.size > 16) onlineCache.delete(onlineCache.keys().next().value!);
  onlineCache.set(key, value);
  return value;
}

/** A book's index read online, with the manifest's source details. */
export async function onlineBook(slug: string): Promise<{ book: BookInfo; version: string; manifest: Omit<PackManifest, "files"> } | null> {
  const manifest = await onlineManifest();
  const index = await readOnline<{ books: BookInfo[] }>("index.json");
  const book = index.books.find((b) => b.slug === slug);
  const { files: _files, ...meta } = manifest;
  return book ? { book, version: packVersion(manifest), manifest: meta } : null;
}

// ---- Search ------------------------------------------------------------------

/**
 * Hadith numbers whose search line contains every folded word, per language.
 * The lines are used only to match; results are shown from the chapter files,
 * which are checked on opening.
 */
export async function matchLines(slug: string, version: string, lang: "ar" | "en", words: string[]): Promise<number[]> {
  const where = words.map(() => "instr(text, ?) > 0").join(" AND ");
  const rows = await (await db()).getAllAsync<{ n: number }>(`SELECT n FROM lines WHERE book = ? AND version = ? AND lang = ? AND ${where} ORDER BY n`, slug, version, lang, ...words);
  return rows.map((r) => r.n);
}
