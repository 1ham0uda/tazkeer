// Listening time by day, reciter and surah: wall-clock time while a
// recitation actually plays (ADR 0012, ADR 0015), with the website's record
// format (packages/core/src/audio/listening-data.ts).
//
// Signed out it stays on the phone. Signed in it follows the account like the
// website: the phone keeps the time added since its last send ("unsent") and
// sends only that, and the account adds it up, so two devices never overwrite
// each other. Time kept before signing in joins the account once.
import { addListening, addTo, emptyListening, isEmptyListening, KEEP_DAYS, parseListeningValue, type Buckets, type ListeningData } from "@tazkeer/core/audio/listening-data";
import { api } from "@/features/account/api";
import { signedIn, useAccount } from "@/features/account/session";
import { markDirty } from "@/features/sync/dirty";
import { useMemo, useSyncExternalStore } from "react";
import { createStore } from "@/lib/store";

const parse = (v: unknown) => parseListeningValue(v);
/** Signed out: the phone's own record. */
const guest = createStore<ListeningData>("tazkeer-listening-v1", parse);
/** Signed in: time not yet sent to the account. */
const unsent = createStore<ListeningData>("tazkeer-listening-unsent-v1", parse);
/** Signed in: the account's totals as last fetched. */
const remote = createStore<ListeningData>("tazkeer-listening-remote-v1", parse);

const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Folds days older than KEEP_DAYS into the all-time total. */
function compact(data: ListeningData, today: string): ListeningData {
  const cutoff = new Date(Date.parse(today + "T00:00:00Z") - KEEP_DAYS * 86_400_000).toISOString().slice(0, 10);
  const days: Record<string, Buckets> = {};
  const old: Buckets = { ...data.old };
  for (const [d, b] of Object.entries(data.days)) {
    if (d < cutoff) for (const [k, s] of Object.entries(b)) addTo(old, k, s);
    else days[d] = b;
  }
  return { v: 1, days, old };
}

let pending: Buckets = {};
let pendingDay = "";
let timer: ReturnType<typeof setTimeout> | null = null;

/** Moves buffered time into the record (signed in: into "unsent", and asks for a sync). */
export function flushListening() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!Object.keys(pending).length) return;
  const add: ListeningData = { v: 1, days: { [pendingDay]: pending }, old: {} };
  pending = {};
  const store = signedIn() ? unsent : guest;
  store.set((cur) => compact(addListening(cur, add), localDate()));
  if (signedIn()) markDirty("listening");
}

/** Adds played time; called by the player while audio plays. */
export function recordListening(reciter: string, surah: number, seconds: number) {
  if (!(seconds > 0) || seconds > 5) return;
  const today = localDate();
  if (pendingDay && pendingDay !== today) flushListening();
  pendingDay = today;
  addTo(pending, `${reciter}|${surah}`, seconds);
  timer ??= setTimeout(flushListening, 15_000);
}

/** The record shown to the user: the account's totals plus unsent time, or the phone's own. */
export function listeningRecord(): ListeningData {
  return signedIn() ? addListening(remote.get(), unsent.get()) : guest.get();
}
export const subscribeListening = (l: () => void) => {
  const a = guest.subscribe(l), b = unsent.subscribe(l), c = remote.subscribe(l);
  return () => {
    a();
    b();
    c();
  };
};

/** The record in a component; re-renders when it changes or the user signs in or out. */
export function useListeningRecord(): ListeningData {
  const account = useAccount();
  const g = useSyncExternalStore(guest.subscribe, guest.get);
  const u = useSyncExternalStore(unsent.subscribe, unsent.get);
  const r = useSyncExternalStore(remote.subscribe, remote.get);
  const signed = !!account;
  return useMemo(() => (signed ? addListening(r, u) : g), [signed, g, u, r]);
}

// ---- Account sync (called by the sync engine) ----------------------------------

/** Sends unsent time (and, once, time from before signing in), then fetches the account's totals. */
export async function syncListening(offline: (msg: string) => Error) {
  flushListening();
  if (!isEmptyListening(guest.get())) {
    unsent.set((u) => addListening(u, guest.get()));
    guest.set(emptyListening());
  }
  const batch = unsent.get();
  if (!isEmptyListening(batch)) {
    const r = await api("/api/listening", { method: "POST", body: { days: batch.days, old: batch.old } });
    if (!r.ok) throw offline(r.error);
    // Remove exactly what was sent; time added meanwhile stays.
    const now = unsent.get();
    const days: Record<string, Buckets> = {};
    for (const [d, b] of Object.entries(now.days)) {
      days[d] = {};
      for (const [k, s] of Object.entries(b)) days[d][k] = s - (batch.days[d]?.[k] ?? 0);
    }
    const old: Buckets = {};
    for (const [k, s] of Object.entries(now.old)) old[k] = s - (batch.old[k] ?? 0);
    unsent.set(parseListeningValue({ v: 1, days, old }));
  }
  const g = await api<unknown>("/api/listening");
  if (!g.ok) throw offline(g.error);
  remote.set(parseListeningValue(g.data));
}

/** After signing out: the account's record leaves the phone. */
export function forgetListening() {
  pending = {};
  unsent.set(emptyListening());
  remote.set(emptyListening());
  guest.set(emptyListening());
}

/** The "clear" button in the tracker: the account's time when signed in, the phone's otherwise. */
export async function clearListening(): Promise<{ ok: true } | { ok: false; error: string }> {
  if (signedIn()) {
    const r = await api("/api/listening", { method: "DELETE" });
    if (!r.ok) return { ok: false, error: r.error };
  }
  forgetListening();
  return { ok: true };
}
