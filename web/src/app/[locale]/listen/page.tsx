import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import { notFound } from "next/navigation";
import { AudioSource } from "@/features/audio/AudioSource";
import { ListenBrowser } from "@/features/audio/ListenBrowser";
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
  if (!isLocale(locale)) return {};
  const s = getDictionary(locale).seo.listen;
  return seo(locale, "/listen", s.title, s.desc);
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

  return (
    <section className="section">
      <div className="container">
        <h1>{a.title}</h1>
        <p className="lead">{a.lead}</p>
        {reciters.length > 0 && <ResumeListening locale={locale} label={a.resume} template={a.resumeText} surahNames={names} />}

        {reciters.length === 0 ? (
          <p>{a.empty}</p>
        ) : (
          <ListenBrowser
            locale={locale}
            labels={{ reciters: a.reciters, surahs: a.surahs, searchLabel: a.searchLabel, searchPlaceholder: a.searchPlaceholder, searchNone: a.searchNone }}
            reciters={reciters.map((r) => {
              const secs = reciterSurahSeconds(r.id);
              const total = secs ? secs.reduce((x, y) => x + y, 0) : 0;
              return {
                id: r.id,
                name: locale === "ar" ? r.nameAr : r.nameEn,
                names: [r.nameAr, r.nameEn],
                style: a.styles[r.style as keyof typeof a.styles] ?? r.style,
                total: total > 0 ? a.total.replace("{d}", formatDuration(total, locale)) : null,
              };
            })}
            surahs={surahs.map((s) => ({ n: s.n, name: names[s.n - 1], names: [s.ar, s.tr, s.en] }))}
          />
        )}

        {index && <AudioSource t={a} terms={index.source.terms} />}
      </div>
    </section>
  );
}
