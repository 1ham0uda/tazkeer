import counts from "@tazkeer/core/quran/ayah-counts.json";

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length < 3 || email.length > 254) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export function validPassword(value: unknown): value is string {
  return typeof value === "string" && value.length >= 8 && value.length <= 200;
}

export function normalizeName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.replace(/\s+/g, " ").trim();
  return name.length >= 1 && name.length <= 80 ? name : null;
}

export type QuranPlace = { surah: number; ayah: number; page: number };

/** Checks a reading place against the Tanzil surah lengths and the 604 Madani pages. */
export function parsePlace(value: unknown): QuranPlace | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const surah = v.surah, ayah = v.ayah, page = v.page;
  if (![surah, ayah, page].every((n) => Number.isInteger(n))) return null;
  const s = surah as number, a = ayah as number, p = page as number;
  if (s < 1 || s > 114 || a < 1 || a > counts.ayahCounts[s - 1] || p < 1 || p > counts.pages) return null;
  return { surah: s, ayah: a, page: p };
}
