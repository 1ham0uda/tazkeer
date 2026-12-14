import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NamesSource } from "@/features/names/NamesSource";
import { loadNames, loadNamesManifest, namesAvailable } from "@/features/names/content";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || !namesAvailable()) return {};
  const s = getDictionary(locale).seo.names;
  return seo(locale, "/names", s.title, s.desc);
}

export default async function NamesIndexPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale) || !namesAvailable()) notFound();
  const t = getDictionary(locale).names;
  const nf = new Intl.NumberFormat(locale);
  return (
    <section className="section">
      <div className="container">
        <h1>{t.title}</h1>
        <p className="lead">{t.lead}</p>
        {locale === "en" && <p className="callout">{t.arabicOnly}</p>}
        <ol className="names-grid">
          {loadNames().map((n) => (
            <li key={n.id}>
              <Link href={`/${locale}/names/${n.id}`} className="name-card">
                <span className="name-num">{nf.format(n.id)}</span>
                <span className="name-ar" lang="ar" dir="rtl">
                  {n.ar}
                </span>
                <span className="name-meaning" lang="ar" dir="rtl">
                  {n.meaning}
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <NamesSource t={t} manifest={loadNamesManifest()} />
      </div>
    </section>
  );
}
