import "server-only";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { AYAH_COUNTS, globalOf, opensWithBasmala, BASMALA_FILE, surahSeconds, type Ranges } from "@/features/audio/model";

/**
 * Recitation audio on this server (ADR 0012). The files and index.json are
 * written by scripts/fetch_recitations.py into TAZKEER_AUDIO_DIR (mounted
 * read-only in production). The index is re-read when it changes, so a new
 * reciter appears without rebuilding the site.
 */

export type ReciterEntry = {
  id: string;
  nameAr: string;
  nameEn: string;
  style: "murattal" | "mujawwad" | "muallim" | string;
  riwaya: string;
  riwayaReviewed: boolean;
  bitrate: number;
  edition: string;
  files: number;
  bytes: number;
  missing: Ranges;
  partial: boolean;
  fetchedAt: string;
};

export type AudioIndex = {
  version: 1;
  generatedAt: string;
  source: { name: string; terms: string; docs: string };
  reciters: ReciterEntry[];
};

export const audioDir = () => process.env.TAZKEER_AUDIO_DIR || path.join(process.cwd(), "audio");

const ID = /^[a-z0-9-]{1,40}$/;

let cached: { mtime: number; index: AudioIndex } | null = null;
const durations = new Map<string, { mtime: number; ayahs: number[]; surahs: number[] }>();

export function loadAudioIndex(): AudioIndex | null {
  const file = path.join(audioDir(), "index.json");
  try {
    const mtime = statSync(file).mtimeMs;
    if (cached?.mtime === mtime) return cached.index;
    const index = JSON.parse(readFileSync(file, "utf8")) as AudioIndex;
    if (index.version !== 1 || !Array.isArray(index.reciters)) return null;
    index.reciters = index.reciters.filter((r) => ID.test(r.id));
    cached = { mtime, index };
    return index;
  } catch {
    return null;
  }
}

export const listReciters = () => loadAudioIndex()?.reciters ?? [];

export const findReciter = (id: string) => (ID.test(id) ? listReciters().find((r) => r.id === id) ?? null : null);

function loadDurations(id: string): { ayahs: number[]; surahs: number[] } | null {
  if (!findReciter(id)) return null;
  const file = path.join(audioDir(), id, "durations.json");
  try {
    const mtime = statSync(file).mtimeMs;
    const hit = durations.get(id);
    if (hit?.mtime === mtime) return hit;
    const raw = JSON.parse(readFileSync(file, "utf8")) as unknown;
    if (!Array.isArray(raw) || raw.length !== 6236) return null;
    const ayahs = raw.map((v) => (Number.isFinite(v) && v > 0 ? Math.round(v) : 0));
    const entry = { mtime, ayahs, surahs: surahSeconds(ayahs) };
    durations.set(id, entry);
    return entry;
  } catch {
    return null;
  }
}

/** Seconds per surah for a reciter, from the durations the fetch script measured. */
export const reciterSurahSeconds = (id: string): number[] | null => loadDurations(id)?.surahs ?? null;

/**
 * Real length in ms of each ayah file (index = ayah number - 1, 0 = missing), measured
 * from the MP3 frames by the fetch script. Some source files carry a VBR header that
 * claims a much longer length; the player uses these numbers to move on in time.
 */
export const reciterAyahMs = (id: string): number[] | null => loadDurations(id)?.ayahs ?? null;

const manifests = new Map<string, { mtime: number; files: Record<string, [number, string, number]> }>();
const SHA = /^[0-9a-f]{64}$/;

function loadManifestFiles(id: string): Record<string, [number, string, number]> | null {
  if (!findReciter(id)) return null;
  const file = path.join(audioDir(), id, "manifest.json");
  try {
    const mtime = statSync(file).mtimeMs;
    const hit = manifests.get(id);
    if (hit?.mtime === mtime) return hit.files;
    const raw = JSON.parse(readFileSync(file, "utf8")) as { files?: Record<string, unknown> };
    const files: Record<string, [number, string, number]> = {};
    for (const [k, v] of Object.entries(raw.files ?? {})) {
      if (Array.isArray(v) && Number.isInteger(v[0]) && typeof v[1] === "string" && SHA.test(v[1])) files[k] = [v[0], v[1], Number(v[2]) || 0];
    }
    manifests.set(id, { mtime, files });
    return files;
  } catch {
    return null;
  }
}

export type SurahFile = { file: number; size: number; sha256: string };

/**
 * The files one surah needs with one reciter (the basmala file first where the
 * surah opens with it), with the size and sha256 the fetch script recorded, so
 * the app can download them for offline listening and check each one (ADR 0019).
 * Missing files are left out.
 */
export function reciterSurahFiles(id: string, surah: number): SurahFile[] | null {
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) return null;
  const files = loadManifestFiles(id);
  if (!files) return null;
  const numbers: number[] = [];
  if (opensWithBasmala(surah)) numbers.push(BASMALA_FILE);
  for (let a = 1; a <= AYAH_COUNTS[surah - 1]; a++) numbers.push(globalOf(surah, a));
  const out: SurahFile[] = [];
  for (const n of numbers) {
    const f = files[String(n)];
    if (f) out.push({ file: n, size: f[0], sha256: f[1] });
  }
  return out;
}

/** Path of one ayah file, or null if the reciter or number is not known. */
export function ayahFile(id: string, n: number): string | null {
  if (!findReciter(id) || !Number.isInteger(n) || n < 1 || n > 6236) return null;
  return path.join(audioDir(), id, `${n}.mp3`);
}

/** Parses a single "bytes=" range against a file size. null = ignore the header, "bad" = 416. */
export function parseRange(header: string | null, size: number): { start: number; end: number } | null | "bad" {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let start: number, end: number;
  if (m[1] === "") {
    const suffix = Number(m[2]);
    if (suffix === 0) return "bad";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start >= size || start > end) return "bad";
  return { start, end };
}
