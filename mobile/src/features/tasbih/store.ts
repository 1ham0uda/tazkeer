// Tasbih counters on this phone: user-named counters with a running total;
// today's count lives in the shared daily counts (key t:<id>). Same shape as
// the website (packages/core sync state). Signed in, the list follows the
// account (stage M4): newer copy wins; a list made while signed out is merged
// in by id at sign-in.
import { markUsed } from "@/features/guide/store";
import { parseTasbih, type Tasbih } from "@tazkeer/core/sync/state";
import { signedIn } from "@/features/account/session";
import { markDirty } from "@/features/sync/dirty";
import { createStore } from "@/lib/store";

export type { Tasbih };
export type TasbihDoc = { items: Tasbih[]; updatedAt: number; guest: boolean };
const store = createStore<TasbihDoc>("tazkeer-tasbih-v1", (v) => {
  // Older versions saved the bare list.
  const raw = (Array.isArray(v) ? { items: v } : (v ?? {})) as Partial<TasbihDoc>;
  return { items: parseTasbih(raw.items) ?? [], updatedAt: Number(raw.updatedAt) || 0, guest: raw.guest === true };
});

export const tasbihDoc = store.get;
export const setTasbihFromAccount = (d: TasbihDoc) => store.set(d);
export const clearTasbih = () => store.set({ items: [], updatedAt: 0, guest: false });
export const useTasbihList = () => store.use().items;

function update(items: Tasbih[]) {
  store.set((d) => ({ items, updatedAt: Date.now(), guest: d.guest || !signedIn() }));
  markDirty("tasbih");
}

const newId = () => Math.random().toString(36).slice(2, 10);

export function ensureDefault(label: string) {
  if (store.get().items.length === 0) store.set((d) => ({ ...d, items: [{ id: "main", label, target: 33, total: 0 }] }));
}
export function addCounter(label: string, target: number | null): string {
  markUsed("tasbih.many");
  const id = newId();
  update([...store.get().items, { id, label: label.trim().slice(0, 60), target, total: 0 }]);
  return id;
}
export const editCounter = (id: string, label: string, target: number | null) =>
  update(store.get().items.map((x) => (x.id === id ? { ...x, label: label.trim().slice(0, 60), target } : x)));
export const removeCounter = (id: string) => update(store.get().items.filter((x) => x.id !== id));
export const addToTotal = (id: string, n: number) => update(store.get().items.map((x) => (x.id === id ? { ...x, total: Math.max(0, x.total + n) } : x)));
