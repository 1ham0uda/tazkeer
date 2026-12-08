import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadSurahList, quranAvailable } from "@/features/quran/content";
import { TrackerDashboard } from "@/features/tracker/TrackerDashboard";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).tracker.title } : {};
}

export default async function TrackerPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const names = quranAvailable() ? loadSurahList().map((s) => (locale === "ar" ? s.ar : s.tr)) : [];
  return (
    <section className="section">
      <div className="container narrow">
        <h1>{dict.tracker.title}</h1>
        <p className="lead">{dict.tracker.lead}</p>
        <TrackerDashboard locale={locale} t={dict.tracker} prayerNames={dict.prayer.names} surahNames={names} />
      </div>
    </section>
  );
}
