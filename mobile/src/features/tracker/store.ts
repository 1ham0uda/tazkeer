// The tracker record on the phone (ADR 0008), with the website's rules
// (web/src/features/tracker/store.ts):
//  - Signed out: entries stay on this phone, and every change is queued.
//  - Signed in: the queue is sent to the account in order, then the account's
//    copy replaces the phone's, so the same record appears everywhere.
//    Anything recorded before signing in is added to the account.
//  - `owner` remembers which account the copy came from; a copy from another
//    account is dropped, not merged.
//  - Signing out clears the phone's copy (it stays in the account).
// Entries hold IDs and dates only, never religious text.
import { markUsed } from "@/features/guide/store";
import { MAX_BATCH, entryKey, keyToEntry, parseEntry, type Entry } from "@tazkeer/core/tracker/definitions";
import { toList, type Entries } from "@tazkeer/core/tracker/stats";
import { useMemo } from "react";
import { api } from "@/features/account/api";
import { signedIn } from "@/features/account/session";
import { markDirty } from "@/features/sync/dirty";
import { createStore } from "@/lib/store";

type Op = { put?: Entry; del?: string };
type Saved = { entries: Entries; pending: Op[]; owner: string | null };

const opKey = (o: Op) => (o.put ? entryKey(o.put) : (o.del ?? ""));
/** Keeps only the last change per entry, so the queue stays as small as the record. */
function compact(ops: Op[]): Op[] {
  const last = new Map<string, Op>();
  for (const o of ops) {
    const k = opKey(o);
    last.delete(k);
    last.set(k, o);
  }
  return [...last.values()];
}

const store = createStore<Saved>("tazkeer-tracker-v1", (v) => {
  const o = (v ?? {}) as Partial<Saved>;
  const entries: Entries = {};
  for (const [k, on] of Object.entries(o.entries ?? {})) if (typeof on === "string" && keyToEntry(k, on)) entries[k] = on;
  const pending = Array.isArray(o.pending) ? o.pending.filter((x) => (x?.put && parseEntry(x.put)) || typeof x?.del === "string") : [];
  return { entries, pending, owner: typeof o.owner === "string" ? o.owner : null };
});

export const useTrackerState = store.use;
export const trackerState = store.get;

/** The record as a list, recomputed only when it changes. */
export function useTrackerList() {
  const s = store.use();
  return useMemo(() => ({ entries: s.entries, list: toList(s.entries), pending: s.pending.length }), [s]);
}

export const isDone = (entries: Entries, e: Pick<Entry, "kind" | "ref" | "period">) => entryKey(e) in entries;

export function mark(entry: Entry, done: boolean) {
  if (done && entry.kind === "prayer") markUsed("prayer.mark");
  if (done && entry.ref.startsWith("plan-")) markUsed("tracker.plan");
  if (!parseEntry(entry)) return;
  const k = entryKey(entry);
  store.set((s) => {
    const entries = { ...s.entries };
    if (done) entries[k] = entry.on;
    else delete entries[k];
    return { ...s, entries, pending: compact([...s.pending, done ? { put: entry } : { del: k }]) };
  });
  if (signedIn()) markDirty("tracker");
}

/** Called by the sync engine: sends queued changes, then takes the account's copy. */
export async function syncTracker(offline: (msg: string) => Error) {
  type Remote = { entries: Entry[]; account: string };
  let r = await api<Remote>("/api/tracker");
  if (!r.ok) throw offline(r.error);
  const s = store.get();
  if (s.owner && s.owner !== r.data.account) store.set({ entries: {}, pending: [], owner: r.data.account });
  while (store.get().pending.length) {
    const batch = store.get().pending.slice(0, MAX_BATCH);
    const w = await api("/api/tracker", { method: "POST", body: { ops: batch.map((o) => (o.put ? { put: o.put } : { del: o.del })) } });
    // A refused batch (the record's size limit) is dropped; a failed request waits.
    if (!w.ok && (w.status === 0 || w.status >= 500 || w.status === 401)) throw offline(w.error);
    store.set((x) => ({ ...x, pending: x.pending.slice(batch.length) }));
  }
  r = await api<Remote>("/api/tracker");
  if (!r.ok) throw offline(r.error);
  if (store.get().pending.length) return; // changed meanwhile: the next run sends it
  const entries: Entries = {};
  for (const e of r.data.entries) if (parseEntry(e)) entries[entryKey(e)] = e.on;
  store.set({ entries, pending: [], owner: r.data.account });
}

/** Removes the phone's copy (sign-out, account deletion, or a guest's request). */
export const clearTracker = () => store.set({ entries: {}, pending: [], owner: null });
