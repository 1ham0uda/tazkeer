// The Mushaf by Madani page. Pages turn right-to-left like a printed Mushaf
// whatever the app language. The text is shown exactly as stored; ayah
// numbers are display annotations. Tapping an ayah opens bookmark, listening,
// tafsir and translation. While a recitation plays, its ayah is tinted and the
// page turns with it (unless "follow" is off). Works with no connection.
import { useKeepAwake } from "expo-keep-awake";
import { router, useLocalSearchParams } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PAGE_COUNT, loadPage, loadSurah, loadSurahList, type QuranPage } from "@/content/quran";
import { loadNotes } from "@/content/notes";
import { QURAN_FONT } from "@/features/quran/font";
import { play, useFollow, usePlaying } from "@/features/audio/player";
import { AyahRun } from "@/features/quran/AyahRun";
import { AyahSheet, type Selected } from "@/features/quran/AyahSheet";
import { TEXT_SIZES, bookmarks, isBookmarked, readerPrefs, saveLastPlace, toggleBookmark } from "@/features/quran/reading";
import { fill } from "@/lib/i18n";
import { PageReadToggle } from "@/features/tracker/PageReadToggle";
import { usePrefs } from "@/lib/prefs";
import { Button, IconButton, Row, Txt, useArabicStyle } from "@/lib/ui";

const pages = Array.from({ length: PAGE_COUNT }, (_, i) => i + 1);
const clampPage = (v: unknown) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= PAGE_COUNT ? n : 1;
};

export default function Reader() {
  // The screen stays on while reading (a phone-only addition).
  useKeepAwake();
  const params = useLocalSearchParams<{ page?: string; s?: string; a?: string }>();
  const start = clampPage(params.page);
  const { t, locale, colors } = usePrefs();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const prefs = readerPrefs.use();
  const [page, setPage] = useState(start);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [highlight, setHighlight] = useState<{ s: number; a: number } | null>(params.s && params.a ? { s: Number(params.s), a: Number(params.a) } : null);
  const nf = new Intl.NumberFormat(locale);
  const surahs = loadSurahList();
  const current = loadPage(page);
  const list = useRef<FlatList<number>>(null);
  const playing = usePlaying();
  const follow = useFollow();
  const pageRef = useRef(page);
  pageRef.current = page;

  // Follow the recitation: turn to the page of the ayah being recited (as the website does).
  const playingPage = playing ? loadSurah(playing.s).ayahs[playing.a - 1]?.p : undefined;
  useEffect(() => {
    if (!follow || !playingPage || playingPage === pageRef.current) return;
    list.current?.scrollToIndex({ index: playingPage - 1, animated: true });
  }, [follow, playingPage]);
  // A link to another page while the reader is open (the same screen gets new
  // params): turn to that page, and mark its ayah when one is given.
  useEffect(() => {
    if (start !== pageRef.current) list.current?.scrollToIndex({ index: start - 1, animated: false });
    if (params.s && params.a) setHighlight({ s: Number(params.s), a: Number(params.a) });
  }, [start, params.s, params.a]);
  const firstSeg = current.segments[0];
  const surahLabel = (n: number) => (locale === "ar" ? `${t.quran.surahAr} ${surahs[n - 1].ar}` : surahs[n - 1].tr);

  const onViewable = useRef(({ viewableItems }: { viewableItems: { item: number }[] }) => {
    const p = viewableItems[0]?.item;
    if (!p) return;
    setPage(p);
    const seg = loadPage(p).segments[0];
    saveLastPlace({ surah: seg.surah, ayah: seg.ayahs[0].n, page: p });
  }).current;

  const onAyah = useCallback((sel: Selected) => {
    setSelected(sel);
    setHighlight({ s: sel.s, a: sel.a });
    saveLastPlace({ surah: sel.s, ayah: sel.a, page: sel.p });
  }, []);

  const size = TEXT_SIZES[prefs.size];
  const renderItem = useCallback(
    ({ item }: { item: number }) => <PageView page={loadPage(item)} width={width} size={size} highlight={highlight} playing={playing} onAyah={onAyah} />,
    [width, size, highlight, playing, onAyah],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage, paddingTop: insets.top }}>
      <View style={StyleSheet.flatten([styles.bar, { borderColor: colors.borderSubtle }])}>
        <IconButton icon="chevron-start" label={t.app.back} onPress={() => router.back()} />
        <View style={{ flex: 1, alignItems: "center" }} accessibilityRole="header">
          <Txt style={{ fontWeight: "700", textAlign: "center" }} numberOfLines={1}>{surahLabel(firstSeg.surah)}</Txt>
          <Txt tone="secondary" size="small" style={{ textAlign: "center" }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {fill(t.quran.juz, { n: nf.format(current.juz) })} · {fill(t.quran.pageOf, { n: nf.format(page), total: nf.format(PAGE_COUNT) })}
          </Txt>
        </View>
        <IconButton icon="headphones" label={t.audio.listenPage} onPress={() => void play({ surah: firstSeg.surah, ayah: firstSeg.ayahs[0].n })} />
        <IconButton icon="minus" label={t.quran.smaller} disabled={prefs.size === 0} onPress={() => readerPrefs.set({ ...prefs, size: prefs.size - 1 })} />
        <IconButton icon="plus" label={t.quran.larger} disabled={prefs.size === TEXT_SIZES.length - 1} onPress={() => readerPrefs.set({ ...prefs, size: prefs.size + 1 })} />
      </View>
      {/* Left-to-right container, inverted: page 1 sits on the right and the next page comes from the left. */}
      <View style={{ flex: 1, direction: "ltr" }}>
        <FlatList
          ref={list}
          data={pages}
          keyExtractor={String}
          horizontal
          inverted
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={start - 1}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          windowSize={3}
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          extraData={`${size}:${highlight?.s}:${highlight?.a}:${playing?.s}:${playing?.a}`}
          renderItem={renderItem}
        />
      </View>
      <AyahSheet selected={selected} onClose={() => setSelected(null)} surahLabel={surahLabel} />
    </View>
  );
}

const PageView = memo(function PageView({ page, width, size, highlight, playing, onAyah }: { page: QuranPage; width: number; size: number; highlight: { s: number; a: number } | null; playing: { s: number; a: number } | null; onAyah: (s: Selected) => void }) {
  const { colors, t, locale } = usePrefs();
  const surahs = loadSurahList();
  const nf = new Intl.NumberFormat(locale);
  return (
    <ScrollView style={{ width }} contentContainerStyle={styles.page}>
      {/* The page frame of a printed Mushaf: a double rule around the page, the page number at its foot. */}
      <View style={StyleSheet.flatten([styles.frameOuter, { borderColor: colors.brandAccent }])}>
      <View style={StyleSheet.flatten([styles.frameInner, { borderColor: `${colors.brandAccent}80`, backgroundColor: colors.bgSurface }])}>
      <View style={{ direction: "rtl", gap: 12 }}>
        {page.segments.map((seg, i) => (
          <View key={seg.surah} style={{ gap: 10 }}>
            {seg.startsSurah && (
              <View style={StyleSheet.flatten([styles.surahHead, { borderColor: colors.brandAccent, backgroundColor: colors.bgSurface }])}>
                <Text style={{ fontFamily: QURAN_FONT, fontSize: 24, color: colors.textPrimary, textAlign: "center" }}>
                  {`${t.quran.surahAr} ${surahs[seg.surah - 1].ar}`}
                </Text>
                {locale === "en" && <Txt tone="secondary" size="small" style={{ textAlign: "center" }}>{`${surahs[seg.surah - 1].tr} · ${fill(t.quran.ayahCount, { n: nf.format(surahs[seg.surah - 1].ayahs) })}`}</Txt>}
              </View>
            )}
            {seg.bismillah && (
              <Text style={{ fontFamily: QURAN_FONT, fontSize: size, lineHeight: size * 1.9, color: colors.textPrimary, textAlign: "center", writingDirection: "rtl" }}>{seg.bismillah}</Text>
            )}
            <AyahRun surah={seg.surah} ayahs={seg.ayahs} size={size} highlight={highlight} playing={playing} onAyah={(x) => onAyah({ s: seg.surah, a: x.n, p: page.p })} skipJuzOn={i === 0 ? seg.ayahs[0].n : -1} />
          </View>
        ))}
      </View>
      <View style={StyleSheet.flatten([styles.pageNo, { borderColor: `${colors.brandAccent}99` }])} accessibilityLabel={fill(t.quran.pageOf, { n: nf.format(page.p), total: nf.format(PAGE_COUNT) })}>
        <Text style={{ color: colors.textSecondary, fontSize: 14, fontVariant: ["tabular-nums"] }}>{nf.format(page.p)}</Text>
      </View>
      </View>
      </View>
      <PageReadToggle page={page.p} />
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  page: { paddingHorizontal: 10, paddingTop: 10, paddingBottom: 24, gap: 12 },
  frameOuter: { borderWidth: 1.5, borderRadius: 14, padding: 3 },
  frameInner: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 10, gap: 10 },
  pageNo: { alignSelf: "center", minWidth: 40, height: 28, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center", marginTop: 4 },
  surahHead: { borderWidth: 1, borderRadius: 12, paddingVertical: 8, gap: 2 },
});
