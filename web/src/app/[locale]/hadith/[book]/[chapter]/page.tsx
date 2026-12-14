import type { Metadata } from "next";
import { seo, fillSeo } from "@/lib/seo";
import { notFound } from "next/navigation";
import { ChapterView } from "@/features/hadith/ChapterView";
import { hadithAvailable, loadBook, parsePositive } from "@/features/hadith/content";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";

type Params = Promise<{ locale: string; book: string; chapter: string }>;

// Rendered on request (35 MB of text is not prebuilt); chapter files are cached in memory.
export const dynamic = "force-dynamic";

function resolve(book: string, chapter: string) {
  const b = hadithAvailable() ? loadBook(book) : undefined;
  const i = parsePositive(chapter);
  const c = b && i ? b.chapters.find((x) => x.i === i) : undefined;
  return b && c ? { b, c } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, book, chapter } = await params;
  const r = isLocale(locale) ? resolve(book, chapter) : null;
  if (!r || !isLocale(locale)) return {};
  const s = getDictionary(locale).seo.hadithChapter;
  const nf = new Intl.NumberFormat(locale);
  const v = { chapter: locale === "ar" ? r.c.ar : r.c.en || r.c.ar, book: locale === "ar" ? r.b.ar : r.b.en, first: nf.format(r.c.first), last: nf.format(r.c.last) };
  return seo(locale, `/hadith/${r.b.slug}/${r.c.i}`, fillSeo(s.title, v), fillSeo(s.desc, v));
}

export default async function HadithChapterPage({ params }: { params: Params }) {
  const { locale, book, chapter } = await params;
  if (!isLocale(locale)) notFound();
  const r = resolve(book, chapter);
  if (!r) notFound();
  return <ChapterView locale={locale} book={r.b} chapter={r.c} part={1} />;
}
