import { Icon } from "@/components/Icon";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListenButton } from "@/features/audio/ListenButton";
import { AyahRun } from "@/features/quran/AyahRun";
import { PageFlip } from "@/features/quran/PageFlip";
import { QuranTextSize } from "@/features/quran/QuranTextSize";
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
  const t = getDictionary(locale);
  return { title: `${t.quran.pageN.replace("{n}", new Intl.NumberFormat(locale).format(p))} — ${t.quran.title}` };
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
  const prev = p > 1 ? `/${locale}/quran/page/${p - 1}` : null;
  const next = p < PAGE_COUNT ? `/${locale}/quran/page/${p + 1}` : null;
  const name = (s: number) => (locale === "ar" ? list[s - 1].ar : list[s - 1].tr);
  const names = Object.fromEntries(data.segments.map((seg) => [seg.surah, name(seg.surah)]));
  const firstSurah = data.segments[0].surah;

  const pager = (
    <nav className="page-nav" aria-label={t.quran.pageNav} dir="ltr">
      {/* The Mushaf turns right to left: the next page sits on the left. */}
      {next ? (
        <Link href={next} rel="next" className="button">
          <Icon name="arrow-left" /> <span dir="auto">{t.quran.nextPage}</span>
        </Link>
      ) : (
        <span />
      )}
      <span className="page-nav-count" dir="auto">{t.quran.pageOf.replace("{n}", num.format(p)).replace("{total}", num.format(PAGE_COUNT))}</span>
      {prev ? (
        <Link href={prev} rel="prev" className="button">
          <span dir="auto">{t.quran.prevPage}</span> <Icon name="arrow-right" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );

  return (
    <section className="section">
      <div className="container reader">
        <header className="surah-header">
          <p className="muted">
            <Link href={`/${locale}/quran`}>{t.quran.title}</Link>
          </p>
          <h1>{t.quran.pageN.replace("{n}", num.format(p))}</h1>
          <p className="muted">
            {data.segments.map((seg) => (
              <Link key={seg.surah} href={surahHref(locale, seg.surah)} className="page-surah-link">
                {t.quran.surah} {name(seg.surah)}
              </Link>
            ))}
            {" · "}
            {t.quran.juz.replace("{n}", num.format(data.juz))}
          </p>
          <div className="form-actions surah-actions">
            <ListenButton surah={firstSurah} ayah={data.segments[0].ayahs[0].n} label={t.quran.listenPage} />
          </div>
          <QuranTextSize smaller={t.quran.smaller} larger={t.quran.larger} label={t.quran.textSize} />
        </header>

        {pager}

        <div className="quran-page mushaf-page mushaf-frame" lang="ar" dir="rtl">
          {data.segments.map((seg, i) => (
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
          <p className="mushaf-page-no" aria-hidden="true">
            {num.format(p)}
          </p>
        </div>

        <PageReadToggle page={p} label={t.tracker.pageRead} progress={t.tracker.pageReadProgress} />
        {pager}
        <PageFlip prev={prev} next={next} />
        <ReaderTools locale={locale} labels={t.quran.reader} surahNames={names} />
        <SourceNote t={t.quran} manifest={manifest} notice={loadSurah(firstSurah).notice} />
      </div>
    </section>
  );
}
