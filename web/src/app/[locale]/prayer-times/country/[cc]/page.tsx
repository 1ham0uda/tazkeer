import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatTime } from "@/features/prayer/calc";
import { cityName, cityTimes, citiesByCountry, countryLabel } from "@/features/prayer/cityPages";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { SITE, fillSeo, seo } from "@/lib/seo";

type Params = Promise<{ locale: string; cc: string }>;

export const revalidate = 1800;
export const dynamicParams = true;
export const generateStaticParams = () => [];

const COLUMNS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;

function load(locale: string, cc: string) {
  if (!isLocale(locale)) return null;
  const group = citiesByCountry().find((g) => g.cc.toLowerCase() === cc);
  return group ? { locale, group } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, cc } = await params;
  const r = load(locale, cc);
  if (!r) return {};
  const c = getDictionary(r.locale).prayer.city;
  const v = { country: countryLabel(r.group.cc, r.locale) };
  return seo(r.locale, `/prayer-times/country/${cc}`, fillSeo(c.seoCountryTitle, v), fillSeo(c.seoCountryDesc, v));
}

export default async function CountryPrayerTimesPage({ params }: { params: Params }) {
  const { locale: l, cc } = await params;
  const r = load(l, cc);
  if (!r) notFound();
  const locale = r.locale as Locale;
  const t = getDictionary(locale).prayer;
  const c = t.city;
  const country = countryLabel(r.group.cc, locale);
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: c.home, item: `${SITE}/${locale}` },
      { "@type": "ListItem", position: 2, name: t.title, item: `${SITE}/${locale}/prayer-times` },
      { "@type": "ListItem", position: 3, name: country },
    ],
  };
  return (
    <section className="section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <div className="container narrow city-times">
        <nav className="crumbs" aria-label={c.home}>
          <Link href={`/${locale}`}>{c.home}</Link> › <Link href={`/${locale}/prayer-times`}>{t.title}</Link>
        </nav>
        <h1>{fillSeo(c.countryH1, { country })}</h1>
        <p className="lead">{fillSeo(c.countryLead, { country })}</p>
        <div className="month-table-wrap">
          <table className="month-table">
            <thead>
              <tr>
                <th scope="col">{c.cityColumn}</th>
                {COLUMNS.map((k) => (
                  <th key={k} scope="col">
                    {t.names[k]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {r.group.cities.map((city) => {
                const { times } = cityTimes(city);
                return (
                  <tr key={city.slug}>
                    <th scope="row">
                      <Link href={`/${locale}/prayer-times/${city.slug}`}>{cityName(city, locale)}</Link>
                    </th>
                    {COLUMNS.map((k) => (
                      <td key={k}>{times[k] ? formatTime(times[k]!, city.tz, locale) : "—"}</td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
