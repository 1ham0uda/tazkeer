import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import { notFound } from "next/navigation";
import { QiblaTool } from "@/features/qibla/QiblaTool";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const s = getDictionary(locale).seo.qibla;
  return seo(locale, "/qibla", s.title, s.desc);
}

export default async function QiblaPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  return (
    <section className="section">
      <div className="container narrow">
        <h1>{t.qibla.title}</h1>
        <p className="lead">{t.qibla.lead}</p>
        <QiblaTool q={t.qibla} p={t.prayer} locale={locale} />
      </div>
    </section>
  );
}
