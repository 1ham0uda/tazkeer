// The qada count the user enters (ADR 0010 document "fasting"), as on the
// website: on this phone when signed out; signed in it follows the account,
// and the newer copy wins.
import { parseFasting, type Fasting } from "@tazkeer/core/sync/state";
import { signedIn } from "@/features/account/session";
import { markDirty } from "@/features/sync/dirty";
import { createStore } from "@/lib/store";

type Doc = { value: Fasting | null; updatedAt: number };
const store = createStore<Doc>("tazkeer-fasting-v1", (v) => {
  const o = (v ?? {}) as Partial<Doc>;
  return { value: o.value ? parseFasting(o.value) : null, updatedAt: Number(o.updatedAt) || 0 };
});

export const useFasting = () => store.use().value;
export const fastingDoc = store.get;

export function setQada(owed: number, since: string) {
  store.set({ value: { qadaOwed: owed, since }, updatedAt: Date.now() });
  if (signedIn()) markDirty("fasting");
}

/** From the account (sync engine). */
export const setFastingFromAccount = (value: Fasting | null, updatedAt: number) => store.set({ value, updatedAt });

export const clearFasting = () => store.set({ value: null, updatedAt: 0 });
