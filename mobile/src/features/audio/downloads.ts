// Recitations downloaded for listening with no connection (ADR 0012, ADR 0019).
// Files come from the Tazkeer server unchanged, one per ayah, and each is
// checked against the size and sha256 the server recorded before it is kept.
// A surah counts as downloaded only when all its files are in; a stopped
// download keeps the files already checked and goes on from there.
import { Directory, File, Paths } from "expo-file-system";
import { SITE } from "@/lib/site";
import { createMemoryStore, createStore } from "@/lib/store";

type SurahEntry = { files: number[]; bytes: number; at: string };
type Index = Record<string, Record<string, SurahEntry>>;
type RemoteFile = { file: number; size: number; sha256: string };

export type DownloadError = "offline" | "server" | "checksum" | "storage";
export type DownloadState = {
  /** "reciter:surah" being downloaded now. */
  active: string | null;
  done: number;
  total: number;
  /** Waiting, in order. */
  queue: string[];
  error: { key: string; code: DownloadError } | null;
};

const ID = /^[a-z0-9-]{1,40}$/;
const SHA = /^[0-9a-f]{64}$/;

export const downloadsIndex = createStore<Index>("tazkeer-audio-downloads-v1", (v) => {
  const out: Index = {};
  if (!v || typeof v !== "object") return out;
  for (const [r, surahs] of Object.entries(v as Record<string, unknown>)) {
    if (!ID.test(r) || !surahs || typeof surahs !== "object") continue;
    for (const [s, e] of Object.entries(surahs as Record<string, SurahEntry>)) {
      if (!/^\d{1,3}$/.test(s) || !Array.isArray(e?.files)) continue;
      (out[r] ??= {})[s] = { files: e.files.filter(Number.isInteger), bytes: Number(e.bytes) || 0, at: String(e.at ?? "") };
    }
  }
  return out;
});

const state = createMemoryStore<DownloadState>({ active: null, done: 0, total: 0, queue: [], error: null });
export const useDownloadState = state.use;
export const useDownloads = downloadsIndex.use;

const keyOf = (reciter: string, surah: number) => `${reciter}:${surah}`;
const parseKey = (k: string) => {
  const i = k.lastIndexOf(":");
  return { reciter: k.slice(0, i), surah: Number(k.slice(i + 1)) };
};

const root = () => new Directory(Paths.document, "audio");
const reciterDir = (id: string) => new Directory(Paths.document, "audio", id);
const fileOf = (id: string, n: number) => new File(Paths.document, "audio", id, `${n}.mp3`);

export const isDownloaded = (idx: Index, reciter: string, surah: number) => !!idx[reciter]?.[String(surah)];

// Files on the phone per reciter, for playback.
let fileSets: { from: Index; sets: Map<string, Set<number>> } | null = null;
function filesOnPhone(reciter: string): Set<number> {
  const idx = downloadsIndex.get();
  if (fileSets?.from !== idx) {
    const sets = new Map<string, Set<number>>();
    for (const [r, surahs] of Object.entries(idx)) sets.set(r, new Set(Object.values(surahs).flatMap((e) => e.files)));
    fileSets = { from: idx, sets };
  }
  return fileSets.sets.get(reciter) ?? new Set();
}

/** Where to play one ayah file from: the copy on the phone if there is one, else the server. */
export function audioUri(reciter: string, file: number): string {
  if (filesOnPhone(reciter).has(file)) {
    const f = fileOf(reciter, file);
    if (f.exists) return f.uri;
  }
  return `${SITE}/api/audio/${reciter}/${file}.mp3`;
}

/** Bytes used on the phone by one reciter (or all). */
export function bytesOnPhone(idx: Index, reciter?: string): number {
  let sum = 0;
  for (const [r, surahs] of Object.entries(idx)) if (!reciter || r === reciter) for (const e of Object.values(surahs)) sum += e.bytes;
  return sum;
}

// ---- Queue -------------------------------------------------------------------

let cancelled = false;
let running = false;

/** Adds surahs to the download queue (those already on the phone are passed over). */
export function enqueue(reciter: string, surahs: number[]) {
  const idx = downloadsIndex.get();
  const s = state.get();
  const add = surahs.map((n) => keyOf(reciter, n)).filter((k) => k !== s.active && !s.queue.includes(k) && !isDownloaded(idx, reciter, parseKey(k).surah));
  if (!add.length) return;
  state.set({ ...s, queue: [...s.queue, ...add], error: s.error && add.includes(s.error.key) ? null : s.error });
  void run();
}

/** Stops the download in progress and empties the queue. Files already checked are kept. */
export function cancelDownloads() {
  cancelled = true;
  state.set((s) => ({ ...s, queue: [] }));
}

/** Removes one queued surah (not the one in progress). */
export function dequeue(reciter: string, surah: number) {
  const k = keyOf(reciter, surah);
  state.set((s) => ({ ...s, queue: s.queue.filter((x) => x !== k) }));
}

async function run() {
  if (running) return;
  running = true;
  cancelled = false;
  try {
    for (;;) {
      const s = state.get();
      const next = s.queue[0];
      if (!next || cancelled) break;
      state.set({ ...s, active: next, queue: s.queue.slice(1), done: 0, total: 0 });
      const { reciter, surah } = parseKey(next);
      const err = await downloadSurah(reciter, surah);
      if (err && err !== "cancelled") {
        // Stops the queue: the same cause (no connection, no space) would fail the rest too.
        state.set((x) => ({ ...x, active: null, queue: [], error: { key: next, code: err } }));
        break;
      }
      state.set((x) => ({ ...x, active: null }));
      if (err === "cancelled") break;
    }
  } finally {
    running = false;
    cancelled = false;
    state.set((x) => ({ ...x, active: null, done: 0, total: 0 }));
  }
}

async function fileList(reciter: string, surah: number): Promise<RemoteFile[] | DownloadError> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15_000);
    const r = await fetch(`${SITE}/api/audio/reciters/${reciter}/surah/${surah}`, { signal: ctrl.signal, credentials: "omit" });
    clearTimeout(timer);
    if (!r.ok) return "server";
    const d = (await r.json()) as { files?: unknown };
    if (!Array.isArray(d.files)) return "server";
    const files = (d.files as RemoteFile[]).filter((f) => Number.isInteger(f?.file) && f.file >= 1 && f.file <= 6236 && Number.isInteger(f.size) && f.size > 0 && SHA.test(f.sha256));
    return files.length ? files : "server";
  } catch {
    return "offline";
  }
}

const matches = async (f: File, want: RemoteFile) => f.exists && f.size === want.size && (await f.digest("SHA-256")).toLowerCase() === want.sha256;

async function downloadSurah(reciter: string, surah: number): Promise<DownloadError | "cancelled" | null> {
  if (!ID.test(reciter)) return "server";
  const list = await fileList(reciter, surah);
  if (typeof list === "string") return list;
  const total = list.reduce((a, f) => a + f.size, 0);
  try {
    if (Paths.availableDiskSpace < total + 50_000_000) return "storage";
  } catch {
    // Unknown free space: try, and report a write failure as storage.
  }
  state.set((s) => ({ ...s, done: 0, total: list.length }));
  try {
    const dir = reciterDir(reciter);
    if (!root().exists) root().create({ intermediates: true, idempotent: true });
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    let done = 0;
    for (const f of list) {
      if (cancelled) return "cancelled";
      const target = fileOf(reciter, f.file);
      if (!(await matches(target, f))) {
        const part = new File(dir, `${f.file}.part`);
        if (part.exists) part.delete();
        try {
          await File.downloadFileAsync(`${SITE}/api/audio/${reciter}/${f.file}.mp3`, part);
        } catch {
          if (part.exists) part.delete();
          return "offline";
        }
        if (!(await matches(part, f))) {
          part.delete();
          return "checksum";
        }
        if (target.exists) target.delete();
        part.moveSync(target);
      }
      done += 1;
      state.set((s) => ({ ...s, done }));
    }
    downloadsIndex.set((idx) => ({ ...idx, [reciter]: { ...idx[reciter], [String(surah)]: { files: list.map((f) => f.file), bytes: total, at: new Date().toISOString() } } }));
    return null;
  } catch {
    return "storage";
  }
}

/** Deletes one surah's files (the basmala file stays while another surah of this reciter uses it). */
export function removeSurah(reciter: string, surah: number) {
  const idx = downloadsIndex.get();
  const entry = idx[reciter]?.[String(surah)];
  if (!entry) return;
  const rest = { ...idx[reciter] };
  delete rest[String(surah)];
  const stillUsed = new Set(Object.values(rest).flatMap((e) => e.files));
  for (const n of entry.files) {
    if (stillUsed.has(n)) continue;
    try {
      const f = fileOf(reciter, n);
      if (f.exists) f.delete();
    } catch {
      // Left behind; removed with the reciter's folder.
    }
  }
  const next = { ...idx };
  if (Object.keys(rest).length) next[reciter] = rest;
  else delete next[reciter];
  downloadsIndex.set(next);
}

/** Deletes everything downloaded for one reciter. */
export function removeReciter(reciter: string) {
  try {
    const d = reciterDir(reciter);
    if (d.exists) d.delete();
  } catch {
    // Nothing more to do.
  }
  const next = { ...downloadsIndex.get() };
  delete next[reciter];
  downloadsIndex.set(next);
}
