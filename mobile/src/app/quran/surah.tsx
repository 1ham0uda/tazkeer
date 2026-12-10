// One surah, read continuously (as on the website's surah page): header with
// Meccan/Medinan, ayah count and juz, the text verbatim with tap-for-ayah,
// links to the page reader and the surah's tafsir, listening with the ayah
// being recited tinted, and surah navigation.
import { useKeepAwake } from "expo-keep-awake";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SURAH_COUNT } from "@tazkeer/core/quran/pages";
import { loadSurah, loadSurahList } from "@/content/quran";
import { play, useFollow, usePlaying } from "@/features/audio/player";
import { AyahRun } from "@/features/quran/AyahRun";
import { AyahSheet, type Selected } from "@/features/quran/AyahSheet";
import { QURAN_FONT } from "@/features/quran/font";
import { TEXT_SIZES, readerPrefs, saveLastPlace } from "@/features/quran/reading";
import { QuranSourceNote } from "@/features/quran/SourceNotes";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, IconButton, Row, Screen, Txt } from "@/lib/ui";

export default function SurahView() {
  // The screen stays on while reading (a phone-only addition).
  useKeepAwake();
  const params = useLocalSearchParams<{ n: string }>();
  const n = Math.min(SURAH_COUNT, Math.max(1, Number(params.n) || 1));
  const { t, locale, colors } = usePrefs();
  const q = t.quran;
  const nf = new Intl.NumberFormat(locale);
  const prefs = readerPrefs.use();
  const size = TEXT_SIZES[prefs.size];
  const list = loadSurahList();
  const info = list[n - 1];
  const data = loadSurah(n);
  const [selected, setSelected] = useState<Selected | null>(null);
  const playing = usePlaying();
  const follow = useFollow();
  // When the recitation heard on this surah goes on to the next one, follow it (as the website does).
  const heardHere = useRef(false);
  useEffect(() => {
    if (!playing) return;
    if (playing.s === n) heardHere.current = true;
    else if (heardHere.current && follow) {
      heardHere.current = false;
      router.replace({ pathname: "/quran/surah", params: { n: String(playing.s) } });
    }
  }, [playing, n, follow]);
  const prev = n > 1 ? list[n - 2] : null;
  const next = n < SURAH_COUNT ? list[n] : null;
  const name = (i: number) => (locale === "ar" ? list[i - 1].ar : list[i - 1].tr);
  const surahLabel = (i: number) => (locale === "ar" ? `${q.surahAr} ${list[i - 1].ar}` : list[i - 1].tr);
  const go = (i: number) => router.replace({ pathname: "/quran/surah", params: { n: String(i) } });

  return (
    <Screen>
      <Back />
      <Text style={{ fontFamily: QURAN_FONT, fontSize: 32, lineHeight: 56, color: colors.textPrimary, textAlign: "center" }} accessibilityRole="header">
        {`${q.surahAr} ${info.ar}`}
      </Text>
      {locale === "en" && <Txt style={styles.center}>{`${info.tr} · ${info.en}`}</Txt>}
      <Txt tone="secondary" style={styles.center}>
        {`${info.type === "Meccan" ? q.meccan : q.medinan} · ${fill(q.ayahCount, { n: nf.format(info.ayahs) })}${data.ayahs[0].juzStart ? ` · ${fill(q.juz, { n: nf.format(data.ayahs[0].juzStart) })}` : ""}`}
      </Txt>
      <Row>
        <Button kind="primary" icon="headphones" label={t.audio.listenSurah} onPress={() => void play({ surah: n })} />
        <Button icon="book" label={q.readAsPages} onPress={() => router.push({ pathname: "/quran/read", params: { page: String(data.ayahs[0].p), s: String(n), a: "1" } })} />
        <Button label={q.notes.open} onPress={() => router.push({ pathname: "/quran/tafsir", params: { n: String(n) } })} />
      </Row>
      <View style={styles.sizeRow}>
        <Txt tone="secondary" size="small" style={{ flex: 1 }}>{q.textSize}</Txt>
        <IconButton icon="minus" label={q.smaller} disabled={prefs.size === 0} onPress={() => readerPrefs.set({ ...prefs, size: prefs.size - 1 })} />
        <IconButton icon="plus" label={q.larger} disabled={prefs.size === TEXT_SIZES.length - 1} onPress={() => readerPrefs.set({ ...prefs, size: prefs.size + 1 })} />
      </View>

      <View style={{ direction: "rtl", gap: 10 }}>
        {data.bismillah && (
          <Text style={{ fontFamily: QURAN_FONT, fontSize: size, lineHeight: size * 1.9, color: colors.textPrimary, textAlign: "center", writingDirection: "rtl" }}>{data.bismillah}</Text>
        )}
        <AyahRun
          surah={n}
          ayahs={data.ayahs}
          size={size}
          skipJuzOn={1}
          highlight={selected ? { s: selected.s, a: selected.a } : null}
          playing={playing}
          onAyah={(a) => {
            setSelected({ s: n, a: a.n, p: a.p });
            saveLastPlace({ surah: n, ayah: a.n, page: a.p });
          }}
        />
      </View>

      <Row>
        {prev && <Button icon="chevron-start" label={name(prev.n)} onPress={() => go(prev.n)} />}
        {next && <Button icon="chevron-end" label={name(next.n)} onPress={() => go(next.n)} />}
      </Row>
      <QuranSourceNote />
      <AyahSheet selected={selected} onClose={() => setSelected(null)} surahLabel={surahLabel} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: "center" },
  sizeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
});
