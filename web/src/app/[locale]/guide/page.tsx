import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buildGuide } from "@tazkeer/core/guide/guide";
import { GuideBook } from "@/features/guide/GuideBook";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { seo } from "@/lib/seo";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const s = getDictionary(locale).seo.guide;
  return seo(locale, "/guide", s.title, s.desc);
}

/** Everything the website can do, step by step (docs/19_USER_GUIDE_PLAN.md). */
export default async function GuidePage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  return (
    <section className="section">
      <div className="container">
        <h1>{dict.guide.title}</h1>
        <p className="lead">{dict.guide.lead}</p>
        <GuideBook guide={buildGuide("web", dict, locale)} locale={locale} t={dict.guide} />
        <p>
          <Link href={`/${locale}/contact`}>{dict.guide.contact}</Link>
        </p>
      </div>
    </section>
  );
}
