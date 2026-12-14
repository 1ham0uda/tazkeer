import type { Metadata } from "next";
import { seo, fillSeo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { Icon } from "@/components/Icon";
import { NamesSource } from "@/features/names/NamesSource";
import { findByPlain, loadName, loadNames, loadNamesManifest, namesAvailable, type QuranEvidence } from "@/features/names/content";
import { loadSurahList, surahHref } from "@/features/quran/content";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string; id: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  if (!namesAvailable()) return [];
  return locales.flatMap((locale) => loadNames().map((n) => ({ locale, id: String(n.id) })));
}

function find(id: string) {
  const n = Number(id);
  return Number.isInteger(n) && String(n) === id ? loadName(n) : undefined;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale) || !namesAvailable()) return {};
  const n = find(id);
  if (!n) return {};
  const s = getDictionary(locale).seo.name;
  return seo(locale, `/names/${n.id}`, fillSeo(s.title, { name: n.ar }), fillSeo(s.desc, { name: n.ar }));
}

// Ayah numbers are display annotations, kept outside the text (as in the reader).
const arNum = new Intl.NumberFormat("ar-EG", { useGrouping: false });

export default async function NamePage({ params }: { params: Params }) {
  const { locale, id } = await params;
  if (!isLocale(locale) || !namesAvailable()) notFound();
  const name = find(id);
  if (!name) notFound();
  const t = getDictionary(locale).names;
  const nf = new Intl.NumberFormat(locale);
  const surahs = loadSurahList();
  const names = loadNames();
  const idx = names.findIndex((n) => n.id === name.id);
  const prev = names[idx - 1];
  const next = names[idx + 1];
  const surahName = (s: number) => (locale === "ar" ? surahs[s - 1].ar : surahs[s - 1].tr);
  const refLabel = (q: QuranEvidence) =>
    q.a2
      ? t.ayahRange.replace("{surah}", surahName(q.s!)).replace("{from}", nf.format(q.a!)).replace("{to}", nf.format(q.a2))
      : t.ayahRef.replace("{surah}", surahName(q.s!)).replace("{ayah}", nf.format(q.a!));
  const related = name.related.map((r) => ({ label: r, target: findByPlain(r) }));

  return (
    <section className="section">
      <div className="container reader">
        <header className="chapter-header name-header">
          <p className="muted">
            <Link href={`/${locale}/names`}>
              <Icon name="arrow-start" size={16} /> {t.back}
            </Link>
          </p>
          <span className="name-num">{nf.format(name.id)}</span>
          <h1 className="name-title" lang="ar" dir="rtl">
            {name.ar}
          </h1>
          <p className="name-lead" lang="ar" dir="rtl">
            {name.meaning}
          </p>
        </header>
        {locale === "en" && <p className="callout">{t.arabicOnly}</p>}

        {name.quran.length > 0 && (
          <section className="name-section" aria-labelledby="n-quran">
            <h2 id="n-quran">{t.quran}</h2>
            <ul className="evidence-list">
              {name.quran.map((q, i) => (
                <li key={i} className="evidence">
                  {q.ayahs ? (
                    <>
                      <p className="quran-text evidence-ayah" lang="ar" dir="rtl">
                        {q.ayahs.map((a) => (
                          <Fragment key={a.n}>
                            <span>{a.text}</span>{"\u00A0"}<span className="ayah-num">{`﴿${arNum.format(a.n)}﴾`}</span>{" "}
                          </Fragment>
                        ))}
                      </p>
                      <p className="evidence-ref">
                        <Link href={surahHref(locale, q.s!, q.a ?? 1)}>
                          {refLabel(q)} <Icon name="arrow-end" size={15} />
                        </Link>
                      </p>
                    </>
                  ) : (
                    <p className="evidence-ref">
                      <span lang="ar" dir="rtl">
                        {q.ref}
                      </span>{" "}
                      <span className="muted">({t.refOnly})</span>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {name.hadith.length > 0 && (
          <section className="name-section" aria-labelledby="n-hadith">
            <h2 id="n-hadith">{t.hadith}</h2>
            <ul className="evidence-list">
              {name.hadith.map((h, i) => (
                <li key={i} className="evidence">
                  <p className="book-text" lang="ar" dir="rtl">
                    {h.text}
                  </p>
                  {h.ref && (
                    <p className="evidence-ref" lang="ar" dir="rtl">
                      {h.ref}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="name-section" aria-labelledby="n-explanation">
          <h2 id="n-explanation">{t.explanation}</h2>
          <p className="book-text explanation" lang="ar" dir="rtl">
            {name.explanation}
          </p>
          <p className="fine-print">{t.explanationNote}</p>
        </section>

        {name.statements.length > 0 && (
          <section className="name-section" aria-labelledby="n-statements">
            <h2 id="n-statements">{t.statements}</h2>
            <ul className="evidence-list">
              {name.statements.map((s, i) => (
                <li key={i} className="evidence">
                  <p className="book-text" lang="ar" dir="rtl">
                    {s}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {related.length > 0 && (
          <section className="name-section" aria-labelledby="n-related">
            <h2 id="n-related">{t.related}</h2>
            <ul className="related-names">
              {related.map((r) => (
                <li key={r.label}>
                  {r.target ? (
                    <Link href={`/${locale}/names/${r.target.id}`} lang="ar" dir="rtl">
                      {r.target.ar}
                    </Link>
                  ) : (
                    <span lang="ar" dir="rtl">
                      {r.label}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {(name.sources.length > 0 || name.book.page) && (
          <section className="name-section fine-print" aria-labelledby="n-sources">
            <h2 id="n-sources">{t.sources}</h2>
            <ul className="sources-list" lang="ar" dir="rtl">
              {name.sources.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
            {name.book.page && name.book.chapter && (
              <p>
                {t.bookRef.replace("{chapter}", name.book.chapter).replace("{page}", nf.format(name.book.page))}
                {name.book.url && (
                  <>
                    {" · "}
                    <a href={name.book.url} rel="noopener noreferrer">
                      {t.bookLink}
                    </a>
                  </>
                )}
              </p>
            )}
          </section>
        )}

        <nav className="surah-nav" aria-label={t.title}>
          {prev ? (
            <Link href={`/${locale}/names/${prev.id}`}>
              <Icon name="arrow-start" size={16} /> {t.prev}: <span lang="ar">{prev.ar}</span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/${locale}/names/${next.id}`}>
              {t.next}: <span lang="ar">{next.ar}</span> <Icon name="arrow-end" size={16} />
            </Link>
          ) : (
            <span />
          )}
        </nav>
        <NamesSource t={t} manifest={loadNamesManifest()} />
      </div>
    </section>
  );
}
