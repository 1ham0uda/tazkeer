import type { Metadata } from "next";
import { seo, fillSeo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { loadSurah, loadSurahList, quranAvailable, surahHref } from "@/features/quran/content";
import { loadNotes, loadNotesManifest, notesAvailable } from "@/features/quran/notes";
import { NotesSource } from "@/features/quran/NotesSource";
import { NotesToggles } from "@/features/quran/NotesToggles";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string; surah: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  if (!quranAvailable() || !notesAvailable()) return [];
  return locales.flatMap((locale) => Array.from({ length: 114 }, (_, i) => ({ locale, surah: String(i + 1) })));
}

function parse(surah: string) {
  const n = Number(surah);
  return Number.isInteger(n) && n >= 1 && n <= 114 && String(n) === surah ? n : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, surah } = await params;
  const n = parse(surah);
  if (!isLocale(locale) || !n || !notesAvailable()) return {};
  const info = loadSurahList()[n - 1];
  const s = getDictionary(locale).seo.tafsir;
  const v = { surah: locale === "ar" ? info.ar : info.tr };
  return seo(locale, `/quran/${n}/tafsir`, fillSeo(s.title, v), fillSeo(s.desc, v));
}

// Ayah numbers are display annotations, kept outside the text (as in the reader).
const arNum = new Intl.NumberFormat("ar-EG", { useGrouping: false });

export default async function TafsirPage({ params }: { params: Params }) {
  const { locale, surah } = await params;
  const n = parse(surah);
  if (!isLocale(locale) || !n || !quranAvailable() || !notesAvailable()) notFound();
  const t = getDictionary(locale).quran;
  const info = loadSurahList()[n - 1];
  const data = loadSurah(n);
  const notes = loadNotes(n);
  const num = new Intl.NumberFormat(locale);

  return (
    <section className="section">
      <div className="container reader">
        <header className="surah-header">
          <p className="muted">
            <Link href={surahHref(locale, n)}>
              <Icon name="arrow-start" size={16} /> {t.notes.backToSurah}
            </Link>
          </p>
          <h1 className="surah-title" lang="ar" dir="rtl">
            {t.surahAr} {info.ar}
          </h1>
          <p className="muted">{t.notes.title}</p>
          <NotesToggles locale={locale} labels={t.notes} />
        </header>

        <ol className="notes-page" data-tafsir={locale === "ar" ? "true" : "false"} data-translation={locale === "ar" ? "false" : "true"}>
          {data.ayahs.map((a, i) => {
            const note = notes[i];
            return (
              <li key={a.n} id={`t${n}-${a.n}`} className="note-ayah">
                <p className="note-head">
                  <Link href={`/${locale}/quran/page/${a.p}#a${n}-${a.n}`}>{t.notes.ayahLink.replace("{n}", num.format(a.n))}</Link>
                </p>
                <p className="quran-text note-text" lang="ar" dir="rtl">
                  {a.text} <span className="ayah-num">{`﴿${arNum.format(a.n)}﴾`}</span>
                </p>
                <div className="note-tafsir" lang="ar" dir="rtl">
                  <p className="note-label">{t.notes.tafsirLabel}</p>
                  <p>{note.tafsir}</p>
                </div>
                <div className="note-translation" lang="en" dir="ltr">
                  <p className="note-label">{t.notes.translationLabel}</p>
                  <p>{note.en}</p>
                  {note.fn && (
                    <details>
                      <summary>{t.notes.footnotes}</summary>
                      <p className="note-fn">{note.fn}</p>
                    </details>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        <NotesSource t={t} manifest={loadNotesManifest()} />
      </div>
    </section>
  );
}
