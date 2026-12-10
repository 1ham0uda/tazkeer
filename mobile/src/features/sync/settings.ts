// The "settings" account document on the phone (ADR 0015): theme, Mushaf text
// size, tafsir/translation shown, and the Hijri adjustment. Each field has its
// own time and copies merge field by field (packages/core/src/sync/settings.ts),
// so changing one setting here never undoes a different one changed elsewhere.
// Listening fields (reciter, ...) arrive with recitation in stage M5; fields
// this app does not use yet are kept and passed back unchanged.
import { mergeSettings, parseSettings, type Settings, type SettingValues } from "@tazkeer/core/sync/settings";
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
  const first = Object.keys(cur).length === 0;
  const local = localValues();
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

export const clearSettingsDoc = () => doc.set({});
