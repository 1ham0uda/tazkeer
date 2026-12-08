/** Last reading place kept in this browser (works without an account). */
export const LAST_PLACE_KEY = "tazkeer-quran-last-v1";
export type LastPlace = { surah: number; ayah: number; page: number; at: string };

export function readLastPlace(): LastPlace | null {
  try {
    const v = JSON.parse(window.localStorage.getItem(LAST_PLACE_KEY) ?? "null");
    return v && [v.surah, v.ayah, v.page].every(Number.isInteger) && v.page >= 1 && v.page <= 604 ? v : null;
  } catch {
    return null;
  }
}

export function saveLastPlace(p: { surah: number; ayah: number; page: number }) {
  try {
    window.localStorage.setItem(LAST_PLACE_KEY, JSON.stringify({ ...p, at: new Date().toISOString() }));
  } catch {
    // ignore
  }
}
