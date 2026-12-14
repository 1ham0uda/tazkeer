import type { Metadata } from "next";
import { seo, fillSeo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { BookProgress } from "@/features/hadith/BookProgress";
import { GoToHadith } from "@/features/hadith/GoToHadith";
import { HadithSource } from "@/features/hadith/HadithSource";
import { hadithAvailable, loadBook, loadBooks, loadHadithManifest } from "@/features/hadith/content";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string; book: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  if (!hadithAvailable()) return [];
  return locales.flatMap((locale) => loadBooks().map((b) => ({ locale, book: b.slug })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, book } = await params;
  if (!isLocale(locale) || !hadithAvailable()) return {};
  const b = loadBook(book);
  if (!b) return {};
  const s = getDictionary(locale).seo.hadithBook;
  const nf = new Intl.NumberFormat(locale);
  const v = { book: locale === "ar" ? b.ar : b.en, count: nf.format(b.count), chapters: nf.format(b.chapters.length) };
  return seo(locale, `/hadith/${b.slug}`, fillSeo(s.title, v), fillSeo(s.desc, v));
}

export default async function HadithBookPage({ params }: { params: Params }) {
  const { locale, book } = await params;
  if (!isLocale(locale) || !hadithAvailable()) notFound();
  const b = loadBook(book);
  if (!b) notFound();
  const t = getDictionary(locale).hadith;
  const nf = new Intl.NumberFormat(locale);

  return (
    <section className="section">
      <div className="container">
        <header className="chapter-header">
          <p className="muted">
            <Link href={`/${locale}/hadith`}>
              <Icon name="arrow-start" size={16} /> {t.back}
            </Link>
          </p>
          <h1 lang="ar" dir="rtl">
            {b.ar}
          </h1>
          <p className="chapter-en">{locale === "ar" ? b.authorAr : `${b.en} · ${b.authorEn}`}</p>
          <p className="muted">
            {t.hadithCount.replace("{n}", nf.format(b.count))} · {t.chapterCount.replace("{n}", nf.format(b.chapters.length))}
          </p>
          <BookProgress slug={b.slug} total={b.count} template={t.progress} locale={locale} />
        </header>
        <div className="book-tools">
          <GoToHadith locale={locale} slug={b.slug} max={b.count} labels={{ goToLabel: t.goToLabel, goToButton: t.goToButton, goToInvalid: t.goToInvalid }} />
        </div>
        <h2 className="index-heading">{t.chapters}</h2>
        <ol className="chapter-list">
          {b.chapters.map((c) => (
            <li key={c.i}>
              <Link href={`/${locale}/hadith/${b.slug}/${c.i}`}>
                <span className="chapter-title">
                  <span lang="ar" dir="rtl">
                    {c.ar}
                  </span>
                  {locale === "en" && c.en && <span className="chapter-en">{c.en}</span>}
                </span>
                <span className="chapter-count">{t.range.replace("{first}", nf.format(c.first)).replace("{last}", nf.format(c.last))}</span>
              </Link>
            </li>
          ))}
        </ol>
        <HadithSource t={t} manifest={loadHadithManifest()} />
      </div>
    </section>
  );
}
