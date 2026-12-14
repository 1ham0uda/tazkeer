import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { BookProgress } from "@/features/hadith/BookProgress";
import { HadithSource } from "@/features/hadith/HadithSource";
import { hadithAvailable, loadBooks, loadHadithManifest } from "@/features/hadith/content";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || !hadithAvailable()) return {};
  const s = getDictionary(locale).seo.hadith;
  return seo(locale, "/hadith", s.title, s.desc);
}

export default async function HadithIndexPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale) || !hadithAvailable()) notFound();
  const t = getDictionary(locale).hadith;
  const nf = new Intl.NumberFormat(locale);

  return (
    <section className="section">
      <div className="container">
        <h1>{t.title}</h1>
        <p className="lead">{t.lead}</p>
        <p>
          <Link className="button" href={`/${locale}/hadith/search`}>
            <Icon name="search" size={17} />
            {t.search.open}
          </Link>
        </p>
        <ul className="featured-grid book-grid">
          {loadBooks().map((b) => (
            <li key={b.slug}>
              <Link href={`/${locale}/hadith/${b.slug}`} className="featured-card">
                <span className="featured-title" lang="ar" dir="rtl">
                  {b.ar}
                </span>
                <span className="chapter-en">{locale === "ar" ? b.authorAr : `${b.en} · ${b.authorEn}`}</span>
                <span className="featured-meta">
                  {t.hadithCount.replace("{n}", nf.format(b.count))} · {t.chapterCount.replace("{n}", nf.format(b.chapters.length))}
                  <Icon name="arrow-end" size={16} />
                </span>
                <BookProgress slug={b.slug} total={b.count} template={t.progress} locale={locale} />
              </Link>
            </li>
          ))}
        </ul>
        <HadithSource t={t} manifest={loadHadithManifest()} />
      </div>
    </section>
  );
}
