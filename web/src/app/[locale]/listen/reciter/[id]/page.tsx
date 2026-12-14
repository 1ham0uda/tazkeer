import type { Metadata } from "next";
import { seo, fillSeo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AudioSource } from "@/features/audio/AudioSource";
import { PlayIconButton } from "@/features/audio/PlayIconButton";
import { formatDuration, inRanges, AYAH_COUNTS, globalOf } from "@/features/audio/model";
import { loadSurahList, quranAvailable } from "@/features/quran/content";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { findReciter, loadAudioIndex, reciterSurahSeconds } from "@/server/audio";

type Params = Promise<{ locale: string; id: string }>;

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, id } = await params;
  const r = findReciter(id);
  if (!isLocale(locale) || !r) return {};
  const s = getDictionary(locale).seo.reciter;
  const v = { reciter: locale === "ar" ? r.nameAr : r.nameEn };
  return seo(locale, `/listen/reciter/${r.id}`, fillSeo(s.title, v), fillSeo(s.desc, v));
}

/** Ayahs of a surah that this reciter's copy lacks. */
const gapsIn = (missing: [number, number][], surah: number) => {
  let n = 0;
  for (let a = 1; a <= AYAH_COUNTS[surah - 1]; a++) if (inRanges(missing, globalOf(surah, a))) n++;
  return n;
};

export default async function ReciterPage({ params }: { params: Params }) {
  const { locale, id } = await params;
  const r = findReciter(id);
  if (!isLocale(locale) || !r || !quranAvailable()) notFound();
  const t = getDictionary(locale);
  const a = t.audio;
  const secs = reciterSurahSeconds(r.id);
  const surahs = loadSurahList();
  const num = new Intl.NumberFormat(locale);
  const name = locale === "ar" ? r.nameAr : r.nameEn;

  return (
    <section className="section">
      <div className="container narrow">
        <p className="muted">
          <Link href={`/${locale}/listen`}>{a.title}</Link>
        </p>
        <h1>{name}</h1>
        <p className="lead">
          {a.styles[r.style as keyof typeof a.styles] ?? r.style}
          {secs && ` · ${a.total.replace("{d}", formatDuration(secs.reduce((x, y) => x + y, 0), locale))}`}
        </p>
        <p className="muted">{a.reciterLead}</p>
        <ul className="listen-list">
          {surahs.map((s) => {
            const gaps = gapsIn(r.missing, s.n);
            return (
              <li key={s.n} className="listen-row">
                <span className="listen-num">{num.format(s.n)}</span>
                <span className="listen-row-main">
                  <Link href={`/${locale}/listen/reciter/${r.id}/${s.n}`}>
                    <span className={locale === "ar" ? "surah-name" : undefined}>
                      {t.quran.surah} {locale === "ar" ? s.ar : s.tr}
                    </span>
                  </Link>
                  <span className="muted">
                    {t.quran.ayahCount.replace("{n}", num.format(s.ayahs))}
                    {secs && ` · ${formatDuration(secs[s.n - 1], locale)}`}
                    {gaps > 0 && ` · ${a.missing.replace("{n}", num.format(gaps))}`}
                  </span>
                </span>
                <PlayIconButton surah={s.n} reciter={r.id} playLabel={`${a.play}: ${locale === "ar" ? s.ar : s.tr}`} pauseLabel={a.pause} />
              </li>
            );
          })}
        </ul>
        <AudioSource t={a} terms={loadAudioIndex()!.source.terms} />
      </div>
    </section>
  );
}
