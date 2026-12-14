import type { Metadata } from "next";
import { seo, fillSeo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AudioSource } from "@/features/audio/AudioSource";
import { PlayIconButton } from "@/features/audio/PlayIconButton";
import { formatDuration } from "@/features/audio/model";
import { loadSurahList, quranAvailable } from "@/features/quran/content";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { loadAudioIndex, reciterSurahSeconds } from "@/server/audio";

type Params = Promise<{ locale: string; n: string }>;

export const dynamic = "force-dynamic";

function parse(v: string) {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 114 && String(n) === v ? n : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, n } = await params;
  const s = parse(n);
  if (!isLocale(locale) || !s || !quranAvailable()) return {};
  const info = loadSurahList()[s - 1];
  const st = getDictionary(locale).seo.listenSurah;
  const v = { surah: locale === "ar" ? info.ar : info.tr };
  return seo(locale, `/listen/surah/${s}`, fillSeo(st.title, v), fillSeo(st.desc, v));
}

export default async function ListenSurahPage({ params }: { params: Params }) {
  const { locale, n } = await params;
  const s = parse(n);
  const index = loadAudioIndex();
  if (!isLocale(locale) || !s || !quranAvailable() || !index) notFound();
  const t = getDictionary(locale);
  const a = t.audio;
  const list = loadSurahList();
  const info = list[s - 1];
  const num = new Intl.NumberFormat(locale);
  const title = `${t.quran.surah} ${locale === "ar" ? info.ar : info.tr}`;

  return (
    <section className="section">
      <div className="container narrow">
        <p className="muted">
          <Link href={`/${locale}/listen`}>{a.title}</Link>
        </p>
        <h1 className={locale === "ar" ? "surah-title" : undefined}>{title}</h1>
        <p className="lead">
          {info.type === "Meccan" ? t.quran.meccan : t.quran.medinan} · {t.quran.ayahCount.replace("{n}", num.format(info.ayahs))}
        </p>
        <p className="muted">{a.surahLead}</p>
        <ul className="listen-list">
          {index.reciters.map((r) => {
            const secs = reciterSurahSeconds(r.id);
            const name = locale === "ar" ? r.nameAr : r.nameEn;
            return (
              <li key={r.id} className="listen-row">
                <span className="listen-row-main">
                  <Link href={`/${locale}/listen/reciter/${r.id}/${s}`}>{name}</Link>
                  <span className="muted">
                    {a.styles[r.style as keyof typeof a.styles] ?? r.style}
                    {secs && ` · ${formatDuration(secs[s - 1], locale)}`}
                  </span>
                </span>
                <PlayIconButton surah={s} reciter={r.id} playLabel={`${a.play}: ${name}`} pauseLabel={a.pause} />
              </li>
            );
          })}
        </ul>
        <nav className="surah-nav" aria-label={t.quran.surahNav}>
          {s > 1 ? <Link href={`/${locale}/listen/surah/${s - 1}`}>{a.prevSurah}</Link> : <span />}
          {s < 114 && <Link href={`/${locale}/listen/surah/${s + 1}`}>{a.nextSurah}</Link>}
        </nav>
        <AudioSource t={a} terms={index.source.terms} />
      </div>
    </section>
  );
}
