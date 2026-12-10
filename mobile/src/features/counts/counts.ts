// Today's tap counts for adhkar and tasbih, kept on this phone and started
// again each day. Same keys and format as the website (packages/core sync
// state). Signed in, they follow the account (stage M4, ADR 0010): see
// src/features/sync/engine.ts. `guest` marks counts made while signed out,
// which are merged into the account's (larger value per key) at sign-in.
import { localDate } from "@tazkeer/core/tracker/definitions";
import { MAX_COUNT, parseCounts, type Counts } from "@tazkeer/core/sync/state";
import { signedIn } from "@/features/account/session";
import { markDirty } from "@/features/sync/dirty";
import { createStore } from "@/lib/store";

export type Day = { date: string; counts: Counts; updatedAt: number; guest: boolean };
const store = createStore<Day>("tazkeer-adhkar-progress-v1", (v) => {
  const d = (v ?? {}) as Partial<Day>;
  return {
    date: typeof d.date === "string" ? d.date : localDate(),
    counts: parseCounts(d.counts) ?? {},
    updatedAt: Number.isFinite(d.updatedAt) ? (d.updatedAt as number) : 0,
    guest: d.guest === true,
  };
});

/** Today's document (empty after midnight). */
export const countsToday = (): Day => {
  const d = store.get();
  return d.date === localDate() ? d : { date: localDate(), counts: {}, updatedAt: 0, guest: false };
};
/** Replaces today's document with the account's copy (no change mark). */
export const setCountsFromAccount = (d: Day) => store.set(d);
export const clearCounts = () => store.set({ date: localDate(), counts: {}, updatedAt: 0, guest: false });

export const countKey = (category: number, session: string, item: number) => `${category}:${session}:${item}`;
export const tasbihKey = (id: string) => `t:${id}`;

/** Today's counts (empty after midnight, even before the next tap). */
export function useCounts(): Counts {
  const d = store.use();
  return d.date === localDate() ? d.counts : {};
}

function write(counts: Counts) {
  const d = countsToday();
  store.set({ date: d.date, counts, updatedAt: Date.now(), guest: d.guest || !signedIn() });
  markDirty("counts");
}

/** Adds one, up to `max`; returns the new counts. */
export function tap(key: string, max = MAX_COUNT): Counts {
  const d = countsToday();
  const counts = { ...d.counts, [key]: Math.min((d.counts[key] ?? 0) + 1, max) };
  write(counts);
  return counts;
}

export function resetKeys(keys: string[]) {
  const counts = { ...countsToday().counts };
  for (const k of keys) delete counts[k];
  write(counts);
}
