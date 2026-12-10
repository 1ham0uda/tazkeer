/**
 * Quran export types and Madani page grouping, shared by the website and the
 * app. The text is never changed here: ayahs are only grouped by page.
 */
export type SurahSummary = { n: number; ar: string; tr: string; en: string; ayahs: number; type: string };
export type Ayah = { n: number; g: number; p: number; text: string; juzStart?: number; sajda?: string };
export type SurahFile = { notice: string; edition: string; surah: number; bismillah: string | null; ayahs: Ayah[] };

/** One surah's part of a Madani page. */
export type PageSegment = { surah: number; bismillah: string | null; startsSurah: boolean; ayahs: Ayah[] };
export type QuranPage = { p: number; juz: number; segments: PageSegment[] };

export const PAGE_COUNT = 604;
export const SURAH_COUNT = 114;

/** Groups every ayah by its Madani page number, keeping the text untouched. */
export function buildPages(loadSurah: (n: number) => SurahFile): QuranPage[] {
  const pages: QuranPage[] = [];
  let juz = 1;
  for (let s = 1; s <= SURAH_COUNT; s++) {
    const file = loadSurah(s);
    for (const ayah of file.ayahs) {
      if (ayah.juzStart) juz = ayah.juzStart;
      let page = pages[ayah.p - 1];
      if (!page) page = pages[ayah.p - 1] = { p: ayah.p, juz, segments: [] };
      let seg = page.segments.at(-1);
      if (!seg || seg.surah !== s) {
        seg = { surah: s, bismillah: ayah.n === 1 ? file.bismillah : null, startsSurah: ayah.n === 1, ayahs: [] };
        page.segments.push(seg);
      }
      seg.ayahs.push(ayah);
    }
  }
  return pages;
}

/** First page of each juz, for the index. */
export function juzStartPages(pages: QuranPage[]): { juz: number; page: number }[] {
  const out: { juz: number; page: number }[] = [];
  for (const page of pages) for (const seg of page.segments) for (const a of seg.ayahs) if (a.juzStart) out.push({ juz: a.juzStart, page: page.p });
  return out;
}

/** Global ayah index (0-based, Mushaf order) for surah/ayah, and back. */
export function ayahStarts(surahs: Pick<SurahSummary, "ayahs">[]): number[] {
  const starts: number[] = [];
  let acc = 0;
  for (const s of surahs) {
    starts.push(acc);
    acc += s.ayahs;
  }
  return starts;
}

export function placeOf(starts: number[], i: number): { s: number; a: number } {
  let s = starts.length - 1;
  while (s > 0 && starts[s] > i) s--;
  return { s: s + 1, a: i - starts[s] + 1 };
}
