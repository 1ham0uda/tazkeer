import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadBooks, hadithAvailable } from "@/features/hadith/content";
import { loadSurahList, quranAvailable } from "@/features/quran/content";
import { SiteSearch } from "@/features/search/SiteSearch";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).siteSearch.title } : {};
}

export default async function SearchPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const surahs = quranAvailable() ? loadSurahList().map((s) => (locale === "ar" ? s.ar : s.tr)) : [];
  const books = hadithAvailable() ? Object.fromEntries(loadBooks().map((b) => [b.slug, locale === "ar" ? b.ar : b.en])) : {};
  return (
    <section className="section">
      <div className="container narrow">
        <h1>{t.siteSearch.title}</h1>
        <p className="lead">{t.siteSearch.lead}</p>
        <SiteSearch
          locale={locale}
          t={t.siteSearch}
          sections={{ quran: t.nav.quran, hadith: t.nav.hadith, adhkar: t.nav.adhkar, names: t.nav.names }}
          surahs={surahs}
          books={books}
          ayahRef={t.quran.search.ayahRef}
        />
      </div>
    </section>
  );
}
