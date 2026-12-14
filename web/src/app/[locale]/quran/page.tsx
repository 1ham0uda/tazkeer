import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { GoToPage } from "@/features/quran/GoToPage";
import { quranSearchAvailable } from "@/features/quran/search";
import { PAGE_COUNT, juzStartPages, loadSurahList, quranAvailable, surahHref } from "@/features/quran/content";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || !quranAvailable()) return {};
  const s = getDictionary(locale).seo.quran;
  return seo(locale, "/quran", s.title, s.desc);
}

export default async function QuranIndexPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale) || !quranAvailable()) notFound();
  const t = getDictionary(locale);
  const n = new Intl.NumberFormat(locale);
  const surahs = loadSurahList();

  return (
    <section className="section">
      <div className="container">
        <h1>{t.quran.title}</h1>
        <p className="lead">{t.quran.lead}</p>
        <div className="quran-index-tools">
          <Link className="button button-primary" href={`/${locale}/quran/page/1`}>
            {t.quran.startReading}
          </Link>
          <GoToPage locale={locale} max={PAGE_COUNT} labels={t.quran.goTo} />
          {quranSearchAvailable() && (
            <Link className="button" href={`/${locale}/quran/search`}>
              <Icon name="search" size={17} />
              {t.quran.search.open}
            </Link>
          )}
        </div>
        <details className="juz-list">
          <summary>{t.quran.byJuz}</summary>
          <ol>
            {juzStartPages().map((j) => (
              <li key={j.juz}>
                <Link href={`/${locale}/quran/page/${j.page}`}>{t.quran.juz.replace("{n}", n.format(j.juz))}</Link>
              </li>
            ))}
          </ol>
        </details>
        <h2 className="index-heading">{t.quran.bySurah}</h2>
        <ol className="surah-grid">
          {surahs.map((s) => (
            <li key={s.n}>
              <Link href={surahHref(locale, s.n)} className="surah-card">
                <span className="surah-num">{n.format(s.n)}</span>
                <span className="surah-names">
                  <span className="surah-ar" lang="ar" dir="rtl">
                    {s.ar}
                  </span>
                  {locale === "en" && (
                    <span className="surah-en">
                      {s.tr} · {s.en}
                    </span>
                  )}
                </span>
                <span className="surah-meta">
                  {s.type === "Meccan" ? t.quran.meccan : t.quran.medinan}
                  <br />
                  {t.quran.ayahCount.replace("{n}", n.format(s.ayahs))}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
