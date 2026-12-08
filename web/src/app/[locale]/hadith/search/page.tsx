import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { HadithSearch } from "@/features/hadith/HadithSearch";
import { HadithSource } from "@/features/hadith/HadithSource";
import { hadithAvailable, loadBooks, loadHadithManifest } from "@/features/hadith/content";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || !hadithAvailable()) return {};
  return { title: getDictionary(locale).hadith.search.title };
}

export default async function HadithSearchPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale) || !hadithAvailable()) notFound();
  const t = getDictionary(locale).hadith;
  return (
    <section className="section">
      <div className="container reader">
        <p className="muted">
          <Link href={`/${locale}/hadith`}>
            <Icon name="arrow-start" size={16} /> {t.back}
          </Link>
        </p>
        <h1>{t.search.title}</h1>
        <HadithSearch locale={locale} t={t} books={loadBooks().map((b) => ({ slug: b.slug, title: locale === "ar" ? b.ar : b.en }))} />
        <HadithSource t={t} manifest={loadHadithManifest()} />
      </div>
    </section>
  );
}
