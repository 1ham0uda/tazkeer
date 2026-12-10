// The current hadith download, kept outside any screen so it continues when
// the user leaves the page. One book downloads at a time.
import { useSyncExternalStore } from "react";
import { createStore } from "@/lib/store";
import { downloadBook, HadithPackError, type PackError } from "./pack";

/** Whether book downloads include the search files (on unless turned off). */
export const withSearch = createStore<boolean>("tazkeer-hadith-search-v1", (v) => v !== false);

export type DownloadState = { slug: string; done: number; total: number } | null;
type State = { active: DownloadState; error: { slug: string; code: PackError } | null };

let state: State = { active: null, error: null };
let cancelled = false;
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useDownload = () => useSyncExternalStore(subscribe, () => state, () => state);

export async function startDownload(slug: string): Promise<void> {
  if (state.active) return;
  cancelled = false;
  set({ active: { slug, done: 0, total: 0 }, error: null });
  try {
    await downloadBook(slug, withSearch.get(), (p) => set({ ...state, active: { slug, ...p } }), () => cancelled);
    set({ active: null, error: null });
  } catch (e) {
    set({ active: null, error: { slug, code: e instanceof HadithPackError ? e.code : "server" } });
  }
}

export const cancelDownload = () => {
  cancelled = true;
};
