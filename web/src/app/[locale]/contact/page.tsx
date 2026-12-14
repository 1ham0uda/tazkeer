import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import { notFound } from "next/navigation";
import { ContactForm } from "@/features/contact/ContactForm";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const s = getDictionary(locale).seo.contact;
  // Opened from "Report an error" (?about=…&from=…): one page for Google, not one per link.
  const withQuery = Object.keys(await searchParams).length > 0;
  return seo(locale, "/contact", s.title, s.desc, { noindex: withQuery });
}

export default async function ContactPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).contact;
  return (
    <section className="section">
      <div className="container narrow">
        <h1>{t.title}</h1>
        <p className="lead">{t.lead}</p>
        <ContactForm locale={locale} t={t} />
      </div>
    </section>
  );
}
