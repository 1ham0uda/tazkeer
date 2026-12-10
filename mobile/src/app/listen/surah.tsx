// One surah: choose a reciter (as on the website's /listen/surah/n).
import { formatDuration } from "@tazkeer/core/audio/model";
import { SURAH_COUNT } from "@tazkeer/core/quran/pages";
import { router, useLocalSearchParams } from "expo-router";
import { loadSurahList } from "@/content/quran";
import { AudioSourceNote } from "@/features/audio/AudioSource";
import { isDownloaded, useDownloads } from "@/features/audio/downloads";
import { play } from "@/features/audio/player";
import { reciterName, useReciters } from "@/features/audio/reciters";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, ListRow, Row, Screen, Txt, PageHeader } from "@/lib/ui";
import { SurahName } from "@/features/quran/SurahName";

export default function ListenSurah() {
  const params = useLocalSearchParams<{ n: string }>();
  const n = Math.min(SURAH_COUNT, Math.max(1, Number(params.n) || 1));
  const { t, locale } = usePrefs();
  const a = t.audio;
  const { list } = useReciters();
  const downloads = useDownloads();
  const info = loadSurahList()[n - 1];
  const nf = new Intl.NumberFormat(locale);
  const title = locale === "ar" ? `${t.quran.surahAr} ${info.ar}` : `${info.tr} · ${info.en}`;

  return (
    <Screen>
      <Back />
      <PageHeader
        icon="headphones"
        title={locale === "ar" ? <SurahName name={title} size={24} header /> : title}
        lead={fill(t.quran.ayahCount, { n: nf.format(info.ayahs) })}
      />
      <Row>
        <Button icon="book" label={a.withText} onPress={() => router.push({ pathname: "/quran/surah", params: { n: String(n) } })} />
      </Row>
      <Txt tone="secondary">{a.surahLead}</Txt>
      <Card>
        {list.map((r, i) => {
          const secs = r.surahSeconds?.[n - 1];
          const sub = [secs ? `${a.duration}: ${formatDuration(secs, locale)}` : "", isDownloaded(downloads, r.id, n) ? t.app.audio.downloads.onPhone : ""].filter(Boolean).join(" · ");
          return (
            <ListRow
              key={r.id}
              first={i === 0}
              icon="play"
              title={reciterName(r, locale)}
              subtitle={sub}
              onPress={() => {
                void play({ surah: n, reciter: r.id });
                router.push({ pathname: "/quran/surah", params: { n: String(n) } });
              }}
            />
          );
        })}
      </Card>
      <AudioSourceNote />
    </Screen>
  );
}
