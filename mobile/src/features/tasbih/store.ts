// Tasbih counters on this phone: user-named counters with a running total;
// today's count lives in the shared daily counts (key t:<id>). Same shape as
// the website (packages/core sync state) for account sync in stage M4.
import { parseTasbih, type Tasbih } from "@tazkeer/core/sync/state";
import { createStore } from "@/lib/store";

export type { Tasbih };
const store = createStore<Tasbih[]>("tazkeer-tasbih-v1", (v) => parseTasbih((v as { items?: unknown } | null)?.items ?? v) ?? []);
export const useTasbihList = store.use;

const newId = () => Math.random().toString(36).slice(2, 10);

export function ensureDefault(label: string) {
  if (store.get().length === 0) store.set([{ id: "main", label, target: 33, total: 0 }]);
}
export function addCounter(label: string, target: number | null): string {
  const id = newId();
  store.set((l) => [...l, { id, label: label.trim().slice(0, 60), target, total: 0 }]);
  return id;
}
export const editCounter = (id: string, label: string, target: number | null) =>
  store.set((l) => l.map((x) => (x.id === id ? { ...x, label: label.trim().slice(0, 60), target } : x)));
export const removeCounter = (id: string) => store.set((l) => l.filter((x) => x.id !== id));
export const addToTotal = (id: string, n: number) => store.set((l) => l.map((x) => (x.id === id ? { ...x, total: Math.max(0, x.total + n) } : x)));
