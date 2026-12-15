// The phrase of each prayer (ADR 0027), cut from the checked hadith edition by
// scripts/build_mobile_packs.mjs. Shown unchanged, always with its book.
import type { Phrase } from "@tazkeer/core/alerts/phrases";

/* eslint-disable @typescript-eslint/no-require-imports */
const phrases = () => require("../../content/hadith/phrases.json") as Phrase[];

export function phraseFor(prayer: string, locale: "ar" | "en"): { text: string; book: string } | null {
  const p = phrases().find((x) => x.prayer === prayer);
  return p ? { text: p[locale], book: locale === "ar" ? p.bookAr : p.bookEn } : null;
}
