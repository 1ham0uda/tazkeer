// Today's tap counts for adhkar and tasbih, kept on this phone and started
// again each day. Same keys and format as the website (packages/core sync
// state), so account sync (stage M4) can merge them.
import { localDate } from "@tazkeer/core/tracker/definitions";
import { MAX_COUNT, parseCounts, type Counts } from "@tazkeer/core/sync/state";
import { createStore } from "@/lib/store";

type Day = { date: string; counts: Counts; updatedAt: number };
const store = createStore<Day>("tazkeer-adhkar-progress-v1", (v) => {
  const d = (v ?? {}) as Partial<Day>;
  return { date: typeof d.date === "string" ? d.date : localDate(), counts: parseCounts(d.counts) ?? {}, updatedAt: Number.isFinite(d.updatedAt) ? (d.updatedAt as number) : 0 };
});

const today = (): Day => {
  const d = store.get();
  return d.date === localDate() ? d : { date: localDate(), counts: {}, updatedAt: 0 };
};

export const countKey = (category: number, session: string, item: number) => `${category}:${session}:${item}`;
export const tasbihKey = (id: string) => `t:${id}`;

/** Today's counts (empty after midnight, even before the next tap). */
export function useCounts(): Counts {
  const d = store.use();
  return d.date === localDate() ? d.counts : {};
}

/** Adds one, up to `max`; returns the new counts. */
export function tap(key: string, max = MAX_COUNT): Counts {
  const d = today();
  const n = Math.min((d.counts[key] ?? 0) + 1, max);
  const counts = { ...d.counts, [key]: n };
  store.set({ date: d.date, counts, updatedAt: Date.now() });
  return counts;
}

export function resetKeys(keys: string[]) {
  const d = today();
  const counts = { ...d.counts };
  for (const k of keys) delete counts[k];
  store.set({ date: d.date, counts, updatedAt: Date.now() });
}
