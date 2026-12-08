import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { QuranTextSize } from "@/features/quran/QuranTextSize";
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
  // Ayah numbers and juz labels are display annotations, kept outside the text.
  const arNum = new Intl.NumberFormat("ar-EG", { useGrouping: false });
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
          <h1 lang="ar" dir="rtl">
            {t.quran.surahAr} {info.ar}
          </h1>
          {locale === "en" && <p className="surah-en">{`${info.tr} · ${info.en}`}</p>}
          <p className="muted">
            {info.type === "Meccan" ? t.quran.meccan : t.quran.medinan} · {t.quran.ayahCount.replace("{n}", num.format(info.ayahs))}
            {data.ayahs[0].juzStart && ` · ${t.quran.juz.replace("{n}", num.format(data.ayahs[0].juzStart))}`}
          </p>
          <QuranTextSize smaller={t.quran.smaller} larger={t.quran.larger} label={t.quran.textSize} />
        </header>

        <div className="quran-page" lang="ar" dir="rtl">
          {data.bismillah && <p className="quran-text basmala">{data.bismillah}</p>}
          <p className="quran-text">
            {data.ayahs.map((a) => (
              <Fragment key={a.n}>
                {a.juzStart && a.n !== 1 && (
                  <span className="juz-mark" lang={locale}>
                    {t.quran.juz.replace("{n}", num.format(a.juzStart))}
                  </span>
                )}
                <span id={`a${a.n}`} className="ayah">
                  {a.text}
                </span>{" "}
                <span className="ayah-num" aria-label={t.quran.ayahLabel.replace("{n}", String(a.n))}>
                  {"﴿"}
                  {arNum.format(a.n)}
                  {"﴾"}
                </span>{" "}
              </Fragment>
            ))}
          </p>
        </div>

        <nav className="surah-nav" aria-label={t.quran.surahNav}>
          {prev ? (
            <Link href={`/${locale}/quran/${prev.n}`} rel="prev">
              {locale === "ar" ? "→" : "←"} {locale === "ar" ? prev.ar : prev.tr}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/${locale}/quran/${next.n}`} rel="next">
              {locale === "ar" ? next.ar : next.tr} {locale === "ar" ? "←" : "→"}
            </Link>
          )}
        </nav>

        <footer className="fine-print source-note">
          <p>
            {t.quran.source}{" "}
            <a href="https://tanzil.net" rel="noopener noreferrer" dir="ltr">
              tanzil.net
            </a>
            {" · "}
            {t.quran.version.replace("{version}", manifest.quran.edition.source_version)}
          </p>
          <p>{t.quran.fontNote.replace("{font}", manifest.font.version)}</p>
          <details>
            <summary>{t.quran.noticeTitle}</summary>
            <pre className="notice" dir="ltr" lang="en">
              {data.notice}
            </pre>
          </details>
        </footer>
      </div>
    </section>
  );
}
