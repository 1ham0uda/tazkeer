import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const s = getDictionary(locale).seo.privacy;
  return seo(locale, "/privacy", s.title, s.desc);
}

export default async function PrivacyPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const t = dict.privacy;
  return (
    <section className="section">
      <div className="container prose">
        <h1>{t.title}</h1>
        <p className="lead">{t.lead}</p>
        {t.sections.map(([heading, ...paras]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            {paras.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </section>
        ))}
        <p>
          <Link href={`/${locale}/account/delete`}>{dict.accountDelete.title}</Link>
        </p>
        <p className="fine-print">{t.updated}</p>
      </div>
    </section>
  );
}
