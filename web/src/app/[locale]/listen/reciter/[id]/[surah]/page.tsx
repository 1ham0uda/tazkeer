import { Icon } from "@/components/Icon";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AudioSource } from "@/features/audio/AudioSource";
import { ListenButton } from "@/features/audio/ListenButton";
import { formatDuration } from "@/features/audio/model";
import { AyahRun } from "@/features/quran/AyahRun";
import { QuranTextSize } from "@/features/quran/QuranTextSize";
import { ReaderTools } from "@/features/quran/ReaderTools";
import { SourceNote } from "@/features/quran/SourceNote";
import { loadManifest, loadSurah, loadSurahList, quranAvailable } from "@/features/quran/content";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { findReciter, loadAudioIndex, reciterSurahSeconds } from "@/server/audio";

type Params = Promise<{ locale: string; id: string; surah: string }>;

export const dynamic = "force-dynamic";

function parse(v: string) {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 114 && String(n) === v ? n : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, id, surah } = await params;
  const r = findReciter(id);
  const n = parse(surah);
  if (!isLocale(locale) || !r || !n || !quranAvailable()) return {};
  const info = loadSurahList()[n - 1];
  const t = getDictionary(locale);
  return { title: `${t.quran.surah} ${locale === "ar" ? info.ar : info.tr} — ${locale === "ar" ? r.nameAr : r.nameEn}` };
}

/** One surah with one reciter: the text, with the ayah being recited highlighted. */
export default async function ListenSurahWithReciter({ params }: { params: Params }) {
  const { locale, id, surah } = await params;
  const r = findReciter(id);
  const n = parse(surah);
  if (!isLocale(locale) || !r || !n || !quranAvailable()) notFound();
  const t = getDictionary(locale);
  const a = t.audio;
  const list = loadSurahList();
  const info = list[n - 1];
  const data = loadSurah(n);
  const secs = reciterSurahSeconds(r.id);
  const others = loadAudioIndex()!.reciters.filter((x) => x.id !== r.id);
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const num = new Intl.NumberFormat(locale);
  const sName = (s: (typeof list)[number]) => (locale === "ar" ? s.ar : s.tr);

  return (
    <section className="section">
      <div className="container reader">
        <header className="surah-header">
          <p className="muted">
            <Link href={`/${locale}/listen`}>{a.title}</Link>
            {" · "}
            <Link href={`/${locale}/listen/reciter/${r.id}`}>{name(r)}</Link>
          </p>
          <h1 className="surah-title" lang="ar" dir="rtl">
            {t.quran.surahAr} {info.ar}
          </h1>
          <p className="muted">
            {name(r)} · {t.quran.ayahCount.replace("{n}", num.format(info.ayahs))}
            {secs && ` · ${formatDuration(secs[n - 1], locale)}`}
          </p>
          <div className="form-actions surah-actions">
            <ListenButton surah={n} reciter={r.id} label={a.listenSurah} primary />
            <Link className="button" href={`/${locale}/listen/surah/${n}`}>
              {a.otherReciters}
            </Link>
          </div>
          <QuranTextSize smaller={t.quran.smaller} larger={t.quran.larger} label={t.quran.textSize} />
        </header>

        <div className="quran-page" lang="ar" dir="rtl">
          {data.bismillah && <p className="quran-text basmala">{data.bismillah}</p>}
          <AyahRun surah={n} ayahs={data.ayahs} locale={locale} t={t.quran} skipJuzOn={1} />
        </div>
        <ReaderTools locale={locale} labels={t.quran.reader} surahNames={{ [n]: sName(info) }} reciter={r.id} />

        <nav className="surah-nav" aria-label={t.quran.surahNav}>
          {n > 1 ? (
            <Link href={`/${locale}/listen/reciter/${r.id}/${n - 1}`} rel="prev">
              <Icon name="arrow-start" /> {sName(list[n - 2])}
            </Link>
          ) : (
            <span />
          )}
          {n < 114 && (
            <Link href={`/${locale}/listen/reciter/${r.id}/${n + 1}`} rel="next">
              {sName(list[n])} <Icon name="arrow-end" />
            </Link>
          )}
        </nav>

        {others.length > 0 && (
          <p className="muted">
            {a.otherReciters}:{" "}
            {others.map((o, i) => (
              <span key={o.id}>
                {i > 0 && " · "}
                <Link href={`/${locale}/listen/reciter/${o.id}/${n}`}>{name(o)}</Link>
              </span>
            ))}
          </p>
        )}
        <AudioSource t={a} terms={loadAudioIndex()!.source.terms} />
        <SourceNote t={t.quran} manifest={loadManifest()} notice={data.notice} />
      </div>
    </section>
  );
}
