import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AudioSource } from "@/features/audio/AudioSource";
import { ResumeListening } from "@/features/audio/ResumeListening";
import { formatDuration } from "@/features/audio/model";
import { loadSurahList, quranAvailable } from "@/features/quran/content";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { loadAudioIndex, reciterSurahSeconds } from "@/server/audio";

type Params = Promise<{ locale: string }>;

// Reciters come from the server's audio index, which can change without a rebuild.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).audio.title } : {};
}

export default async function ListenPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale) || !quranAvailable()) notFound();
  const t = getDictionary(locale);
  const a = t.audio;
  const index = loadAudioIndex();
  const reciters = index?.reciters ?? [];
  const surahs = loadSurahList();
  const names = surahs.map((s) => (locale === "ar" ? s.ar : s.tr));
  const num = new Intl.NumberFormat(locale);

  return (
    <section className="section">
      <div className="container">
        <h1>{a.title}</h1>
        <p className="lead">{a.lead}</p>
        {reciters.length > 0 && <ResumeListening locale={locale} label={a.resume} template={a.resumeText} surahNames={names} />}

        <h2>{a.reciters}</h2>
        {reciters.length === 0 ? (
          <p>{a.empty}</p>
        ) : (
          <ul className="reciter-grid">
            {reciters.map((r) => {
              const secs = reciterSurahSeconds(r.id);
              const total = secs ? secs.reduce((x, y) => x + y, 0) : 0;
              return (
                <li key={r.id}>
                  <Link className="reciter-card" href={`/${locale}/listen/reciter/${r.id}`}>
                    <strong>{locale === "ar" ? r.nameAr : r.nameEn}</strong>
                    <span className="muted">{a.styles[r.style as keyof typeof a.styles] ?? r.style}</span>
                    {total > 0 && <span className="muted">{a.total.replace("{d}", formatDuration(total, locale))}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {reciters.length > 0 && (
          <>
            <h2>{a.surahs}</h2>
            <ul className="listen-surah-grid">
              {surahs.map((s) => (
                <li key={s.n}>
                  <Link href={`/${locale}/listen/surah/${s.n}`}>
                    <span className="listen-num">{num.format(s.n)}</span>
                    <span className={locale === "ar" ? "surah-name" : undefined}>{names[s.n - 1]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}

        {index && <AudioSource t={a} terms={index.source.terms} />}
      </div>
    </section>
  );
}
