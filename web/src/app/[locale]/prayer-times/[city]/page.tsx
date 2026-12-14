import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatHijri, toHijri } from "@tazkeer/core/hijri/hijri";
import { prayerKeys } from "@/features/prayer/methods";
import { formatTime } from "@/features/prayer/calc";
import { cityName, citySettings, cityTimes, countryLabel, findPrayerCity, prayerCities } from "@/features/prayer/cityPages";
import { MakeMyCity } from "@/features/prayer/MakeMyCity";
import { compassPoint, distanceToKaabaKm, qiblaBearing } from "@/features/qibla/qibla";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { SITE, fillSeo, seo } from "@/lib/seo";

type Params = Promise<{ locale: string; city: string }>;

// Times are for "today" in the city's time zone: the page is rebuilt every half hour.
export const revalidate = 1800;
export const dynamicParams = true;
export const generateStaticParams = () => [];

const dash = "—";

function load(locale: string, slug: string) {
  if (!isLocale(locale)) return null;
  const city = findPrayerCity(slug);
  return city ? { locale, city } : null;
}

const ymdDate = (y: { year: number; month: number; day: number }) => new Date(Date.UTC(y.year, y.month - 1, y.day, 12));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, city: slug } = await params;
  const r = load(locale, slug);
  if (!r) return {};
  const t = getDictionary(r.locale).prayer.city;
  const { today, times } = cityTimes(r.city);
  const at = (k: keyof typeof times) => (times[k] ? formatTime(times[k]!, r.city.tz, r.locale) : dash);
  const v = {
    city: cityName(r.city, r.locale),
    date: new Intl.DateTimeFormat(r.locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(ymdDate(today)),
    fajr: at("fajr"),
    dhuhr: at("dhuhr"),
    asr: at("asr"),
    maghrib: at("maghrib"),
    isha: at("isha"),
  };
  return seo(r.locale, `/prayer-times/${r.city.slug}`, fillSeo(t.seoCityTitle, v), fillSeo(t.seoCityDesc, v));
}

export default async function CityPrayerTimesPage({ params }: { params: Params }) {
  const { locale: l, city: slug } = await params;
  const r = load(l, slug);
  if (!r) notFound();
  const { locale, city } = r as { locale: Locale; city: NonNullable<ReturnType<typeof findPrayerCity>> };
  const dict = getDictionary(locale);
  const t = dict.prayer;
  const c = t.city;
  const name = cityName(city, locale);
  const country = countryLabel(city.cc, locale);
  const { today, times, month } = cityTimes(city);
  const settings = citySettings(city);
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const two = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  const time = (d: Date | null) => (d ? formatTime(d, city.tz, locale) : dash);
  const fullDate = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(ymdDate(today));
  const hijri = toHijri(today, 0);
  const monthName = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(ymdDate(today));
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const bearing = qiblaBearing(city.lat, city.lon);
  const km = distanceToKaabaKm(city.lat, city.lon);
  const others = prayerCities.filter((x) => x.cc === city.cc && x.slug !== city.slug);
  const columns = prayerKeys;

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: c.home, item: `${SITE}/${locale}` },
      { "@type": "ListItem", position: 2, name: t.title, item: `${SITE}/${locale}/prayer-times` },
      { "@type": "ListItem", position: 3, name: country, item: `${SITE}/${locale}/prayer-times/country/${city.cc.toLowerCase()}` },
      { "@type": "ListItem", position: 4, name },
    ],
  };

  return (
    <section className="section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <div className="container narrow city-times">
        <nav className="crumbs" aria-label={c.home}>
          <Link href={`/${locale}`}>{c.home}</Link> › <Link href={`/${locale}/prayer-times`}>{t.title}</Link> ›{" "}
          <Link href={`/${locale}/prayer-times/country/${city.cc.toLowerCase()}`}>{country}</Link>
        </nav>
        <h1>{fillSeo(c.h1, { city: name })}</h1>
        <p className="lead">{fillSeo(c.lead, { city: name, country })}</p>
        <p className="city-date">
          {fullDate}
          {hijri && <> · {formatHijri(hijri, dict.hijri.months, dict.hijri.format, locale)}</>}
        </p>

        <h2>{c.todayTitle}</h2>
        <ol className="times-list">
          {prayerKeys.map((k) => (
            <li key={k} className={k === "sunrise" ? "is-sunrise" : undefined}>
              <span className="time-name">{t.names[k]}</span>
              <span className="time-value">{time(times[k])}</span>
            </li>
          ))}
        </ol>
        <p className="city-make">
          <MakeMyCity city={city} name={name} label={fillSeo(c.makeMine, { city: name })} locale={locale} />
        </p>

        <h2>{fillSeo(c.monthTitle, { city: name, month: monthName })}</h2>
        <div className="month-table-wrap">
          <table className="month-table">
            <thead>
              <tr>
                <th scope="col">{c.day}</th>
                {columns.map((k) => (
                  <th key={k} scope="col">
                    {t.names[k]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {month.map(({ ymd, times: day }) => (
                <tr key={ymd.day} className={ymd.day === today.day ? "is-today" : undefined}>
                  <th scope="row">
                    {weekday.format(ymdDate(ymd))} {two.format(ymd.day)}
                  </th>
                  {columns.map((k) => (
                    <td key={k}>{time(day[k])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2>{fillSeo(c.qiblaTitle, { city: name })}</h2>
        <p>
          {fillSeo(c.qiblaText, { city: name, deg: nf.format(bearing), point: dict.qibla.points[compassPoint(bearing)], km: nf.format(km) })}{" "}
          <Link href={`/${locale}/qibla`}>{c.qiblaLink}</Link>
        </p>

        <p className="fine-print">
          {fillSeo(c.method, { method: t.methods[settings.method], madhab: c.madhabs[settings.madhab], tz: city.tz })}
        </p>

        {others.length > 0 && (
          <>
            <h2>{fillSeo(c.otherCities, { country })}</h2>
            <ul className="city-links">
              {others.map((o) => (
                <li key={o.slug}>
                  <Link href={`/${locale}/prayer-times/${o.slug}`}>{cityName(o, locale)}</Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
