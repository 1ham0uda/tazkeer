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
// Only the website is contacted, and only when the user taps download.
import { bookFiles, packVersion, parsePackManifest, PACK_PATH, type BookInfo, type Hadith, type PackManifest } from "@tazkeer/core/hadith/pack";
import { CryptoDigestAlgorithm, digestStringAsync } from "expo-crypto";
import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";
import { useSyncExternalStore } from "react";
import { SITE } from "@/lib/site";

export type Installed = { version: string; manifest: Omit<PackManifest, "files">; at: string };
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
    `);
    return d;
  })();
  return dbPromise;
}

// ---- Installed books, as a React store --------------------------------------

let installed: Record<string, Installed> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

async function refreshInstalled() {
  const rows = await (await db()).getAllAsync<{ slug: string; version: string; manifest: string; at: string }>("SELECT slug, version, manifest, at FROM books");
  installed = Object.fromEntries(rows.map((r) => [r.slug, { version: r.version, manifest: JSON.parse(r.manifest) as Installed["manifest"], at: r.at }]));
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

/**
 * Downloads (or updates) one book. `onProgress` gets file counts; `isCancelled`
 * is checked between files. Resolves true when the book is installed.
 */
export async function downloadBook(slug: string, onProgress: (p: Progress) => void, isCancelled: () => boolean): Promise<boolean> {
  const manifest = await fetchManifest();
  const version = packVersion(manifest);
  const files = bookFiles(manifest, slug);
  if (!files.length) throw new HadithPackError("server");
  const d = await db();
  const have = new Set(
    (await d.getAllAsync<{ path: string; sha: string }>("SELECT path, sha FROM files WHERE version = ?", version))
      .filter((r) => r.sha === manifest.files[r.path])
      .map((r) => r.path),
  );
  const todo = files.filter((f) => !have.has(f));
  let done = files.length - todo.length;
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
  if (isCancelled()) return false;

  const { files: _files, ...meta } = manifest;
  await d.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync("INSERT OR REPLACE INTO books (slug, version, manifest, at) VALUES (?, ?, ?, ?)", slug, version, JSON.stringify(meta), new Date().toISOString());
    // The book's files from older versions are no longer used.
    await tx.runAsync("DELETE FROM files WHERE version != ? AND path LIKE ?", version, `${slug}/%`);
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
    await tx.runAsync("DELETE FROM files WHERE path LIKE ?", `${slug}/%`);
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

export async function loadChapter(slug: string, version: string, chapter: number): Promise<Hadith[]> {
  return (await read<{ hadiths: Hadith[] }>(version, `${slug}/${chapter}.json`)).hadiths;
}
