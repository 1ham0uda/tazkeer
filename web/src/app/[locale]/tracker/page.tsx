import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import { notFound } from "next/navigation";
import { hadithAvailable, loadBooks } from "@/features/hadith/content";
import { loadSurahList, quranAvailable } from "@/features/quran/content";
import { TrackerDashboard } from "@/features/tracker/TrackerDashboard";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const s = getDictionary(locale).seo.tracker;
  return seo(locale, "/tracker", s.title, s.desc);
}

export default async function TrackerPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const books = hadithAvailable() ? loadBooks().map((b) => ({ slug: b.slug, title: locale === "ar" ? b.ar : b.en, count: b.count })) : [];
  const names = quranAvailable() ? loadSurahList().map((s) => (locale === "ar" ? s.ar : s.tr)) : [];
  return (
    <section className="section">
      <div className="container tracker-page">
        <h1>{dict.tracker.title}</h1>
        <p className="lead">{dict.tracker.lead}</p>
        <TrackerDashboard locale={locale} t={dict.tracker} prayerNames={dict.prayer.names} surahNames={names} books={books} />
      </div>
    </section>
  );
}
