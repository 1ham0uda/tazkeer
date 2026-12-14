import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import { notFound } from "next/navigation";
import { Tasbih } from "@/features/tasbih/Tasbih";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const s = getDictionary(locale).seo.tasbih;
  return seo(locale, "/tasbih", s.title, s.desc);
}

export default async function TasbihPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).tasbih;
  return (
    <section className="section">
      <div className="container narrow">
        <h1>{t.title}</h1>
        <p className="lead">{t.lead}</p>
        <Tasbih t={t} locale={locale} />
      </div>
    </section>
  );
}
