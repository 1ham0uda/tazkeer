// Reading state for the Quran on this phone: last place, bookmarks, text size
// and which notes are shown. Same shape as the website's local copy so account
// sync (stage M4) can carry it.
import { PAGE_COUNT } from "@tazkeer/core/quran/pages";
import { createStore } from "@/lib/store";

const int = (v: unknown, lo: number, hi: number) => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

export type LastPlace = { surah: number; ayah: number; page: number; at: string };
export const lastPlace = createStore<LastPlace | null>("tazkeer-quran-last-v1", (v) => {
  const p = v as LastPlace | null;
  return p && int(p.surah, 1, 114) && int(p.ayah, 1, 286) && int(p.page, 1, PAGE_COUNT) ? p : null;
});
export const saveLastPlace = (p: Omit<LastPlace, "at">) => lastPlace.set({ ...p, at: new Date().toISOString() });

export type Bookmark = { s: number; a: number; p: number; at: string };
export const bookmarks = createStore<Bookmark[]>("tazkeer-quran-bookmarks-v1", (v) =>
  Array.isArray(v) ? (v as Bookmark[]).filter((b) => b && int(b.s, 1, 114) && int(b.a, 1, 286) && int(b.p, 1, PAGE_COUNT)) : [],
);
export const isBookmarked = (list: Bookmark[], s: number, a: number) => list.some((b) => b.s === s && b.a === a);
export function toggleBookmark(s: number, a: number, p: number) {
  bookmarks.set((list) => (isBookmarked(list, s, a) ? list.filter((b) => !(b.s === s && b.a === a)) : [{ s, a, p, at: new Date().toISOString() }, ...list]));
}

/** Text sizes for the Mushaf text (points). */
export const TEXT_SIZES = [22, 26, 30, 34, 40] as const;
export type ReaderPrefs = { size: number; tafsir: boolean; translation: boolean };
export const readerPrefs = createStore<ReaderPrefs>("tazkeer-quran-reader-v1", (v) => {
  const r = (v ?? {}) as Partial<ReaderPrefs>;
  return { size: int(r.size, 0, TEXT_SIZES.length - 1) ? (r.size as number) : 1, tafsir: r.tafsir !== false, translation: r.translation === true };
});
