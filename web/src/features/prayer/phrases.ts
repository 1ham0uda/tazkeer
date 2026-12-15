import { buildPhrases, type Phrase } from "@tazkeer/core/alerts/phrases";
import { hadithAvailable, loadBook, loadChapter } from "@/features/hadith/content";

/** The phrase of each prayer, cut from the published hadith edition (ADR 0027). Server only. */
export function prayerPhrases(): Phrase[] {
  if (!hadithAvailable()) return [];
  return buildPhrases((r) => {
    const book = loadBook(r.book);
    const h = loadChapter(r.book, r.chapter).find((x) => x.n === r.n);
    return book && h ? { ar: h.ar, en: h.en, bookAr: book.ar, bookEn: book.en } : null;
  });
}
