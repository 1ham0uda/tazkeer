// The Mushaf by Madani page. Pages turn right-to-left like a printed Mushaf
// whatever the app language. The text is shown exactly as stored; ayah
// numbers are display annotations. Tapping an ayah opens bookmark, tafsir and
// translation. Works with no connection.
import { router, useLocalSearchParams } from "expo-router";
import { memo, useCallback, useMemo, useRef, useState } from "react";
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PAGE_COUNT, loadPage, loadSurahList, type QuranPage } from "@/content/quran";
import { loadNotes } from "@/content/notes";
import { QURAN_FONT, ayahMarker } from "@/features/quran/font";
import { TEXT_SIZES, bookmarks, isBookmarked, readerPrefs, saveLastPlace, toggleBookmark } from "@/features/quran/reading";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Button, IconButton, Row, Txt, useArabicStyle } from "@/lib/ui";

type Selected = { s: number; a: number; p: number };
const pages = Array.from({ length: PAGE_COUNT }, (_, i) => i + 1);
const clampPage = (v: unknown) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= PAGE_COUNT ? n : 1;
};

export default function Reader() {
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
    ({ item }: { item: number }) => <PageView page={loadPage(item)} width={width} size={size} highlight={highlight} onAyah={onAyah} />,
    [width, size, highlight, onAyah],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage, paddingTop: insets.top }}>
      <View style={StyleSheet.flatten([styles.bar, { borderColor: colors.borderSubtle }])}>
        <IconButton icon="chevron-start" label={t.app.back} onPress={() => router.back()} />
        <View style={{ flex: 1, alignItems: "center" }}>
          <Txt style={{ fontWeight: "700", textAlign: "center" }} numberOfLines={1}>{surahLabel(firstSeg.surah)}</Txt>
          <Txt tone="secondary" size="small" style={{ textAlign: "center" }}>
            {fill(t.quran.juz, { n: nf.format(current.juz) })} · {fill(t.quran.pageOf, { n: nf.format(page), total: nf.format(PAGE_COUNT) })}
          </Txt>
        </View>
        <IconButton icon="minus" label={t.quran.smaller} disabled={prefs.size === 0} onPress={() => readerPrefs.set({ ...prefs, size: prefs.size - 1 })} />
        <IconButton icon="plus" label={t.quran.larger} disabled={prefs.size === TEXT_SIZES.length - 1} onPress={() => readerPrefs.set({ ...prefs, size: prefs.size + 1 })} />
      </View>
      {/* Left-to-right container, inverted: page 1 sits on the right and the next page comes from the left. */}
      <View style={{ flex: 1, direction: "ltr" }}>
        <FlatList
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
          extraData={`${size}:${highlight?.s}:${highlight?.a}`}
          renderItem={renderItem}
        />
      </View>
      <AyahSheet selected={selected} onClose={() => setSelected(null)} surahLabel={surahLabel} />
    </View>
  );
}

const PageView = memo(function PageView({ page, width, size, highlight, onAyah }: { page: QuranPage; width: number; size: number; highlight: { s: number; a: number } | null; onAyah: (s: Selected) => void }) {
  const { colors, t, locale } = usePrefs();
  const surahs = loadSurahList();
  const nf = new Intl.NumberFormat(locale);
  return (
    <ScrollView style={{ width }} contentContainerStyle={styles.page}>
      <View style={{ direction: "rtl", gap: 12 }}>
        {page.segments.map((seg) => (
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
            <Text style={{ fontFamily: QURAN_FONT, fontSize: size, lineHeight: size * 2, color: colors.textPrimary, textAlign: "justify", writingDirection: "rtl" }}>
              {seg.ayahs.map((a) => {
                const on = highlight?.s === seg.surah && highlight.a === a.n;
                return (
                  <Text
                    key={a.n}
                    onPress={() => onAyah({ s: seg.surah, a: a.n, p: page.p })}
                    accessibilityRole="button"
                    accessibilityHint={fill(t.quran.ayahLabel, { n: String(a.n) })}
                    style={on ? { backgroundColor: colors.bgSubtle } : undefined}
                  >
                    {a.text}
                    <Text style={{ color: colors.brandAccent }}>{` ${ayahMarker(a.n)} `}</Text>
                  </Text>
                );
              })}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
});

/** Bookmark, tafsir and translation for one ayah. */
function AyahSheet({ selected, onClose, surahLabel }: { selected: Selected | null; onClose: () => void; surahLabel: (n: number) => string }) {
  const { t, locale, colors } = usePrefs();
  const insets = useSafeAreaInsets();
  const prefs = readerPrefs.use();
  const marks = bookmarks.use();
  const ar = useArabicStyle();
  const nf = new Intl.NumberFormat(locale);
  const note = useMemo(() => (selected ? loadNotes(selected.s)[selected.a - 1] : null), [selected]);
  const r = t.quran.reader;
  const n = t.quran.notes;
  const marked = selected ? isBookmarked(marks, selected.s, selected.a) : false;
  return (
    <Modal visible={!!selected} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {selected && (
        <View style={{ flex: 1, backgroundColor: colors.bgPage, direction: locale === "ar" ? "rtl" : "ltr" }}>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: insets.bottom + 24 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Txt size="large" style={{ flex: 1 }} accessibilityRole="header">
                {fill(r.selected, { surah: surahLabel(selected.s), n: nf.format(selected.a) })}
              </Txt>
              <IconButton icon="close" label={r.close} onPress={onClose} />
            </View>
            <Row>
              <Button kind={marked ? "primary" : "secondary"} icon="bookmark" label={marked ? r.unbookmark : r.bookmark} onPress={() => toggleBookmark(selected.s, selected.a, selected.p)} />
            </Row>
            <Row>
              <ToggleChip label={n.showTafsir} on={prefs.tafsir} onPress={() => readerPrefs.set({ ...prefs, tafsir: !prefs.tafsir })} />
              <ToggleChip label={n.showTranslation} on={prefs.translation} onPress={() => readerPrefs.set({ ...prefs, translation: !prefs.translation })} />
            </Row>
            {note && prefs.tafsir && (
              <View style={{ gap: 6 }}>
                <Txt tone="secondary" size="small" style={{ fontWeight: "600" }}>{n.tafsirLabel}</Txt>
                <Text style={StyleSheet.flatten([ar, { color: colors.textPrimary, fontSize: 19, lineHeight: 34 }])}>{note.tafsir}</Text>
              </View>
            )}
            {note && prefs.translation && (
              <View style={{ gap: 6 }}>
                <Txt tone="secondary" size="small" style={{ fontWeight: "600" }}>{n.translationLabel}</Txt>
                <Text style={{ color: colors.textPrimary, fontSize: 17, lineHeight: 27, writingDirection: "ltr", textAlign: locale === "ar" ? "right" : "left" }}>{note.en}</Text>
                {note.fn ? <Text style={{ color: colors.textSecondary, fontSize: 14, lineHeight: 22, writingDirection: "ltr", textAlign: locale === "ar" ? "right" : "left" }}>{note.fn}</Text> : null}
                <Txt tone="secondary" size="small">{n.translationNote}</Txt>
              </View>
            )}
            {(prefs.tafsir || prefs.translation) && <Txt tone="secondary" size="small">{n.reviewNote}</Txt>}
          </ScrollView>
        </View>
      )}
    </Modal>
  );
}

function ToggleChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const { colors } = usePrefs();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={StyleSheet.flatten([styles.chip, { borderColor: on ? colors.controlOutline : colors.borderSubtle, backgroundColor: on ? colors.brandPrimary : "transparent" }])}
    >
      <Text style={{ color: on ? colors.onPrimary : colors.textPrimary, fontSize: 15, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  page: { paddingHorizontal: 18, paddingVertical: 16 },
  surahHead: { borderWidth: 1, borderRadius: 12, paddingVertical: 8, gap: 2 },
  chip: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, minHeight: 40, justifyContent: "center" },
});
