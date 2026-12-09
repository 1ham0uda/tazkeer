import { useSyncExternalStore } from "react";
import { api, hasAuthHint } from "@/features/account/client";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import { mergeSettings, parseSettings, type SettingKey, type Settings, type SettingValues } from "./settings";

/**
 * Display and player settings (ADR 0015). Kept in this browser and, when
 * signed in, in the account document "settings", merged field by field.
 * Safe to import during server rendering: it only touches the browser when used there.
 */
const KEY = "tazkeer-settings-v1";
const PUSH_MS = 2_000;

/** Where each setting lived before it followed the account; read once to carry old choices over. */
function fromOldKeys(): Settings {
  const out: Record<string, { v: unknown; t: number }> = {};
  const get = (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  };
  const json = (k: string) => {
    try {
      return JSON.parse(get(k) ?? "null");
    } catch {
      return null;
    }
  };
  const put = (k: SettingKey, v: unknown) => v !== null && v !== undefined && (out[k] = { v, t: 1 });
  put("theme", get(THEME_STORAGE_KEY));
  const size = Number(get("tazkeer-quran-size-v2"));
  if (size) put("quranSize", size);
  put("notes", json("tazkeer-quran-notes-v1"));
  const hijri = get("tazkeer.hijri.offset");
  if (hijri !== null) put("hijriOffset", Number(hijri));
  const audio = json("tazkeer.audio.prefs") ?? {};
  put("reciter", audio.reciter);
  put("continueNext", audio.continueNext);
  put("continuous", audio.continuous);
  const follow = get("tazkeer.audio.follow");
  if (follow !== null) put("follow", follow !== "0");
  put("audioLast", json("tazkeer.audio.last"));
  // t = 1: a copy already in the account is newer and wins.
  return parseSettings(out) ?? {};
}

let doc: Settings | null = null;
const listeners = new Set<() => void>();
let version = 0;

function load(): Settings {
  if (doc) return doc;
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(KEY);
    doc = raw === null ? fromOldKeys() : (parseSettings(JSON.parse(raw)) ?? {});
  } catch {
    doc = {};
  }
  return doc;
}

function store(next: Settings) {
  doc = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    // The theme is also kept under its own key: the script that runs before first paint reads it.
    if (next.theme) localStorage.setItem(THEME_STORAGE_KEY, next.theme.v);
  } catch {
    // Not saved; used for this visit.
  }
  version += 1;
  listeners.forEach((l) => l());
}

let pushTimer: ReturnType<typeof setTimeout> | null = null;
async function push() {
  pushTimer = null;
  if (!hasAuthHint()) return;
  const r = await api<{ ok: boolean; data?: unknown }>("/api/state", { method: "PUT", body: { name: "settings", data: load(), updatedAt: Date.now() } });
  const merged = r.ok ? parseSettings(r.data.data) : null;
  if (merged) store(mergeSettings(load(), merged));
}
const schedulePush = () => {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(push, PUSH_MS);
};

let synced = false;
/** Brings in the account's copy and sends anything newer from here. */
export async function syncSettings(): Promise<void> {
  if (synced || !hasAuthHint()) return;
  synced = true;
  const r = await api<{ data: unknown }>("/api/state?name=settings");
  if (!r.ok) {
    synced = false;
    return;
  }
  const remote = parseSettings(r.data.data) ?? {};
  const local = load();
  const merged = mergeSettings(local, remote);
  store(merged);
  const localNewer = (Object.keys(local) as SettingKey[]).some((k) => (local[k]?.t ?? 0) > (remote[k]?.t ?? 0));
  if (localNewer) schedulePush();
}

export function getSetting<K extends SettingKey>(k: K): SettingValues[K] | undefined {
  return load()[k]?.v as SettingValues[K] | undefined;
}

export function setSetting<K extends SettingKey>(k: K, v: SettingValues[K]) {
  const cur = load();
  if (JSON.stringify(cur[k]?.v) === JSON.stringify(v)) return;
  store({ ...cur, [k]: { v, t: Date.now() } });
  if (hasAuthHint()) schedulePush();
}

/** After signing out: forget where listening stopped (display choices stay). */
export function forgetPrivateSettings() {
  const { audioLast: _drop, ...rest } = load();
  void _drop;
  store(rest);
  synced = false;
}

let wired = false;
export function subscribeSettings(l: () => void) {
  listeners.add(l);
  if (!wired && typeof window !== "undefined") {
    wired = true;
    window.addEventListener("storage", (e) => {
      if (e.key !== KEY) return;
      doc = null;
      version += 1;
      listeners.forEach((x) => x());
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && pushTimer) {
        clearTimeout(pushTimer);
        void push();
      }
    });
    void syncSettings();
  }
  return () => {
    listeners.delete(l);
  };
}

/** One setting, re-rendering when it changes here, in another tab or from the account; undefined until hydrated or if never set. */
export function useSettingMaybe<K extends SettingKey>(k: K): SettingValues[K] | undefined {
  // -1 during server rendering and hydration, so the first render matches the server's.
  const ver = useSyncExternalStore(subscribeSettings, () => version, () => -1);
  return ver === -1 ? undefined : getSetting(k);
}

/** Like useSettingMaybe, with `fallback` for "not set" and before hydration. */
export function useSetting<K extends SettingKey>(k: K, fallback: SettingValues[K]): SettingValues[K] {
  return useSettingMaybe(k) ?? fallback;
}
