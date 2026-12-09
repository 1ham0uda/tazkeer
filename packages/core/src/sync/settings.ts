/**
 * The "settings" state document (ADR 0015): small display and player choices
 * that follow the account. Each field carries its own time, and copies are
 * merged field by field (newer wins), so changing one setting on a phone never
 * undoes a different setting changed on a laptop.
 */
import { isThemeChoice, type ThemeChoice } from "../theme/theme";

export type SettingValues = {
  theme: ThemeChoice;
  /** Mushaf text size in rem. */
  quranSize: number;
  notes: { tafsir: boolean; translation: boolean };
  hijriOffset: number;
  reciter: string;
  continueNext: boolean;
  continuous: boolean;
  /** Turn the Mushaf page to follow the recitation. */
  follow: boolean;
  /** Where listening last stopped, to offer resuming. */
  audioLast: { reciter: string; surah: number; ayah: number };
};
export type SettingKey = keyof SettingValues;
export type Settings = { [K in SettingKey]?: { v: SettingValues[K]; t: number } };

const isBool = (v: unknown): v is boolean => typeof v === "boolean";
const isReciter = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9-]{1,40}$/.test(v);

const valid: { [K in SettingKey]: (v: unknown) => boolean } = {
  theme: isThemeChoice,
  quranSize: (v) => typeof v === "number" && v >= 0.5 && v <= 5,
  notes: (v) => !!v && typeof v === "object" && isBool((v as Record<string, unknown>).tafsir) && isBool((v as Record<string, unknown>).translation),
  hijriOffset: (v) => Number.isInteger(v) && Math.abs(v as number) <= 2,
  reciter: isReciter,
  continueNext: isBool,
  continuous: isBool,
  follow: isBool,
  audioLast: (v) => {
    const o = (v ?? {}) as Record<string, unknown>;
    return isReciter(o.reciter) && Number.isInteger(o.surah) && (o.surah as number) >= 1 && (o.surah as number) <= 114 && Number.isInteger(o.ayah) && (o.ayah as number) >= 1 && (o.ayah as number) <= 286;
  },
};
export const settingKeys = Object.keys(valid) as SettingKey[];

/** Keeps the known, valid fields; drops the rest. Null if the value is not an object. */
export function parseSettings(value: unknown): Settings | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const out: Record<string, { v: unknown; t: number }> = {};
  for (const k of settingKeys) {
    const f = (value as Record<string, unknown>)[k] as { v?: unknown; t?: unknown } | undefined;
    if (!f || typeof f !== "object" || !Number.isInteger(f.t) || (f.t as number) <= 0 || !valid[k](f.v)) continue;
    const v = k === "notes" ? { tafsir: (f.v as SettingValues["notes"]).tafsir, translation: (f.v as SettingValues["notes"]).translation } : k === "audioLast" ? { reciter: (f.v as SettingValues["audioLast"]).reciter, surah: (f.v as SettingValues["audioLast"]).surah, ayah: (f.v as SettingValues["audioLast"]).ayah } : f.v;
    out[k] = { v, t: f.t as number };
  }
  return out as Settings;
}

/** Field by field, the newer time wins. */
export function mergeSettings(a: Settings, b: Settings): Settings {
  const out: Record<string, { v: unknown; t: number }> = { ...(a as Record<string, { v: unknown; t: number }>) };
  for (const [k, f] of Object.entries(b as Record<string, { v: unknown; t: number }>)) if (!out[k] || f.t > out[k].t) out[k] = f;
  return out as Settings;
}
