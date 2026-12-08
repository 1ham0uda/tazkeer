import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadSurahList, quranAvailable } from "@/features/quran/content";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || !quranAvailable()) return {};
  return { title: getDictionary(locale).quran.title };
}

export default async function QuranIndexPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale) || !quranAvailable()) notFound();
  const t = getDictionary(locale);
  const n = new Intl.NumberFormat(locale);
  const surahs = loadSurahList();

  return (
    <section className="section">
      <div className="container">
        <h1>{t.quran.title}</h1>
        <p className="lead">{t.quran.lead}</p>
        <ol className="surah-grid">
          {surahs.map((s) => (
            <li key={s.n}>
              <Link href={`/${locale}/quran/${s.n}`} className="surah-card">
                <span className="surah-num">{n.format(s.n)}</span>
                <span className="surah-names">
                  <span className="surah-ar" lang="ar" dir="rtl">
                    {s.ar}
                  </span>
                  {locale === "en" && (
                    <span className="surah-en">
                      {s.tr} · {s.en}
                    </span>
                  )}
                </span>
                <span className="surah-meta">
                  {s.type === "Meccan" ? t.quran.meccan : t.quran.medinan}
                  <br />
                  {t.quran.ayahCount.replace("{n}", n.format(s.ayahs))}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
