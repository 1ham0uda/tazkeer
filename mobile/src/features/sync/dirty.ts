// Which account documents changed on this phone and still need sending.
// Kept across restarts, so a change made with no connection is sent later.
import { createStore } from "@/lib/store";

export type DocName = "counts" | "tasbih" | "prayer" | "settings" | "bookmarks" | "position" | "listening" | "tracker" | "fasting";
const NAMES: DocName[] = ["counts", "tasbih", "prayer", "settings", "bookmarks", "position", "listening", "tracker", "fasting"];

const dirty = createStore<DocName[]>("tazkeer-sync-dirty-v1", (v) => (Array.isArray(v) ? NAMES.filter((n) => v.includes(n)) : []));
const listeners = new Set<(n: DocName) => void>();

export function markDirty(name: DocName) {
  if (!dirty.get().includes(name)) dirty.set((l) => [...l, name]);
  listeners.forEach((l) => l(name));
}
/** Marks without waking the scheduler (after a failed attempt; retried later). */
export function markDirtyQuiet(name: DocName) {
  if (!dirty.get().includes(name)) dirty.set((l) => [...l, name]);
}
export const isDirty = (name: DocName) => dirty.get().includes(name);
export const clearDirty = (name: DocName) => dirty.set((l) => l.filter((n) => n !== name));
export const clearAllDirty = () => dirty.set([]);
export const anyDirty = () => dirty.get().length > 0;
export const useDirty = dirty.use;
export function onDirty(l: (n: DocName) => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
