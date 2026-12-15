// The panel for one ayah: bookmark, listen from here, tafsir and translation (shared by the
// page reader and the surah view). Notes are shown unchanged, labelled.
import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { loadNotes } from "@/content/notes";
import { RangeForm } from "@/features/audio/RangeForm";
import { markUsed } from "@/features/guide/store";
import { play } from "@/features/audio/player";
import { bookmarks, isBookmarked, readerPrefs, toggleBookmark } from "@/features/quran/reading";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Button, IconButton, Row, Txt, useArabicStyle } from "@/lib/ui";

export type Selected = { s: number; a: number; p: number };

/** Bookmark, tafsir and translation for one ayah. */
export function AyahSheet({ selected, onClose, surahLabel }: { selected: Selected | null; onClose: () => void; surahLabel: (n: number) => string }) {
  const { t, locale, colors } = usePrefs();
  const insets = useSafeAreaInsets();
  const prefs = readerPrefs.use();
  const marks = bookmarks.use();
  const ar = useArabicStyle();
  const nf = new Intl.NumberFormat(locale);
  const note = useMemo(() => (selected ? loadNotes(selected.s)[selected.a - 1] : null), [selected]);
  const [memorise, setMemorise] = useState(false);
  useEffect(() => setMemorise(false), [selected]);
  const r = t.quran.reader;
  const n = t.quran.notes;
  const marked = selected ? isBookmarked(marks, selected.s, selected.a) : false;
  return (
    <Modal visible={!!selected} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {selected && (
        <View style={{ flex: 1, backgroundColor: colors.bgPage, direction: locale === "ar" ? "rtl" : "ltr" }}>
          <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: insets.bottom + 24 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Txt size="large" style={{ flex: 1 }} accessibilityRole="header">
                {fill(r.selected, { surah: surahLabel(selected.s), n: nf.format(selected.a) })}
              </Txt>
              <IconButton icon="close" label={r.close} onPress={onClose} />
            </View>
            <Row>
              <Button kind={marked ? "primary" : "secondary"} icon="bookmark" label={marked ? r.unbookmark : r.bookmark} onPress={() => {
                markUsed("reader.bookmark");
                toggleBookmark(selected.s, selected.a, selected.p);
              }} />
              <Button
                icon="headphones"
                label={r.listen}
                onPress={() => {
                  void play({ surah: selected.s, ayah: selected.a });
                  onClose();
                }}
              />
              <Button
                icon="play"
                label={r.listenOnly}
                onPress={() => {
                  markUsed("reader.one");
                  // Only this ayah, once (the basmala first at the top of a surah).
                  void play({ surah: selected.s, ayah: selected.a, settings: { range: { surah: selected.s, from: selected.a, to: selected.a, loops: 1 } } });
                  onClose();
                }}
              />
              <Button icon="reset" label={r.memorise} onPress={() => setMemorise(!memorise)} />
            </Row>
            {memorise && <RangeForm key={`${selected.s}:${selected.a}`} surah={selected.s} ayah={selected.a} fresh onDone={onClose} />}
            <Row>
              <ToggleChip label={n.showTafsir} on={prefs.tafsir} onPress={() => {
                markUsed("reader.tafsir");
                readerPrefs.set({ ...prefs, tafsir: !prefs.tafsir });
              }} />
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
          </ScrollView>
        </View>
      )}
    </Modal>
  );
}

export function ToggleChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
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
  chip: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, minHeight: 40, justifyContent: "center" },
});
