import { HIJRI_OFFSETS, hijriMonth as coreHijriMonth, toHijri as coreToHijri, type HijriDate } from "@tazkeer/core/hijri/hijri";
import type { YMD } from "@tazkeer/core/prayer/calc";
import { getSetting, setSetting, subscribeSettings } from "@/features/sync/settingsStore";

export { HIJRI_OFFSETS, epochDayToDate, formatHijri, shiftHijriMonth, type HijriDate } from "@tazkeer/core/hijri/hijri";

/** The local adjustment follows the account when signed in (ADR 0015); every Hijri date on the site applies it. */
export const getHijriOffset = (): number => {
  const v = getSetting("hijriOffset");
  return v !== undefined && (HIJRI_OFFSETS as readonly number[]).includes(v) ? v : 0;
};

export function setHijriOffset(value: number) {
  if (!(HIJRI_OFFSETS as readonly number[]).includes(value)) return;
  setSetting("hijriOffset", value);
}

export const subscribeHijriOffset = subscribeSettings;

export const toHijri = (d: YMD): HijriDate | null => coreToHijri(d, getHijriOffset());
export const hijriMonth = (year: number, month: number) => coreHijriMonth(year, month, getHijriOffset());
