import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { AdhkarIndex } from "@/features/adhkar/AdhkarIndex";
import { AdhkarSource } from "@/features/adhkar/AdhkarSource";
import { countLabel } from "@/features/adhkar/labels";
import { FEATURED_AFTER_SESSIONS, MORNING_EVENING, SESSIONS, adhkarAvailable, loadAdhkarManifest, loadCategories } from "@/features/adhkar/content";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || !adhkarAvailable()) return {};
  const s = getDictionary(locale).seo.adhkar;
  return seo(locale, "/adhkar", s.title, s.desc);
}

export default async function AdhkarIndexPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale) || !adhkarAvailable()) notFound();
  const t = getDictionary(locale);
  const nf = new Intl.NumberFormat(locale);
  const categories = loadCategories();
  const featured = FEATURED_AFTER_SESSIONS.map((id) => categories.find((c) => c.id === id)!);
  const sessionChapter = categories.find((c) => c.id === MORNING_EVENING)!;
  const sessionCount = countLabel(t.adhkar, sessionChapter.items.length, nf);
  // The source's single morning-and-evening chapter is listed as two pages.
  const entries = categories.flatMap((c) =>
    c.id === MORNING_EVENING
      ? SESSIONS.map((s) => ({ id: s, ar: getDictionary("ar").adhkar.sessionTitle[s], en: getDictionary("en").adhkar.sessionTitle[s], count: sessionCount }))
      : [{ id: String(c.id), ar: c.ar, en: c.en, count: countLabel(t.adhkar, c.items.length, nf) }],
  );

  return (
    <section className="section">
      <div className="container">
        <h1>{t.adhkar.title}</h1>
        <p className="lead">{t.adhkar.lead}</p>

        <h2 className="index-heading">{t.adhkar.featured}</h2>
        <ul className="featured-grid">
          {SESSIONS.map((s) => (
            <li key={s}>
              <Link href={`/${locale}/adhkar/${s}`} className={`featured-card session-card is-${s}`}>
                <span className="session-icon" aria-hidden="true">
                  <Icon name={s === "morning" ? "sun" : "moon"} size={24} />
                </span>
                <span className="featured-title">{t.adhkar.sessionTitle[s]}</span>
                <span className="featured-meta">
                  {sessionCount}
                  <Icon name="arrow-end" size={16} />
                </span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={`/${locale}/tasbih`} className="featured-card session-card">
              <span className="session-icon" aria-hidden="true">
                <Icon name="beads" size={24} />
              </span>
              <span className="featured-title">{t.tasbih.title}</span>
              <span className="featured-meta">
                {t.tasbih.open}
                <Icon name="arrow-end" size={16} />
              </span>
            </Link>
          </li>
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
          entries={entries}
        />
        <AdhkarSource t={t.adhkar} manifest={loadAdhkarManifest()} locale={locale} />
      </div>
    </section>
  );
}
