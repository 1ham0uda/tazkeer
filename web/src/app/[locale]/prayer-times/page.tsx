import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { AFTER_PRAYER, adhkarAvailable } from "@/features/adhkar/content";
import { PrayerTimesTool } from "@/features/prayer/PrayerTimesTool";
import { DayStrip } from "@/features/tracker/DayStrip";
import { cityName, citiesByCountry, countryLabel } from "@/features/prayer/cityPages";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const s = getDictionary(locale).seo.prayer;
  return seo(locale, "/prayer-times", s.title, s.desc);
}

export default async function PrayerTimesPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  return (
    <section className="section">
      <div className="container narrow">
        <h1>{t.prayer.title}</h1>
        <p className="lead">{t.prayer.lead}</p>
        <PrayerTimesTool
          t={t.prayer}
          h={t.hijri}
          locale={locale}
          track={t.tracker}
          afterTimes={
            adhkarAvailable() && (
              <p className="adhkar-links">
                <Link href={`/${locale}/adhkar/${AFTER_PRAYER}`}>
                  {t.adhkar.afterPrayerLink} <Icon name="arrow-end" size={16} />
                </Link>
                <Link href={`/${locale}/adhkar/morning`}>
                  {t.adhkar.sessionTitle.morning} <Icon name="arrow-end" size={16} />
                </Link>
                <Link href={`/${locale}/adhkar/evening`}>
                  {t.adhkar.sessionTitle.evening} <Icon name="arrow-end" size={16} />
                </Link>
              </p>
            )
          }
        />
        <DayStrip locale={locale} labels={t.tracker.glance} />

        <section className="city-index" aria-labelledby="city-index-title">
          <h2 id="city-index-title">{t.prayer.city.citiesHeading}</h2>
          <p className="muted">{t.prayer.city.citiesLead}</p>
          {citiesByCountry().map((g) => (
            <div key={g.cc} className="city-index-country">
              <h3>
                <Link href={`/${locale}/prayer-times/country/${g.cc.toLowerCase()}`}>{countryLabel(g.cc, locale)}</Link>
              </h3>
              <ul className="city-links">
                {g.cities.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/${locale}/prayer-times/${c.slug}`}>{cityName(c, locale)}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </div>
    </section>
  );
}
