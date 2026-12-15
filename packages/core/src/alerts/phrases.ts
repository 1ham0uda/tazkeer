/**
 * The phrase shown with each prayer (owner's decision, ADR 0027). This file
 * holds only where each one is: the book and number in the hadith edition the
 * project already publishes (ADR 0009), and the plain letters the excerpt
 * begins and ends with. The text itself is cut from the edition's own files,
 * letter for letter, by `excerpt`; it is never typed here.
 */
import type { AlertPrayer } from "./plan";

/** `ar`/`en`: [first words, last words]. Arabic is compared without diacritics. */
export type PhraseRef = { prayer: AlertPrayer; book: string; chapter: number; n: number; ar: [string, string]; en: [string, string] };
export type Phrase = { prayer: AlertPrayer; book: string; chapter: number; n: number; bookAr: string; bookEn: string; ar: string; en: string };

export const phraseRefs: PhraseRef[] = [
  { prayer: "fajr", book: "ibnmajah", chapter: 36, n: 3683, ar: ["من صلى الصبح", "عز وجل"], en: ["Whoever offers the morning prayer", "Mighty and Sublime."] },
  // With the question it answers, up to the closing quotation mark.
  { prayer: "dhuhr", book: "bukhari", chapter: 78, n: 5742, ar: ["سألت النبي", 'الصلاة على وقتها "'], en: ["I asked the Prophet", "stated times.' \""] },
  { prayer: "asr", book: "bukhari", chapter: 9, n: 561, ar: ["من صلى البردين", "دخل الجنة"], en: ["Whoever prays the two cool prayers", "Paradise."] },
  // Whole: "until the stars cluster" belongs to the meaning.
  { prayer: "maghrib", book: "ibnmajah", chapter: 2, n: 423, ar: ["لا تزال أمتي", "تشتبك النجوم"], en: ["My Ummah will continue", "stars have come out."] },
  { prayer: "isha", book: "muslim", chapter: 5, n: 1386, ar: ["من صلى العشاء", "نصف الليل"], en: ["He who observed", "prayed up to midnight"] },
];

const MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ‌-‏]/;
const LETTER: Record<string, string> = { أ: "ا", إ: "ا", آ: "ا", ٱ: "ا", ى: "ي", ة: "ه" };

/** Plain letters for comparing, with each one's place in the original. */
function plain(text: string): { letters: string; at: number[] } {
  let letters = "";
  const at: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (MARKS.test(c)) continue;
    const space = /\s/.test(c);
    if (space && letters.endsWith(" ")) continue;
    letters += space ? " " : (LETTER[c] ?? c);
    at.push(i);
  }
  return { letters, at };
}

/**
 * The part of `text` from its first words to its last, exactly as stored
 * (only line breaks become spaces). Null when the words are not there.
 */
export function excerpt(text: string, [from, to]: [string, string]): string | null {
  const t = plain(text);
  const start = t.letters.indexOf(plain(from).letters);
  if (start < 0) return null;
  const end = t.letters.indexOf(plain(to).letters, start);
  if (end < 0) return null;
  let stop = t.at[end + plain(to).letters.length - 1] + 1;
  // Keep the diacritics of the last letter.
  while (stop < text.length && /[ً-ٰٟ]/.test(text[stop])) stop++;
  return text.slice(t.at[start], stop).replace(/\s*\n\s*/g, " ");
}

/** The phrases, cut from the edition; null for any that cannot be found, which then shows nothing. */
export function buildPhrases(find: (ref: PhraseRef) => { ar: string; en?: string | null; bookAr: string; bookEn: string } | null): Phrase[] {
  return phraseRefs.flatMap((r) => {
    const h = find(r);
    const ar = h && excerpt(h.ar, r.ar);
    const en = h?.en && excerpt(h.en, r.en);
    return h && ar && en ? [{ prayer: r.prayer, book: r.book, chapter: r.chapter, n: r.n, bookAr: h.bookAr, bookEn: h.bookEn, ar, en }] : [];
  });
}
