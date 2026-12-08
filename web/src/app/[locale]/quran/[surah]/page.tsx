import { Icon } from "@/components/Icon";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListenButton } from "@/features/audio/ListenButton";
import { AyahRun } from "@/features/quran/AyahRun";
import { QuranTextSize } from "@/features/quran/QuranTextSize";
import { ReaderTools } from "@/features/quran/ReaderTools";
import { SourceNote } from "@/features/quran/SourceNote";
import { notesAvailable } from "@/features/quran/notes";
import { loadManifest, loadSurah, loadSurahList, quranAvailable } from "@/features/quran/content";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string; surah: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  if (!quranAvailable()) return [];
  return locales.flatMap((locale) => Array.from({ length: 114 }, (_, i) => ({ locale, surah: String(i + 1) })));
}

function parse(surah: string) {
  const n = Number(surah);
  return Number.isInteger(n) && n >= 1 && n <= 114 && String(n) === surah ? n : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, surah } = await params;
  const n = parse(surah);
  if (!isLocale(locale) || !n || !quranAvailable()) return {};
  const info = loadSurahList()[n - 1];
  return { title: `${getDictionary(locale).quran.surah} ${locale === "ar" ? info.ar : info.tr}` };
}

export default async function SurahPage({ params }: { params: Params }) {
  const { locale, surah } = await params;
  const n = parse(surah);
  if (!isLocale(locale) || !n || !quranAvailable()) notFound();
  const t = getDictionary(locale);
  const list = loadSurahList();
  const info = list[n - 1];
  const data = loadSurah(n);
  const manifest = loadManifest();
  const num = new Intl.NumberFormat(locale);
  const prev = n > 1 ? list[n - 2] : null;
  const next = n < 114 ? list[n] : null;

  return (
    <section className="section">
      <div className="container reader">
        <header className="surah-header">
          <p className="muted">
            <Link href={`/${locale}/quran`}>{t.quran.title}</Link>
          </p>
          <h1 className="surah-title" lang="ar" dir="rtl">
            {t.quran.surahAr} {info.ar}
          </h1>
          {locale === "en" && <p className="surah-en">{`${info.tr} · ${info.en}`}</p>}
          <p className="muted">
            {info.type === "Meccan" ? t.quran.meccan : t.quran.medinan} · {t.quran.ayahCount.replace("{n}", num.format(info.ayahs))}
            {data.ayahs[0].juzStart && ` · ${t.quran.juz.replace("{n}", num.format(data.ayahs[0].juzStart))}`}
          </p>
          <div className="form-actions surah-actions">
            <ListenButton surah={n} label={t.quran.listenSurah} />
            <Link className="button" href={`/${locale}/quran/page/${data.ayahs[0].p}#a${n}-1`}>
              {t.quran.readAsPages}
            </Link>
            {notesAvailable() && (
              <Link className="button" href={`/${locale}/quran/${n}/tafsir`}>
                {t.quran.notes.open}
              </Link>
            )}
          </div>
          <QuranTextSize smaller={t.quran.smaller} larger={t.quran.larger} label={t.quran.textSize} />
        </header>

        <div className="quran-page" lang="ar" dir="rtl">
          {data.bismillah && <p className="quran-text basmala">{data.bismillah}</p>}
          <AyahRun surah={n} ayahs={data.ayahs} locale={locale} t={t.quran} skipJuzOn={1} />
        </div>
        <ReaderTools locale={locale} labels={t.quran.reader} surahNames={{ [n]: locale === "ar" ? info.ar : info.tr }} />

        <nav className="surah-nav" aria-label={t.quran.surahNav}>
          {prev ? (
            <Link href={`/${locale}/quran/${prev.n}`} rel="prev">
              <Icon name="arrow-start" /> {locale === "ar" ? prev.ar : prev.tr}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/${locale}/quran/${next.n}`} rel="next">
              {locale === "ar" ? next.ar : next.tr} <Icon name="arrow-end" />
            </Link>
          )}
        </nav>

        <SourceNote t={t.quran} manifest={manifest} notice={data.notice} />
      </div>
    </section>
  );
}
