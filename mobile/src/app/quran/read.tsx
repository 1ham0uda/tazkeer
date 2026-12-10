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
import { Animated, PanResponder, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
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
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [page, setPage] = useState(start);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [highlight, setHighlight] = useState<{ s: number; a: number } | null>(params.s && params.a ? { s: Number(params.s), a: Number(params.a) } : null);
  const nf = new Intl.NumberFormat(locale);
  const surahs = loadSurahList();
  // A wide screen (an open foldable, a tablet) shows two pages like an open
  // Mushaf: the odd page on the right, the even page on the left.
  const spread = box.w >= SPREAD_MIN_WIDTH;
  const right = spread ? page - ((page - 1) % 2) : page;
  const shown = spread ? [right, right + 1].filter((p) => p <= PAGE_COUNT) : [page];
  const current = loadPage(shown[0]);
  const playing = usePlaying();
  const follow = useFollow();

  useEffect(() => {
    const seg = loadPage(page).segments[0];
    saveLastPlace({ surah: seg.surah, ayah: seg.ayahs[0].n, page });
  }, [page]);
  // Follow the recitation: turn to the page of the ayah being recited (as the website does).
  const playingPage = playing ? loadSurah(playing.s).ayahs[playing.a - 1]?.p : undefined;
  useEffect(() => {
    if (follow && playingPage) setPage(playingPage);
  }, [follow, playingPage]);
  // A link to another page while the reader is open (the same screen gets new
  // params): turn to that page, and mark its ayah when one is given.
  useEffect(() => {
    setPage(start);
    if (params.s && params.a) setHighlight({ s: Number(params.s), a: Number(params.a) });
  }, [start, params.s, params.a]);
  const firstSeg = current.segments[0];
  const surahLabel = (n: number) => (locale === "ar" ? `${t.quran.surahAr} ${surahs[n - 1].ar}` : surahs[n - 1].tr);

  const onAyah = useCallback((sel: Selected) => {
    setSelected(sel);
    setHighlight({ s: sel.s, a: sel.a });
    saveLastPlace({ surah: sel.s, ayah: sel.a, page: sel.p });
  }, []);

  const pageLabel = shown.length === 2 ? `${nf.format(shown[0])}–${nf.format(shown[1])}` : nf.format(shown[0]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage, paddingTop: insets.top }}>
      <View style={StyleSheet.flatten([styles.bar, { borderColor: colors.borderSubtle }])}>
        <IconButton icon="chevron-start" label={t.app.back} onPress={() => router.back()} />
        <View style={{ flex: 1, alignItems: "center" }} accessibilityRole="header">
          <Txt style={{ fontWeight: "700", textAlign: "center" }} numberOfLines={1}>{surahLabel(firstSeg.surah)}</Txt>
          <Txt tone="secondary" size="small" style={{ textAlign: "center" }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {fill(t.quran.juz, { n: nf.format(current.juz) })} · {fill(t.quran.pageOf, { n: pageLabel, total: nf.format(PAGE_COUNT) })}
          </Txt>
        </View>
        <IconButton icon="headphones" label={t.audio.listenPage} onPress={() => void play({ surah: firstSeg.surah, ayah: firstSeg.ayahs[0].n })} />
      </View>
      <View
        style={{ flex: 1, direction: "ltr", overflow: "hidden" }}
        onLayout={(e: LayoutChangeEvent) => setBox({ w: Math.floor(e.nativeEvent.layout.width), h: Math.floor(e.nativeEvent.layout.height) })}
      >
        {box.h > 0 && (
          <Book
            page={page}
            spread={spread}
            w={box.w}
            h={box.h}
            onTurn={setPage}
            renderPage={(p, pw) => <PageView key={p} page={loadPage(p)} width={pw} height={box.h} highlight={highlight} playing={playing} onAyah={onAyah} />}
          />
        )}
      </View>
      <AyahSheet selected={selected} onClose={() => setSelected(null)} surahLabel={surahLabel} />
    </View>
  );
}

// From this width (points) two pages are shown side by side.
const SPREAD_MIN_WIDTH = 560;

/**
 * The pages and the page turn, like a book. The spine is on the right of a
 * single page, and between the two pages of a spread. The next page comes by
 * lifting the left page and laying it over the right one (finger from left
 * to right), as in a printed Mushaf; the other way goes back. A turning page
 * lifts towards the reader, shows its back past the middle, and lands on the
 * other side. It follows the finger, and finishes or falls back on release.
 */
function Book({ page, spread, w, h, onTurn, renderPage }: { page: number; spread: boolean; w: number; h: number; onTurn: (p: number) => void; renderPage: (p: number, width: number) => React.ReactNode }) {
  const { colors } = usePrefs();
  const step = spread ? 2 : 1;
  const first = spread ? page - ((page - 1) % 2) : page;
  // 1 = turning to the next page(s), -1 = back, 0 = still.
  const [dir, setDir] = useState<0 | 1 | -1>(0);
  const drag = useRef(new Animated.Value(0)).current;
  const state = useRef({ first, dir, step });
  state.current = { first, dir, step };
  const pw = spread ? w / 2 : w;

  const canGo = (d: 1 | -1) => (d === 1 ? first + step <= PAGE_COUNT : first > 1);
  const finish = (d: 1 | -1, done: boolean) => {
    Animated.timing(drag, { toValue: done ? 1 : 0, duration: done ? 260 : 200, useNativeDriver: true }).start(() => {
      // The page and the still state change together, so nothing flickers.
      if (done) onTurn(Math.min(PAGE_COUNT, Math.max(1, state.current.first + d * state.current.step)));
      setDir(0);
      drag.setValue(0);
    });
  };
  const responder = useRef(
    PanResponder.create({
      // Only a sideways drag turns the page; a tap still opens the ayah.
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderGrant: () => drag.setValue(0),
      onPanResponderMove: (_, g) => {
        let d = state.current.dir;
        if (!d) {
          const want: 1 | -1 = g.dx > 0 ? 1 : -1;
          if (!canGoRef.current(want)) return;
          d = want;
          setDir(want);
        }
        drag.setValue(Math.min(1, Math.max(0, (d * g.dx) / turnWidth.current)));
      },
      onPanResponderRelease: (_, g) => {
        const d = state.current.dir;
        if (!d) return;
        const p = (d * g.dx) / turnWidth.current;
        finish(d, p > 0.35 || d * g.vx > 0.5);
      },
      onPanResponderTerminate: () => state.current.dir && finish(state.current.dir, false),
    }),
  ).current;
  const canGoRef = useRef(canGo);
  canGoRef.current = canGo;
  const turnWidth = useRef(pw);
  turnWidth.current = pw;

  const page_ = (p: number | null, left: number) =>
    p && p >= 1 && p <= PAGE_COUNT ? <View style={{ position: "absolute", top: 0, left, width: pw, height: h }}>{renderPage(p, pw)}</View> : null;

  // Where each page sits: spread pages are [right, left]; a single page fills the box.
  const R = pw; // the right half's left edge
  let under: React.ReactNode = null;
  let flip: React.ReactNode = null;
  const fromRest = (d: 1 | -1) => {
    if (!spread) {
      // Single page: the spine is the right edge.
      if (d === 1) {
        under = page_(first + 1, 0);
        flip = <Leaf front={renderPage(first, pw)} hinge="right" width={pw} height={h} drag={drag} from={0} to={180} left={0} />;
      } else {
        under = page_(first, 0);
        flip = <Leaf front={renderPage(first - 1, pw)} hinge="right" width={pw} height={h} drag={drag} from={180} to={0} left={0} />;
      }
      return;
    }
    if (d === 1) {
      // The left page lifts over the spine onto the right page.
      under = (
        <>
          {page_(first, R)}
          {page_(first + 3, 0)}
        </>
      );
      flip = <Leaf front={renderPage(first + 1, pw)} back={renderPage(first + 2, pw)} hinge="right" width={pw} height={h} drag={drag} from={0} to={180} left={0} />;
    } else {
      // The right page lifts over the spine onto the left page.
      under = (
        <>
          {page_(first + 1, 0)}
          {page_(first - 2, R)}
        </>
      );
      flip = <Leaf front={renderPage(first, pw)} back={renderPage(first - 1, pw)} hinge="left" width={pw} height={h} drag={drag} from={0} to={180} left={R} />;
    }
  };
  if (dir) fromRest(dir);

  return (
    <View style={{ width: w, height: h }} {...responder.panHandlers}>
      {dir === 0 ? (
        <>
          {page_(first, spread ? R : 0)}
          {spread && page_(first + 1, 0)}
          {/* The pages next to these, laid out unseen so their text size is ready before they are turned to. */}
          <View pointerEvents="none" style={{ position: "absolute", opacity: 0, zIndex: -1 }}>
            {(spread ? [first - 2, first - 1, first + 2, first + 3] : [first - 1, first + 1]).map((p) =>
              p >= 1 && p <= PAGE_COUNT ? <View key={p} style={{ position: "absolute", width: pw, height: h }}>{renderPage(p, pw)}</View> : null,
            )}
          </View>
        </>
      ) : (
        <>
          {under}
          {flip}
        </>
      )}
      {spread && <View pointerEvents="none" style={[styles.spine, { left: pw - 1, height: h, backgroundColor: `${colors.brandAccent}55` }]} />}
    </View>
  );
}

/**
 * One turning leaf: its front face, and the page printed on its back. It
 * turns about its hinge edge, towards the reader: front visible to 90°,
 * then the back.
 */
function Leaf({ front, back, hinge, width, height, drag, from, to, left }: { front: React.ReactNode; back?: React.ReactNode; hinge: "left" | "right"; width: number; height: number; drag: Animated.Value; from: number; to: number; left: number }) {
  const { colors } = usePrefs();
  const deg = drag.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  // Turning towards the reader: about a right hinge the free edge comes forward with a positive angle.
  const sign = hinge === "right" ? 1 : -1;
  const angle = deg.interpolate({ inputRange: [0, 180], outputRange: ["0deg", `${sign * 180}deg`] });
  const shift = hinge === "right" ? width / 2 : -width / 2;
  const transform = [{ perspective: width * 4 }, { translateX: shift }, { rotateY: angle }, { translateX: -shift }];
  const frontShade = deg.interpolate({ inputRange: [0, 90, 180], outputRange: [0, 0.35, 0.35] });
  const backShade = deg.interpolate({ inputRange: [0, 90, 180], outputRange: [0.35, 0.35, 0] });
  const face = { position: "absolute" as const, top: 0, left, width, height, backfaceVisibility: "hidden" as const };
  return (
    <>
      <Animated.View pointerEvents="none" style={[face, { transform }]}>
        {front}
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#000", opacity: frontShade }]} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[face, { transform: [...transform, { rotateY: "180deg" }] }]}>
        {back ?? <View style={{ flex: 1, backgroundColor: colors.bgSurface }} />}
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#000", opacity: backShade }]} />
      </Animated.View>
    </>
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
  spine: { position: "absolute", top: 0, width: 2 },
  surahHead: { borderWidth: 1, borderRadius: 12, paddingVertical: 8, gap: 2 },
});
