import type { Locale } from "./config";
import ar from "@tazkeer/core/i18n/ar.json";
import en from "@tazkeer/core/i18n/en.json";

export type Dictionary = typeof ar;

const dictionaries: Record<Locale, Dictionary> = { ar, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
