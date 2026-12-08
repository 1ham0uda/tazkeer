import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Tasbih } from "@/features/tasbih/Tasbih";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).tasbih.title } : {};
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
