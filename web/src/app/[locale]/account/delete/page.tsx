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
  const s = getDictionary(locale).seo.accountDelete;
  return seo(locale, "/account/delete", s.title, s.desc);
}

/**
 * Public account-deletion instructions, reachable without the app or a login.
 * Linked from the Google Play Data safety form and the privacy page.
 */
export default async function AccountDeletePage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).accountDelete;
  return (
    <section className="section">
      <div className="container prose">
        <h1>{t.title}</h1>
        <p className="lead">{t.lead}</p>

        <h2>{t.appTitle}</h2>
        <ol>
          {t.appSteps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>

        <h2>{t.webTitle}</h2>
        <ol>
          {t.webSteps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p>
          <Link className="button button-primary" href={`/${locale}/account`}>
            {t.openAccount}
          </Link>
        </p>

        <h2>{t.whatTitle}</h2>
        <ul>
          {t.what.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>

        <h2>{t.helpTitle}</h2>
        <p>{t.help}</p>
        <p>
          <Link className="button" href={`/${locale}/contact`}>
            {t.contact}
          </Link>
        </p>
      </div>
    </section>
  );
}
