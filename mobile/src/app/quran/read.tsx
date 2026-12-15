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
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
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
import { HelpButton } from "@/features/guide/HelpButton";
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
  // The text size each page fitted at, so two facing pages can share one size.
  const [fits, setFits] = useState<Record<string, number>>({});
  const onFit = useCallback((key: string, size: number) => setFits((f) => (f[key] === size ? f : { ...f, [key]: size })), []);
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
      <View style={StyleSheet.flatten([styles.bar, { borderColor: colors.borderSubtle, paddingLeft: 12 + insets.left, paddingRight: 12 + insets.right }])}>
        <IconButton icon="chevron-start" label={t.app.back} onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/quran"))} />
        {/* The title is centred on the screen itself (over the fold of an open foldable), not between the buttons. */}
        <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center", paddingHorizontal: 112 + Math.max(insets.left, insets.right) }} accessibilityRole="header" pointerEvents="none">
          <Txt style={{ fontWeight: "700", textAlign: "center" }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{surahLabel(firstSeg.surah)}</Txt>
          <Txt tone="secondary" size="small" style={{ textAlign: "center" }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {fill(t.quran.juz, { n: nf.format(current.juz) })} · {fill(t.quran.pageOf, { n: pageLabel, total: nf.format(PAGE_COUNT) })}
          </Txt>
        </View>
        <View style={{ flex: 1 }} />
        <HelpButton />
        <IconButton icon="headphones" label={t.audio.listenPage} onPress={() => void play({ surah: firstSeg.surah, ayah: firstSeg.ayahs[0].n })} />
      </View>
      <GestureHandlerRootView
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
            renderPage={(p, pw) => {
              // Facing pages share the smaller of their two sizes, so the open Mushaf looks even.
              const partner = spread ? (p % 2 === 1 ? p + 1 : p - 1) : 0;
              const pairSize = partner >= 1 && partner <= PAGE_COUNT ? fits[`${partner}:${pw}:${box.h}`] : undefined;
              return <PageView key={p} page={loadPage(p)} width={pw} height={box.h} highlight={highlight} playing={playing} onAyah={onAyah} pairSize={pairSize} onFit={onFit} />;
            }}
          />
        )}
      </GestureHandlerRootView>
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
 * other side. It follows the finger and finishes or falls back on release.
 *
 * Smoothness: the drag and the turn run on the UI thread (Reanimated and
 * Gesture Handler), and the pages near the open one stay mounted. Each page
 * works out its own place in the turn (open, under, turning, landing) from
 * the open page, the direction and the progress, so nothing is rebuilt when
 * a turn starts or ends.
 */
function Book({ page, spread, w, h, onTurn, renderPage }: { page: number; spread: boolean; w: number; h: number; onTurn: (p: number) => void; renderPage: (p: number, width: number) => React.ReactNode }) {
  const { colors } = usePrefs();
  const step = spread ? 2 : 1;
  const first = spread ? page - ((page - 1) % 2) : page;
  const pw = spread ? w / 2 : w;
  // The open page (the right page of a spread), the turn's direction (1 next, -1 back, 0 still) and its progress (0–1).
  const cur = useSharedValue(first);
  const dir = useSharedValue(0);
  const progress = useSharedValue(0);
  useEffect(() => {
    // A jump (a link, the recitation, folding the phone) moves the book at once.
    if (cur.value !== first) {
      cur.value = first;
      dir.value = 0;
      progress.value = 0;
    }
  }, [first, cur, dir, progress]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-12, 12])
        .failOffsetY([-18, 18])
        .onUpdate((e) => {
          "worklet";
          if (dir.value === 0) {
            const want = e.translationX > 0 ? 1 : -1;
            const ok = want === 1 ? cur.value + step <= PAGE_COUNT : cur.value > 1;
            if (!ok) return;
            dir.value = want;
          }
          progress.value = Math.min(1, Math.max(0, (dir.value * e.translationX) / pw));
        })
        .onFinalize((e) => {
          "worklet";
          const d = dir.value;
          if (d === 0) return;
          const done = progress.value > 0.35 || d * e.velocityX > 500;
          progress.value = withTiming(done ? 1 : 0, { duration: done ? 300 : 220, easing: Easing.out(Easing.cubic) }, (finished) => {
            if (!finished) return;
            if (done) {
              // The turned-to page becomes the open one in the same frame, so nothing flickers.
              const next = Math.min(PAGE_COUNT, Math.max(1, cur.value + d * step));
              cur.value = next;
              runOnJS(onTurn)(next);
            }
            dir.value = 0;
            progress.value = 0;
          });
        }),
    [cur, dir, progress, step, pw, onTurn],
  );

  // The pages kept ready: the open ones and two turns either way.
  const near: number[] = [];
  for (let p = first - 2 * step; p <= first + 2 * step + (spread ? 1 : 0); p++) if (p >= 1 && p <= PAGE_COUNT) near.push(p);

  return (
    <GestureDetector gesture={pan}>
      <View style={{ width: w, height: h }}>
        {near.map((p) => (
          <Leaf key={p} n={p} spread={spread} pw={pw} h={h} cur={cur} dir={dir} progress={progress}>
            {renderPage(p, pw)}
          </Leaf>
        ))}
        {spread && <View pointerEvents="none" style={[styles.spine, { left: pw - 1, height: h, backgroundColor: `${colors.brandAccent}55`, zIndex: 10 }]} />}
      </View>
    </GestureDetector>
  );
}

/**
 * One page of the book. Its place follows the open page: on a spread, odd
 * pages sit on the right half and turn about their left edge (the spine),
 * even pages on the left half about their right edge; a single page turns
 * about its right edge. Turning towards the reader is a positive angle about
 * a right hinge and a negative one about a left hinge; past 90° a page shows
 * its back (hidden), and the page printed on that back lands instead.
 */
function Leaf({ n, spread, pw, h, cur, dir, progress, children }: { n: number; spread: boolean; pw: number; h: number; cur: SharedValue<number>; dir: SharedValue<number>; progress: SharedValue<number>; children: React.ReactNode }) {
  const right = spread && n % 2 === 1;
  const hingeRight = !right;
  const shift = hingeRight ? pw / 2 : -pw / 2;
  const style = useAnimatedStyle(() => {
    const f = cur.value;
    const d = dir.value;
    const a = progress.value * 180;
    // angle: about the hinge, towards the reader; z: stacking; show: drawn at all.
    let angle = 0;
    let z = -1;
    let show = false;
    if (!spread) {
      if (n === f) {
        angle = d === 1 ? a : 0;
        z = 2;
        show = true;
      } else if (n === f + 1) {
        z = 1;
        show = d === 1;
      } else if (n === f - 1 && d === -1) {
        angle = 180 - a;
        z = 3;
        show = true;
      }
    } else if (n === f) {
      angle = d === -1 ? -a : 0;
      z = 2;
      show = true;
    } else if (n === f + 1) {
      angle = d === 1 ? a : 0;
      z = 2;
      show = true;
    } else if (n === f + 2 && d === 1) {
      angle = a - 180;
      z = 3;
      show = true;
    } else if (n === f - 1 && d === -1) {
      angle = 180 - a;
      z = 3;
      show = true;
    } else if ((n === f + 3 && d === 1) || (n === f - 2 && d === -1)) {
      z = 1;
      show = true;
    }
    return {
      opacity: show ? 1 : 0,
      zIndex: z,
      transform: [{ perspective: pw * 4 }, { translateX: shift }, { rotateY: `${angle}deg` }, { translateX: -shift }],
    };
  });
  const shade = useAnimatedStyle(() => {
    const d = dir.value;
    if (d === 0) return { opacity: 0 };
    const a = progress.value * 180;
    // Darkest when the page stands on its edge.
    return { opacity: 0.3 * Math.sin((Math.min(a, 180) * Math.PI) / 180) };
  });
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[{ position: "absolute", top: 0, left: right ? pw : 0, width: pw, height: h, backfaceVisibility: "hidden" }, style]}
    >
      {children}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }, shade]} />
    </Animated.View>
  );
}

const PageView = memo(function PageView({ page, width, height, highlight, playing, onAyah, pairSize, onFit }: { page: QuranPage; width: number; height: number; highlight: { s: number; a: number } | null; playing: { s: number; a: number } | null; onAyah: (s: Selected) => void; pairSize?: number; onFit?: (key: string, size: number) => void }) {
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
  useEffect(() => {
    if (ready) onFit?.(key, size);
  }, [ready, key, size, onFit]);
  // Once fitted, a facing page with smaller text brings this one down to match.
  const shown = ready && pairSize ? Math.min(size, pairSize) : size;
  // A fitted page that later grows taller than its room (a late font, a
  // remembered size from an older layout) is fitted again, so no line is cut.
  const over = ready && !!room && !!content && content.size === shown && content.h > room + 1;
  useEffect(() => {
    if (over && size > MIN_SIZE) {
      fitted.delete(key);
      setReady(false);
    }
  }, [over, size, key]);

  return (
    <View style={{ width, height, backgroundColor: colors.bgPage }}>
      <View style={styles.page}>
        {/* The page frame of a printed Mushaf: a double rule around the page, the page number at its foot. */}
        <View style={StyleSheet.flatten([styles.frameOuter, { borderColor: colors.brandAccent }])}>
          <View style={StyleSheet.flatten([styles.frameInner, { borderColor: `${colors.brandAccent}80`, backgroundColor: colors.bgSurface }])}>
            {/* Laid out at full height, so the text can be measured against the room. It scrolls only
                if a page cannot fit even at the smallest size: then nothing is ever cut off. */}
            <ScrollView
              scrollEnabled={over}
              style={{ flex: 1 }}
              contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
              onLayout={(e) => setRoom(e.nativeEvent.layout.height)}
            >
              <View style={{ direction: "rtl", gap: shown * 0.4, opacity: ready ? 1 : 0 }} onLayout={(e) => setContent({ h: e.nativeEvent.layout.height, size: shown })}>
                {page.segments.map((seg, i) => (
                  <View key={seg.surah} style={{ gap: shown * 0.3 }}>
                    {seg.startsSurah && (
                      <View style={StyleSheet.flatten([styles.surahHead, { borderColor: colors.brandAccent, backgroundColor: colors.bgSurface }])}>
                        <Text style={{ fontFamily: QURAN_FONT, fontSize: shown * 0.95, lineHeight: shown * 1.7, color: colors.textPrimary, textAlign: "center" }}>
                          {`${t.quran.surahAr} ${surahs[seg.surah - 1].ar}`}
                        </Text>
                        {locale === "en" && <Txt tone="secondary" size="small" style={{ textAlign: "center" }}>{`${surahs[seg.surah - 1].tr} · ${fill(t.quran.ayahCount, { n: nf.format(surahs[seg.surah - 1].ayahs) })}`}</Txt>}
                      </View>
                    )}
                    {seg.bismillah && (
                      <Text style={{ fontFamily: QURAN_FONT, fontSize: shown, lineHeight: shown * 1.9, color: colors.textPrimary, textAlign: "center", writingDirection: "rtl" }}>{seg.bismillah}</Text>
                    )}
                    <AyahRun surah={seg.surah} ayahs={seg.ayahs} size={shown} highlight={highlight} playing={playing} onAyah={(x) => onAyah({ s: seg.surah, a: x.n, p: page.p })} skipJuzOn={i === 0 ? seg.ayahs[0].n : -1} />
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
