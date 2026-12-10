// The "settings" account document on the phone (ADR 0015): theme, Mushaf text
// size, tafsir/translation shown, and the Hijri adjustment. Each field has its
// own time and copies merge field by field (packages/core/src/sync/settings.ts),
// so changing one setting here never undoes a different one changed elsewhere.
// Listening choices (reciter, going on to the next surah, following the page,
// last place heard) are set directly in the document by the player (stage M5).
import { mergeSettings, parseSettings, type SettingKey, type Settings, type SettingValues } from "@tazkeer/core/sync/settings";
import { signedIn } from "@/features/account/session";
import { markDirty } from "./dirty";
import { readerPrefs } from "@/features/quran/reading";
import { writeText } from "@/lib/kv";
import { HIJRI_KEY, THEME_KEY, readHijriOffset, readTheme, reloadPrefs } from "@/lib/prefs";
import { createStore } from "@/lib/store";

const doc = createStore<Settings>("tazkeer-settings-v1", (v) => parseSettings(v) ?? {});

// The website sizes the Mushaf in rem; the phone uses five point sizes.
// Each phone size maps to one website size, and back to the nearest phone size.
const SIZE_REM = [1.35, 1.65, 1.8, 2.25, 2.5] as const;
export const remToSizeIndex = (rem: number) => {
  let best = 0;
  for (let i = 1; i < SIZE_REM.length; i++) if (Math.abs(SIZE_REM[i] * 16 - rem * 16) <= Math.abs(SIZE_REM[best] * 16 - rem * 16)) best = i;
  return best;
};

type Local = Pick<SettingValues, "theme" | "quranSize" | "notes" | "hijriOffset">;
function localValues(): Local {
  const r = readerPrefs.get();
  return { theme: readTheme(), quranSize: SIZE_REM[r.size], notes: { tafsir: r.tafsir, translation: r.translation }, hijriOffset: readHijriOffset() };
}

/**
 * Brings the document in line with the phone's current choices: a field whose
 * value changed gets the current time. `first` (no document yet) gives the
 * phone's values time 1, so a copy already in the account wins.
 */
export function settingsDoc(): Settings {
  const cur = doc.get();
  const local = localValues();
  // No display field yet (first run, or after signing out): the phone's values get time 1.
  const first = Object.keys(local).every((k) => !(k in cur));
  const next: Record<string, { v: unknown; t: number }> = { ...(cur as Record<string, { v: unknown; t: number }>) };
  let changed = false;
  for (const [k, v] of Object.entries(local)) {
    if (JSON.stringify(next[k]?.v) !== JSON.stringify(v)) {
      next[k] = { v, t: first ? 1 : Date.now() };
      changed = true;
    }
  }
  if (changed) doc.set(next as Settings);
  return doc.get();
}

/** Merges the account's copy in and applies the result to the phone. */
export function applySettings(remote: Settings) {
  const merged = mergeSettings(settingsDoc(), remote);
  doc.set(merged);
  const v = (k: keyof Local) => merged[k]?.v;
  const theme = v("theme") as Local["theme"] | undefined;
  const hijri = v("hijriOffset") as number | undefined;
  if (theme) writeText(THEME_KEY, theme);
  if (hijri !== undefined) writeText(HIJRI_KEY, String(hijri));
  const size = v("quranSize") as number | undefined;
  const notes = v("notes") as Local["notes"] | undefined;
  const r = readerPrefs.get();
  const nextReader = { size: size !== undefined ? remToSizeIndex(size) : r.size, tafsir: notes?.tafsir ?? r.tafsir, translation: notes?.translation ?? r.translation };
  if (JSON.stringify(nextReader) !== JSON.stringify(r)) readerPrefs.set(nextReader);
  reloadPrefs();
}

/** A choice kept only in the document (the listening fields). */
export function getAccountSetting<K extends SettingKey>(k: K): SettingValues[K] | undefined {
  return doc.get()[k]?.v as SettingValues[K] | undefined;
}

/** Changes one listening choice; it follows the account when signed in. */
export function setAccountSetting<K extends SettingKey>(k: K, v: SettingValues[K]) {
  const cur = doc.get();
  if (JSON.stringify(cur[k]?.v) === JSON.stringify(v)) return;
  doc.set({ ...cur, [k]: { v, t: Date.now() } } as Settings);
  if (signedIn()) markDirty("settings");
}

export const subscribeSettingsDoc = doc.subscribe;

/** The same, in a component: re-renders when the document changes. */
export function useAccountSetting<K extends SettingKey>(k: K): SettingValues[K] | undefined {
  return doc.use()[k]?.v as SettingValues[K] | undefined;
}

/**
 * After signing out. The last place heard is private and goes; the reciter and
 * playback choices stay on the phone like the theme, with time 1, so the next
 * account's own choices win when it signs in.
 */
export function clearSettingsDoc() {
  const cur = doc.get();
  const keep: Record<string, { v: unknown; t: number }> = {};
  for (const k of ["reciter", "continueNext", "follow"] as const) if (cur[k]) keep[k] = { v: cur[k]!.v, t: 1 };
  doc.set(keep as Settings);
}
