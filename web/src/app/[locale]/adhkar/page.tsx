import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { AdhkarIndex } from "@/features/adhkar/AdhkarIndex";
import { AdhkarSource } from "@/features/adhkar/AdhkarSource";
import { countLabel } from "@/features/adhkar/labels";
import { FEATURED, adhkarAvailable, loadAdhkarManifest, loadCategories } from "@/features/adhkar/content";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || !adhkarAvailable()) return {};
  return { title: getDictionary(locale).adhkar.title };
}

export default async function AdhkarIndexPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale) || !adhkarAvailable()) notFound();
  const t = getDictionary(locale);
  const nf = new Intl.NumberFormat(locale);
  const categories = loadCategories();
  const featured = FEATURED.map((id) => categories.find((c) => c.id === id)!);

  return (
    <section className="section">
      <div className="container">
        <h1>{t.adhkar.title}</h1>
        <p className="lead">{t.adhkar.lead}</p>

        <h2 className="index-heading">{t.adhkar.featured}</h2>
        <ul className="featured-grid">
          {featured.map((c) => (
            <li key={c.id}>
              <Link href={`/${locale}/adhkar/${c.id}`} className="featured-card">
                <span className="featured-title" lang="ar" dir="rtl">
                  {c.ar}
                </span>
                {locale === "en" && <span className="chapter-en">{c.en}</span>}
                <span className="featured-meta">
                  {countLabel(t.adhkar, c.items.length, nf)}
                  <Icon name="arrow-end" size={16} />
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <h2 className="index-heading">{t.adhkar.allChapters}</h2>
        <AdhkarIndex
          locale={locale}
          labels={t.adhkar}
          entries={categories.map((c) => ({ id: c.id, ar: c.ar, en: c.en, count: countLabel(t.adhkar, c.items.length, nf) }))}
        />
        <AdhkarSource t={t.adhkar} manifest={loadAdhkarManifest()} locale={locale} />
      </div>
    </section>
  );
}
