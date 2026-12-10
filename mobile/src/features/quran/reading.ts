// Reading state for the Quran on this phone: last place, bookmarks, text size
// and which notes are shown. Signed in, the last place and bookmarks follow
// the account (stage M4, the website's /api/quran/position and bookmarks):
// bookmark changes are queued and sent in order, also after time offline.
import { PAGE_COUNT } from "@tazkeer/core/quran/pages";
import { signedIn } from "@/features/account/session";
import { markDirty } from "@/features/sync/dirty";
import { createStore } from "@/lib/store";

const int = (v: unknown, lo: number, hi: number) => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

export type LastPlace = { surah: number; ayah: number; page: number; at: string };
export const lastPlace = createStore<LastPlace | null>("tazkeer-quran-last-v1", (v) => {
  const p = v as LastPlace | null;
  return p && int(p.surah, 1, 114) && int(p.ayah, 1, 286) && int(p.page, 1, PAGE_COUNT) ? p : null;
});
export function saveLastPlace(p: Omit<LastPlace, "at">) {
  lastPlace.set({ ...p, at: new Date().toISOString() });
  if (signedIn()) markDirty("position");
}

export type Bookmark = { s: number; a: number; p: number; at: string };
export const bookmarks = createStore<Bookmark[]>("tazkeer-quran-bookmarks-v1", (v) =>
  Array.isArray(v) ? (v as Bookmark[]).filter((b) => b && int(b.s, 1, 114) && int(b.a, 1, 286) && int(b.p, 1, PAGE_COUNT)) : [],
);
export const isBookmarked = (list: Bookmark[], s: number, a: number) => list.some((b) => b.s === s && b.a === a);

/** Bookmark changes made while signed in, not yet sent to the account. */
export type BookmarkOp = { op: "add" | "remove"; s: number; a: number; p: number };
export const bookmarkQueue = createStore<BookmarkOp[]>("tazkeer-quran-bookmark-queue-v1", (v) =>
  Array.isArray(v) ? (v as BookmarkOp[]).filter((o) => o && (o.op === "add" || o.op === "remove") && int(o.s, 1, 114) && int(o.a, 1, 286) && int(o.p, 1, PAGE_COUNT)) : [],
);

export function toggleBookmark(s: number, a: number, p: number) {
  const removing = isBookmarked(bookmarks.get(), s, a);
  bookmarks.set((list) => (removing ? list.filter((b) => !(b.s === s && b.a === a)) : [{ s, a, p, at: new Date().toISOString() }, ...list]));
  if (signedIn()) {
    bookmarkQueue.set((q) => [...q, { op: removing ? "remove" : "add", s, a, p }]);
    markDirty("bookmarks");
  }
}

/** Text sizes for the Mushaf text (points). */
export const TEXT_SIZES = [22, 26, 30, 34, 40] as const;
export type ReaderPrefs = { size: number; tafsir: boolean; translation: boolean };
export const readerPrefs = createStore<ReaderPrefs>("tazkeer-quran-reader-v1", (v) => {
  const r = (v ?? {}) as Partial<ReaderPrefs>;
  return { size: int(r.size, 0, TEXT_SIZES.length - 1) ? (r.size as number) : 1, tafsir: r.tafsir !== false, translation: r.translation === true };
});
