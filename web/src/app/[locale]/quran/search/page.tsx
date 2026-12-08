import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { loadSurahList, quranAvailable } from "@/features/quran/content";
import { QuranSearch } from "@/features/quran/QuranSearch";
import { quranSearchAvailable } from "@/features/quran/search";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) && quranSearchAvailable() ? { title: getDictionary(locale).quran.search.title } : {};
}

export default async function QuranSearchPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale) || !quranAvailable() || !quranSearchAvailable()) notFound();
  const t = getDictionary(locale).quran;
  return (
    <section className="section">
      <div className="container reader">
        <p className="muted">
          <Link href={`/${locale}/quran`}>
            <Icon name="arrow-start" size={16} /> {t.title}
          </Link>
        </p>
        <h1>{t.search.title}</h1>
        <QuranSearch locale={locale} t={t.search} surahs={loadSurahList().map((s) => (locale === "ar" ? s.ar : s.tr))} />
        <p className="fine-print">
          <a href="https://tanzil.net" rel="noopener noreferrer" dir="ltr">
            tanzil.net
          </a>
        </p>
      </div>
    </section>
  );
}
