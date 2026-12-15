import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import { UpcomingEvents } from "@/features/hijri/UpcomingEvents";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { images } from "@/lib/images";
import { adhkarAvailable, loadCategories, loadCategory, MORNING_EVENING } from "@/features/adhkar/content";
import { hadithAvailable, loadBook, loadChapter, loadHadithManifest } from "@/features/hadith/content";
import { loadNames, namesAvailable } from "@/features/names/content";
import { loadManifest, loadSurahList, quranAvailable } from "@/features/quran/content";
import { StoreButtons } from "@/features/home/StoreButtons";
import { widgetEnabled } from "@/features/admin/flags";
import { getFlags } from "@/server/flags";
import {
  AdhkarWidget,
  HadithWidget,
  HijriWidget,
  NamesWidget,
  PrayerWidget,
  QiblaWidget,
  QuranWidget,
  StatsStrip,
  type HadithCard,
  type HomeLabels,
  type Stat,
} from "@/features/home/Widgets";

const POOL_SIZE = 31;

/**
 * A month of short hadiths from Sahih al-Bukhari for the "hadith of the day":
 * the full text as published in the edition, spread across the book.
 */
function hadithPool(locale: string): { book: string; pool: HadithCard[] } | null {
  const book = loadBook("bukhari");
  if (!book) return null;
  const short: HadithCard[] = [];
  for (const c of book.chapters) {
    for (const h of loadChapter("bukhari", c.i)) {
      if (h.ar.length < 120 || h.ar.length > 380) continue;
      if (h.en && h.en.length > 480) continue;
      short.push(locale === "ar" ? { n: h.n, ar: h.ar } : { n: h.n, ar: h.ar, en: h.en, nr: h.nr });
    }
  }
  if (!short.length) return null;
  const step = short.length / Math.min(POOL_SIZE, short.length);
  const pool = Array.from({ length: Math.min(POOL_SIZE, short.length) }, (_, i) => short[Math.floor(i * step)]);
  return { book: locale === "ar" ? book.ar : book.en, pool };
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const s = getDictionary(locale).seo.home;
  return seo(locale, "", s.title, s.desc, { absolute: true });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const flags = await getFlags();
  const show = (feature: Parameters<typeof widgetEnabled>[1]) => widgetEnabled(flags, feature);

  const labels: HomeLabels = {
    w: t.home.widgets,
    open: t.home.open,
    titles: {
      prayer: t.features.prayer.title,
      qibla: t.features.qibla.title,
      quran: t.features.quran.title,
      adhkar: t.features.adhkar.title,
      hadith: t.features.hadith.title,
      names: t.features.names.title,
      hijri: t.features.hijri.title,
    },
    prayerNames: t.prayer.names,
    countdown: t.prayer.countdown,
    cardinals: [...t.qibla.cardinals],
    repeat: { once: t.adhkar.repeatOnce, twice: t.adhkar.repeatTwice, many: t.adhkar.repeat },
    months: [...t.hijri.months],
    hijriFormat: t.hijri.format,
  };

  const hasQuran = quranAvailable() && show("quran");
  const surahs = hasQuran ? loadSurahList().map((s) => ({ n: s.n, ar: s.ar, en: s.tr })) : [];
  const morningEvening = adhkarAvailable() && show("adhkar") ? loadCategory(MORNING_EVENING) : undefined;
  const dhikrs = (morningEvening?.items ?? []).filter((d) => d.ar.length <= 300).map((d) => ({ id: d.id, ar: d.ar, repeat: d.repeat }));
  const hadith = hadithAvailable() && show("hadith") ? hadithPool(locale) : null;
  const names = namesAvailable() && show("names") ? loadNames().map((n) => ({ id: n.id, ar: n.ar })) : [];

  const s = t.home.stats;
  const stats: Stat[] = [
    ...(hasQuran ? [{ value: 604, label: s.pages }, { value: surahs.length, label: s.surahs }, { value: loadManifest().quran.ayahCount, label: s.ayahs }] : []),
    ...(hadith ? [{ value: loadHadithManifest().hadith.hadithCount, label: s.hadith }] : []),
    ...(morningEvening ? [{ value: adhkarCount(), label: s.adhkar }] : []),
    ...(names.length ? [{ value: names.length, label: s.names }] : []),
  ];

  return (
    <>
      <section className="hero">
        {/* Decorative photo; credited on the credits page. */}
        <Image className="hero-image" src={images.hero} alt="" priority sizes="100vw" placeholder="blur" />
        <div className="hero-overlay" aria-hidden="true" />
        <div className="container hero-inner">
          <p className="eyebrow">{t.home.eyebrow}</p>
          <h1>{t.home.heading}</h1>
          <p className="lead">{t.home.lead}</p>
          <StoreButtons d={t.home.download} locale={locale} />
        </div>
      </section>

      {stats.length > 0 && (
        <section className="section-stats" aria-label={t.home.featuresHeading}>
          <div className="container">
            <StatsStrip stats={stats} locale={locale} />
          </div>
        </section>
      )}

      <section id="features" className="section" aria-labelledby="features-heading">
        <div className="container">
          <h2 id="features-heading">{t.home.featuresHeading}</h2>
          <p className="muted">
            {t.home.featuresNote} <Link href={`/${locale}/guide`}>{t.guide.title}</Link>
          </p>
          <ul className="widget-grid">
            {show("prayer") && <PrayerWidget t={labels} locale={locale} />}
            {show("qibla") && <QiblaWidget t={labels} locale={locale} />}
            <HijriWidget t={labels} locale={locale} />
            {surahs.length > 0 && <QuranWidget t={labels} locale={locale} surahs={surahs} />}
            {morningEvening && dhikrs.length > 0 && (
              <AdhkarWidget t={labels} locale={locale} chapter={morningEvening.ar} items={dhikrs} />
            )}
            {hadith && <HadithWidget t={labels} locale={locale} book={hadith.book} pool={hadith.pool} />}
            {names.length > 0 && <NamesWidget t={labels} locale={locale} names={names} />}
          </ul>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <UpcomingEvents h={t.hijri} locale={locale} limit={4} link />
        </div>
      </section>

      <section id="get-app" className="section get-app" aria-labelledby="get-app-heading">
        <div className="container get-app-inner">
          <div>
            <h2 id="get-app-heading">{t.home.download.title}</h2>
            <p className="lead">{t.home.download.lead}</p>
          </div>
          <StoreButtons d={t.home.download} locale={locale} />
        </div>
      </section>

      <section className="section section-subtle" aria-labelledby="principles-heading">
        <div className="container">
          <h2 id="principles-heading">{t.home.principlesHeading}</h2>
          <ul className="principles">
            <li>{t.home.principles.privacy}</li>
            <li>{t.home.principles.sources}</li>
            <li>{t.home.principles.offline}</li>
          </ul>
        </div>
      </section>
    </>
  );
}

function adhkarCount(): number {
  // Every dhikr across the chapters (the morning-and-evening chapter counted once).
  return adhkarAvailable() ? loadCategories().reduce((n, c) => n + c.items.length, 0) : 0;
}
