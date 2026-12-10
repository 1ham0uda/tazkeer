// Listening (as on the website's /listen): carry on from the last ayah heard,
// then choose a reciter and a surah, or a surah and a reciter. A tab of its own.
import { formatDuration } from "@tazkeer/core/audio/model";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import { loadSurahList } from "@/content/quran";
import { AudioSourceNote, formatBytes } from "@/features/audio/AudioSource";
import { bytesOnPhone, useDownloads } from "@/features/audio/downloads";
import { lastListened, play } from "@/features/audio/player";
import { loadReciters, reciterName, recitersStore, useReciters } from "@/features/audio/reciters";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Button, Card, ListRow, Note, Screen, SearchField, Txt, PageHeader } from "@/lib/ui";
import { nameFilter } from "@tazkeer/core/audio/find";
import { SurahName } from "@/features/quran/SurahName";
import { GlanceRing } from "@/features/tracker/Glance";

export default function Listen() {
  const { t, locale } = usePrefs();
  const a = t.audio;
  const { list } = useReciters();
  const downloads = useDownloads();
  const [state, setState] = useState<"loading" | "ok" | "offline">(list.length ? "ok" : "loading");
  const surahs = loadSurahList();
  const nf = new Intl.NumberFormat(locale, { useGrouping: false });
  const name = (n: number) => (locale === "ar" ? surahs[n - 1].ar : surahs[n - 1].tr);
  const last = lastListened();
  const [query, setQuery] = useState("");
  const match = nameFilter(query);
  const shownReciters = match ? list.filter((r) => match([r.nameAr, r.nameEn])) : list;
  const shownSurahs = match ? surahs.filter((s) => match([s.ar, s.tr, s.en], s.n)) : surahs;
  const lastReciter = last ? list.find((r) => r.id === last.reciter) : undefined;

  useEffect(() => {
    // The list was not refreshed: no connection, so the saved list is shown.
    const before = recitersStore.get().at;
    void loadReciters({ fresh: true }).then(() => setState(recitersStore.get().at > before ? "ok" : "offline"));
  }, []);

  return (
    <Screen>
      <PageHeader trailing={<GlanceRing />} icon="headphones" title={a.title} lead={a.lead} />
      {state === "loading" && !list.length && <ActivityIndicator />}
      {state === "offline" && <Note>{t.app.audio.offline}</Note>}

      {last && lastReciter && (
        <Card>
          <Txt style={{ fontWeight: "700" }}>{a.resume}</Txt>
          <Txt tone="secondary">{fill(a.resumeText, { surah: name(last.surah), n: nf.format(last.ayah), reciter: reciterName(lastReciter, locale) })}</Txt>
          <Button kind="primary" icon="play" label={a.resume} onPress={() => void play({ surah: last.surah, ayah: last.ayah, reciter: last.reciter })} />
        </Card>
      )}

      {list.length === 0 && state !== "loading" ? (
        <Txt>{a.empty}</Txt>
      ) : (
        <>
          <SearchField value={query} onChange={setQuery} placeholder={a.searchPlaceholder} label={a.searchLabel} />
          {match && shownReciters.length === 0 && shownSurahs.length === 0 && <Txt tone="secondary">{a.searchNone}</Txt>}
          {shownReciters.length > 0 && <Txt size="large" accessibilityRole="header">{a.reciters}</Txt>}
          {shownReciters.length > 0 && <Card>
            {shownReciters.map((r, i) => {
              const total = r.surahSeconds?.reduce((x, y) => x + y, 0) ?? 0;
              const used = bytesOnPhone(downloads, r.id);
              const sub = [a.styles[r.style as keyof typeof a.styles] ?? r.style, total ? fill(a.total, { d: formatDuration(total, locale) }) : "", used ? fill(t.app.audio.downloads.used, { size: formatBytes(used, locale) }) : ""]
                .filter(Boolean)
                .join(" · ");
              return <ListRow key={r.id} first={i === 0} icon="headphones" title={reciterName(r, locale)} subtitle={sub} onPress={() => router.push({ pathname: "/listen/reciter", params: { id: r.id } })} />;
            })}
          </Card>}

          {shownSurahs.length > 0 && <Txt size="large" accessibilityRole="header">{a.surahs}</Txt>}
          {shownSurahs.length > 0 && <Card>
            {shownSurahs.map((s, i) => (
              <ListRow key={s.n} first={i === 0} number={nf.format(s.n)} title={<SurahName name={name(s.n)} />} onPress={() => router.push({ pathname: "/listen/surah", params: { n: String(s.n) } })} />
            ))}
          </Card>}
        </>
      )}
      <AudioSourceNote />
    </Screen>
  );
}
