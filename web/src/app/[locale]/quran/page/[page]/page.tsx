import type { Metadata } from "next";
import { seo, fillSeo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListenButton } from "@/features/audio/ListenButton";
import { AyahRun } from "@/features/quran/AyahRun";
import { MushafBook } from "@/features/quran/MushafBook";
import { ReaderTools } from "@/features/quran/ReaderTools";
import { PageReadToggle } from "@/features/tracker/PageReadToggle";
import { SourceNote } from "@/features/quran/SourceNote";
import { PAGE_COUNT, loadManifest, loadPage, loadSurah, loadSurahList, quranAvailable, surahHref } from "@/features/quran/content";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string; page: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  if (!quranAvailable()) return [];
  return locales.flatMap((locale) => Array.from({ length: PAGE_COUNT }, (_, i) => ({ locale, page: String(i + 1) })));
}

function parse(page: string) {
  const n = Number(page);
  return Number.isInteger(n) && n >= 1 && n <= PAGE_COUNT && String(n) === page ? n : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, page } = await params;
  const p = parse(page);
  if (!isLocale(locale) || !p || !quranAvailable()) return {};
  const s = getDictionary(locale).seo.quranPage;
  const nf = new Intl.NumberFormat(locale);
  const list = loadSurahList();
  const qp = loadPage(p);
  const name = (n: number) => (locale === "ar" ? list[n - 1].ar : list[n - 1].tr);
  const surahs = qp.segments
    .map((g) => `${name(g.surah)} ${nf.format(g.ayahs[0].n)}–${nf.format(g.ayahs[g.ayahs.length - 1].n)}`)
    .join(locale === "ar" ? "، " : ", ");
  const v = { surah: name(qp.segments[0].surah), n: nf.format(p), surahs, juz: nf.format(qp.juz) };
  return seo(locale, `/quran/page/${p}`, fillSeo(s.title, v), fillSeo(s.desc, v));
}

export default async function MushafPage({ params }: { params: Params }) {
  const { locale, page } = await params;
  const p = parse(page);
  if (!isLocale(locale) || !p || !quranAvailable()) notFound();
  const t = getDictionary(locale);
  const list = loadSurahList();
  const data = loadPage(p);
  const manifest = loadManifest();
  const num = new Intl.NumberFormat(locale);
  const name = (s: number) => (locale === "ar" ? list[s - 1].ar : list[s - 1].tr);
  // The facing page of an open Mushaf (odd on the right, even on the left), shown on wide screens.
  const partner = p % 2 === 1 ? p + 1 : p - 1;
  const bookPages = [p, partner].filter((x) => x >= 1 && x <= PAGE_COUNT).sort((a, b) => a - b);
  const names = Object.fromEntries(bookPages.flatMap((x) => loadPage(x).segments.map((seg) => [seg.surah, name(seg.surah)])));
  const firstSurah = data.segments[0].surah;

  const body = (n: number) => {
    const d = loadPage(n);
    return (
      <div className="quran-page mushaf-page mushaf-frame" lang="ar" dir="rtl">
        <div className="mushaf-body">
          <div className="mushaf-text">
            {d.segments.map((seg, i) => (
              <div key={seg.surah} className="page-segment">
                {seg.startsSurah && (
                  <h2 className="surah-banner">
                    {t.quran.surahAr} {list[seg.surah - 1].ar}
                  </h2>
                )}
                {seg.bismillah && <p className="quran-text basmala">{seg.bismillah}</p>}
                <AyahRun surah={seg.surah} ayahs={seg.ayahs} locale={locale} t={t.quran} skipJuzOn={i === 0 ? seg.ayahs[0].n : -1} />
              </div>
            ))}
          </div>
        </div>
        <p className="mushaf-page-no" aria-hidden="true">
          {num.format(n)}
        </p>
      </div>
    );
  };

  return (
    <section className="section mushaf-section">
      <div className="container reader reader-book">
        <header className="mushaf-head">
          <h1 className="mushaf-title">
            <Link href={`/${locale}/quran`}>{t.quran.title}</Link>
            <span aria-hidden="true"> · </span>
            {data.segments.map((seg) => (
              <Link key={seg.surah} href={surahHref(locale, seg.surah)} className="page-surah-link">
                {t.quran.surah} {name(seg.surah)}
              </Link>
            ))}
            <span className="muted">
              {" · "}
              {t.quran.juz.replace("{n}", num.format(data.juz))}
            </span>
          </h1>
          <ListenButton surah={firstSurah} ayah={data.segments[0].ayahs[0].n} label={t.quran.listenPage} />
        </header>

        <MushafBook
          page={p}
          total={PAGE_COUNT}
          numberLocale={locale}
          labels={{ next: t.quran.nextPage, prev: t.quran.prevPage, pageOf: t.quran.pageOf, nav: t.quran.pageNav }}
          pages={bookPages.map((n) => ({
            p: n,
            body: body(n),
            footer: <PageReadToggle page={n} label={t.tracker.pageRead} progress={t.tracker.pageReadProgress} />,
          }))}
        />
        <ReaderTools locale={locale} labels={t.quran.reader} audio={t.audio} surahNames={names} />
        <SourceNote t={t.quran} manifest={manifest} notice={loadSurah(firstSurah).notice} />
      </div>
    </section>
  );
}
