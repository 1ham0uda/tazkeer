import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { imageCredits } from "@/lib/images";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).credits.title };
}

export default async function CreditsPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);

  return (
    <section className="section">
      <div className="container prose">
        <h1>{t.credits.title}</h1>
        <p className="muted">{t.credits.intro}</p>
        <ul className="credit-list">
          {imageCredits.map((c) => (
            <li key={c.file}>
              {/* Titles and author names are kept as published on Commons. */}
              <a href={c.sourcePage} lang="en" dir="auto" rel="noopener noreferrer">
                {c.title}
              </a>
              <dl>
                <div>
                  <dt>{t.credits.by}</dt>
                  <dd dir="auto">{c.author}</dd>
                </div>
                <div>
                  <dt>{t.credits.license}</dt>
                  <dd>
                    <a href={c.licenseUrl} rel="license noopener noreferrer" dir="ltr">
                      {c.license}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>{t.credits.changes}</dt>
                  <dd>{t.credits.changesValue}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
