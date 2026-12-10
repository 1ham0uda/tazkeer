// The Mushaf by Madani page. Pages turn right-to-left like a printed Mushaf
// whatever the app language. The text is shown exactly as stored; ayah
// numbers are display annotations. Tapping an ayah opens bookmark, listening,
// tafsir and translation. While a recitation plays, its ayah is tinted and the
// page turns with it (unless "follow" is off). Works with no connection.
//
// Like a printed Mushaf, a page never scrolls: each page takes the largest
// text size at which the whole page fits the screen, and turning a page shows
// it lifting from its edge and folding over the spine.
import { useKeepAwake } from "expo-keep-awake";
import { router, useLocalSearchParams } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, FlatList, ScrollView, StyleSheet, Text, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PAGE_COUNT, loadPage, loadSurah, loadSurahList, type QuranPage } from "@/content/quran";
import { loadNotes } from "@/content/notes";
import { QURAN_FONT } from "@/features/quran/font";
import { play, useFollow, usePlaying } from "@/features/audio/player";
import { AyahRun } from "@/features/quran/AyahRun";
import { AyahSheet, type Selected } from "@/features/quran/AyahSheet";
import { saveLastPlace } from "@/features/quran/reading";
import { fill } from "@/lib/i18n";
import { PageReadToggle } from "@/features/tracker/PageReadToggle";
import { usePrefs } from "@/lib/prefs";
import { IconButton, Txt } from "@/lib/ui";

const pages = Array.from({ length: PAGE_COUNT }, (_, i) => i + 1);
// Text sizes for a page: the largest that fits, between these.
const MIN_SIZE = 12;
const maxSize = (width: number) => Math.min(40, Math.round(width / 11));
// The size found for a page at a given screen size, so it is measured once.
const fitted = new Map<string, number>();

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
  const [height, setHeight] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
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

  const renderItem = useCallback(
    ({ item }: { item: number }) => (
      <TurningPage index={item - 1} width={width} scrollX={scrollX}>
        {height > 0 && <PageView page={loadPage(item)} width={width} height={height} highlight={highlight} playing={playing} onAyah={onAyah} />}
      </TurningPage>
    ),
    [width, height, scrollX, highlight, playing, onAyah],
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
      </View>
      {/* Left-to-right container, inverted: page 1 sits on the right and the next page comes from the left. */}
      <View style={{ flex: 1, direction: "ltr" }} onLayout={(e: LayoutChangeEvent) => setHeight(Math.floor(e.nativeEvent.layout.height))}>
        <Animated.FlatList
          ref={list as never}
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
          extraData={`${height}:${highlight?.s}:${highlight?.a}:${playing?.s}:${playing?.a}`}
          renderItem={renderItem}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true })}
          scrollEventThrottle={16}
          removeClippedSubviews={false}
          // The page being turned lies over the one under it: earlier pages on top.
          CellRendererComponent={PageCell as never}
        />
      </View>
      <AyahSheet selected={selected} onClose={() => setSelected(null)} surahLabel={surahLabel} />
    </View>
  );
}

function PageCell({ index, style, ...rest }: { index: number; style?: object; children?: React.ReactNode }) {
  return <View {...rest} style={[style, { zIndex: PAGE_COUNT - index, overflow: "visible" }]} />;
}

/**
 * The page-turn effect. While a page is turned away (towards the next page)
 * it stays in place and folds over its spine edge, with a shade; the next
 * page waits still underneath and lightens as it is uncovered. The list is
 * inverted (the Mushaf turns right to left), so the spine is the page's
 * right edge on screen.
 */
function TurningPage({ index, width, scrollX, children }: { index: number; width: number; scrollX: Animated.Value; children: React.ReactNode }) {
  const at = [(index - 1) * width, index * width, (index + 1) * width];
  // d: -1 (the next page, underneath) … 0 (open) … 1 (turned away).
  const d = scrollX.interpolate({ inputRange: at, outputRange: [-1, 0, 1], extrapolate: "clamp" });
  // Undo the list's own movement so the page stays where it is.
  const hold = Animated.multiply(d, -width);
  const turn = d.interpolate({ inputRange: [-1, 0, 1], outputRange: ["0deg", "0deg", "-90deg"] });
  const shade = d.interpolate({ inputRange: [-1, -0.001, 0, 1], outputRange: [0.25, 0, 0, 0.35] });
  return (
    <Animated.View
      style={{
        width,
        flex: 1,
        backfaceVisibility: "hidden",
        transform: [{ perspective: width * 3 }, { translateX: hold }, { translateX: width / 2 }, { rotateY: turn }, { translateX: -width / 2 }],
      }}
    >
      {children}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#000", opacity: shade }]} />
    </Animated.View>
  );
}

const PageView = memo(function PageView({ page, width, height, highlight, playing, onAyah }: { page: QuranPage; width: number; height: number; highlight: { s: number; a: number } | null; playing: { s: number; a: number } | null; onAyah: (s: Selected) => void }) {
  const { colors, t, locale } = usePrefs();
  const surahs = loadSurahList();
  const nf = new Intl.NumberFormat(locale);
  const key = `${page.p}:${width}:${height}`;
  const [size, setSize] = useState(() => fitted.get(key) ?? maxSize(width));
  const [ready, setReady] = useState(fitted.has(key));
  // The room inside the frame, and the text's height with the size it was measured at.
  const [room, setRoom] = useState(0);
  const [content, setContent] = useState<{ h: number; size: number } | null>(null);
  useEffect(() => {
    const known = fitted.get(key);
    setSize(known ?? maxSize(width));
    setReady(known !== undefined);
  }, [key, width]);

  // The page is laid out hidden, and its text made smaller until it fits
  // the room inside the frame; then it is shown. Area grows with the square
  // of the size, so the first guess is the square root of the overflow.
  useEffect(() => {
    if (ready || !room || !content || content.size !== size) return;
    if (content.h > room + 1 && size > MIN_SIZE) {
      const guess = size * Math.min(0.97, Math.sqrt(room / content.h));
      setSize(Math.max(MIN_SIZE, Math.floor(guess * 4) / 4));
    } else {
      fitted.set(key, size);
      setReady(true);
    }
  }, [ready, room, content, size, key]);

  return (
    <View style={{ width, height, backgroundColor: colors.bgPage }}>
      <View style={styles.page}>
        {/* The page frame of a printed Mushaf: a double rule around the page, the page number at its foot. */}
        <View style={StyleSheet.flatten([styles.frameOuter, { borderColor: colors.brandAccent }])}>
          <View style={StyleSheet.flatten([styles.frameInner, { borderColor: `${colors.brandAccent}80`, backgroundColor: colors.bgSurface }])}>
            {/* Not for scrolling (it is off): its content is laid out at full height, so the text can be measured against the room. */}
            <ScrollView
              scrollEnabled={false}
              style={{ flex: 1 }}
              contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
              onLayout={(e) => setRoom(e.nativeEvent.layout.height)}
            >
              <View style={{ direction: "rtl", gap: size * 0.4, opacity: ready ? 1 : 0 }} onLayout={(e) => setContent({ h: e.nativeEvent.layout.height, size })}>
                {page.segments.map((seg, i) => (
                  <View key={seg.surah} style={{ gap: size * 0.3 }}>
                    {seg.startsSurah && (
                      <View style={StyleSheet.flatten([styles.surahHead, { borderColor: colors.brandAccent, backgroundColor: colors.bgSurface }])}>
                        <Text style={{ fontFamily: QURAN_FONT, fontSize: size * 0.95, lineHeight: size * 1.7, color: colors.textPrimary, textAlign: "center" }}>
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
            </ScrollView>
            <View style={StyleSheet.flatten([styles.pageNo, { borderColor: `${colors.brandAccent}99` }])} accessibilityLabel={fill(t.quran.pageOf, { n: nf.format(page.p), total: nf.format(PAGE_COUNT) })}>
              <Text style={{ color: colors.textSecondary, fontSize: 13, fontVariant: ["tabular-nums"] }}>{nf.format(page.p)}</Text>
            </View>
          </View>
        </View>
        <PageReadToggle page={page.p} compact />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  page: { flex: 1, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 8 },
  frameOuter: { flex: 1, borderWidth: 1.5, borderRadius: 14, padding: 3 },
  frameInner: { flex: 1, borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 8, gap: 6 },
  pageNo: { alignSelf: "center", minWidth: 36, height: 24, paddingHorizontal: 8, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  surahHead: { borderWidth: 1, borderRadius: 12, paddingVertical: 8, gap: 2 },
});
