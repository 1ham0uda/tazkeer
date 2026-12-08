import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { AdhkarList } from "@/features/adhkar/AdhkarList";
import { AdhkarSource } from "@/features/adhkar/AdhkarSource";
import { MORNING_EVENING, adhkarAvailable, loadAdhkarManifest, loadCategories, loadCategory } from "@/features/adhkar/content";
import { countLabel } from "@/features/adhkar/labels";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string; id: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  if (!adhkarAvailable()) return [];
  return locales.flatMap((locale) => loadCategories().map((c) => ({ locale, id: String(c.id) })));
}

function find(id: string) {
  const n = Number(id);
  return Number.isInteger(n) && String(n) === id ? loadCategory(n) : undefined;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale) || !adhkarAvailable()) return {};
  const c = find(id);
  return c ? { title: locale === "ar" ? c.ar : c.en } : {};
}

export default async function AdhkarChapterPage({ params }: { params: Params }) {
  const { locale, id } = await params;
  if (!isLocale(locale) || !adhkarAvailable()) notFound();
  const c = find(id);
  if (!c) notFound();
  const t = getDictionary(locale);
  const nf = new Intl.NumberFormat(locale);

  return (
    <section className="section">
      <div className="container reader">
        <header className="chapter-header">
          <p className="muted">
            <Link href={`/${locale}/adhkar`}>
              <Icon name="arrow-start" size={16} /> {t.adhkar.back}
            </Link>
          </p>
          <h1 lang="ar" dir="rtl">
            {c.ar}
          </h1>
          {locale === "en" && <p className="chapter-en">{c.en}</p>}
          <p className="muted">{countLabel(t.adhkar, c.items.length, nf)}</p>
        </header>
        <AdhkarList
          category={c.id}
          items={c.items}
          morningEvening={c.id === MORNING_EVENING}
          locale={locale}
          t={t.adhkar}
          sessionNames={t.tracker.adhkarSession}
        />
        <AdhkarSource t={t.adhkar} manifest={loadAdhkarManifest()} locale={locale} />
      </div>
    </section>
  );
}
