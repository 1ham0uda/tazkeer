import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChapterView } from "@/features/hadith/ChapterView";
import { hadithAvailable, loadBook, partCount, parsePositive } from "@/features/hadith/content";
import { isLocale } from "@/i18n/config";

type Params = Promise<{ locale: string; book: string; chapter: string; part: string }>;

// Rendered on request (35 MB of text is not prebuilt); chapter files are cached in memory.
export const dynamic = "force-dynamic";

function resolve(book: string, chapter: string, part: string) {
  const b = hadithAvailable() ? loadBook(book) : undefined;
  const i = parsePositive(chapter);
  const p = parsePositive(part);
  const c = b && i ? b.chapters.find((x) => x.i === i) : undefined;
  return b && c && p && p >= 2 && p <= partCount(c.count) ? { b, c, p } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, book, chapter, part } = await params;
  const r = isLocale(locale) ? resolve(book, chapter, part) : null;
  return r ? { title: `${r.c.ar} (${r.p}) — ${locale === "ar" ? r.b.ar : r.b.en}` } : {};
}

export default async function HadithChapterPartPage({ params }: { params: Params }) {
  const { locale, book, chapter, part } = await params;
  if (!isLocale(locale)) notFound();
  const r = resolve(book, chapter, part);
  if (!r) notFound();
  return <ChapterView locale={locale} book={r.b} chapter={r.c} part={r.p} />;
}
