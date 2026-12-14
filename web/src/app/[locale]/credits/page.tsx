import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { imageCredits } from "@/lib/images";
import Link from "next/link";
import type { ReactNode } from "react";
import { AdhkarSource } from "@/features/adhkar/AdhkarSource";
import { adhkarAvailable, loadAdhkarManifest } from "@/features/adhkar/content";
import { AudioSource } from "@/features/audio/AudioSource";
import { HadithSource } from "@/features/hadith/HadithSource";
import { hadithAvailable, loadHadithManifest } from "@/features/hadith/content";
import { NamesSource } from "@/features/names/NamesSource";
import { loadNamesManifest, namesAvailable } from "@/features/names/content";
import { NotesSource } from "@/features/quran/NotesSource";
import { SourceNote } from "@/features/quran/SourceNote";
import { loadManifest, loadSurah, quranAvailable } from "@/features/quran/content";
import { loadNotesManifest, notesAvailable } from "@/features/quran/notes";
import { quranSearchAvailable } from "@/features/quran/search";
import { loadAudioIndex } from "@/server/audio";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const s = getDictionary(locale).seo.credits;
  return seo(locale, "/credits", s.title, s.desc);
}

// The recitations section reads the server's audio index, which changes without a rebuild.
export const dynamic = "force-dynamic";

export default async function CreditsPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);

  return (
    <section className="section">
      <div className="container prose">
        <h1>{t.credits.title}</h1>
        <ContentSources locale={locale} t={t} />
        <h2>{t.credits.softwareHeading}</h2>
        <ul className="credit-list">
          {t.credits.software.map(([name, use, licence, url, licenceFile]) => (
            <li key={name}>
              <a href={url} dir="ltr" rel="noopener noreferrer">
                {name}
              </a>
              <dl>
                <div>
                  <dt>{use}</dt>
                  <dd dir="ltr">
                    {licence}
                    {licenceFile && (
                      <>
                        {" · "}
                        <a href={licenceFile} lang={locale}>
                          {t.credits.licenseText}
                        </a>
                      </>
                    )}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
        <h2>{t.credits.imagesHeading}</h2>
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

type Dict = ReturnType<typeof getDictionary>;

/** Every religious content source in one place, using each section's own source note. */
function ContentSources({ locale, t }: { locale: "ar" | "en"; t: Dict }) {
  const blocks: { key: string; title: string; href: string; note: ReactNode }[] = [];
  if (quranAvailable()) {
    blocks.push({
      key: "quran",
      title: t.nav.quran,
      href: `/${locale}/quran`,
      note: (
        <>
          <SourceNote t={t.quran} manifest={loadManifest()} notice={loadSurah(1).notice} />
          {quranSearchAvailable() && <p className="fine-print">{t.credits.searchIndex}</p>}
        </>
      ),
    });
  }
  if (quranAvailable() && notesAvailable())
    blocks.push({ key: "notes", title: t.quran.notes.open, href: `/${locale}/quran/1/tafsir`, note: <NotesSource t={t.quran} manifest={loadNotesManifest()} /> });
  const audio = loadAudioIndex();
  if (audio?.reciters.length) blocks.push({ key: "audio", title: t.nav.listen, href: `/${locale}/listen`, note: <AudioSource t={t.audio} terms={audio.source.terms} /> });
  if (adhkarAvailable()) blocks.push({ key: "adhkar", title: t.nav.adhkar, href: `/${locale}/adhkar`, note: <AdhkarSource t={t.adhkar} manifest={loadAdhkarManifest()} locale={locale} /> });
  if (hadithAvailable()) blocks.push({ key: "hadith", title: t.nav.hadith, href: `/${locale}/hadith`, note: <HadithSource t={t.hadith} manifest={loadHadithManifest()} /> });
  if (namesAvailable()) blocks.push({ key: "names", title: t.nav.names, href: `/${locale}/names`, note: <NamesSource t={t.names} manifest={loadNamesManifest()} /> });
  if (!blocks.length) return null;
  return (
    <>
      <h2>{t.credits.contentHeading}</h2>
      <p className="muted">{t.credits.contentIntro}</p>
      <div className="content-sources">
        {blocks.map((b) => (
          <section key={b.key} className="content-source" aria-labelledby={`src-${b.key}`}>
            <h3 id={`src-${b.key}`}>
              <Link href={b.href}>{b.title}</Link>
            </h3>
            {b.note}
          </section>
        ))}
      </div>
    </>
  );
}
