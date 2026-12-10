// The reciters on the Tazkeer server (ADR 0012), as the website lists them.
// The last list fetched is kept on the phone, so names, lengths and downloaded
// surahs still show with no connection.
import type { Ranges } from "@tazkeer/core/audio/model";
import { SITE } from "@/lib/site";
import { createStore } from "@/lib/store";

export type ReciterInfo = {
  id: string;
  nameAr: string;
  nameEn: string;
  style: string;
  riwayaReviewed: boolean;
  missing: Ranges;
  /** Seconds per surah (index 0 = al-Fatiha), or null if not measured. */
  surahSeconds: number[] | null;
  /** Size of the whole Quran in bytes. */
  bytes: number;
};
export type AudioSourceInfo = { name: string; terms: string };
type Saved = { list: ReciterInfo[]; source: AudioSourceInfo | null; at: number };

const ID = /^[a-z0-9-]{1,40}$/;
function parseList(v: unknown): ReciterInfo[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((r): r is Record<string, unknown> => !!r && typeof r === "object" && typeof (r as { id?: unknown }).id === "string" && ID.test((r as { id: string }).id))
    .map((r) => ({
      id: r.id as string,
      nameAr: String(r.nameAr ?? ""),
      nameEn: String(r.nameEn ?? ""),
      style: String(r.style ?? ""),
      riwayaReviewed: r.riwayaReviewed === true,
      missing: Array.isArray(r.missing) ? (r.missing as Ranges).filter((x) => Array.isArray(x) && x.length === 2 && x.every(Number.isInteger)) : [],
      surahSeconds: Array.isArray(r.surahSeconds) && r.surahSeconds.length === 114 ? (r.surahSeconds as number[]).map((x) => (Number.isFinite(x) ? x : 0)) : null,
      bytes: Number.isFinite(r.bytes) ? (r.bytes as number) : 0,
    }));
}

export const recitersStore = createStore<Saved>("tazkeer-audio-reciters-v1", (v) => {
  const o = (v ?? {}) as Partial<Saved>;
  const src = o.source as AudioSourceInfo | null | undefined;
  return { list: parseList(o.list), source: src && typeof src.terms === "string" && /^https:\/\//.test(src.terms) ? { name: String(src.name), terms: src.terms } : null, at: Number(o.at) || 0 };
});

const MAX_AGE = 2 * 60_000;
let loading: Promise<ReciterInfo[]> | null = null;

/** The reciters, fetched again when older than two minutes (reciters are added on the server). */
export function loadReciters(opts: { fresh?: boolean } = {}): Promise<ReciterInfo[]> {
  const saved = recitersStore.get();
  if (saved.list.length && !opts.fresh && Date.now() - saved.at < MAX_AGE) return Promise.resolve(saved.list);
  loading ??= (async () => {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15_000);
      const r = await fetch(`${SITE}/api/audio/reciters`, { signal: ctrl.signal, credentials: "omit", cache: "no-store" });
      clearTimeout(timer);
      if (!r.ok) return saved.list;
      const d = (await r.json()) as { reciters?: unknown; source?: unknown };
      const list = parseList(d.reciters);
      recitersStore.set({ list, source: (d.source as AudioSourceInfo) ?? saved.source, at: Date.now() });
      return recitersStore.get().list;
    } catch {
      return saved.list; // offline: the last list
    } finally {
      loading = null;
    }
  })();
  return loading;
}

export const useReciters = () => recitersStore.use();

export const reciterName = (r: { nameAr: string; nameEn: string } | undefined, locale: string) => (r ? (locale === "ar" ? r.nameAr : r.nameEn) : "");

/** Real length in ms of each ayah file of one reciter (index = file - 1), for files whose header claims a wrong length. */
const lengths = new Map<string, number[] | null>();
export function ayahLengths(id: string): number[] | null {
  if (!lengths.has(id)) {
    lengths.set(id, null);
    fetch(`${SITE}/api/audio/reciters/${id}/lengths`, { credentials: "omit" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { ms?: unknown } | null) => {
        if (Array.isArray(d?.ms) && d.ms.length === 6236) lengths.set(id, d.ms as number[]);
        else lengths.delete(id);
      })
      .catch(() => lengths.delete(id));
  }
  return lengths.get(id) ?? null;
}
