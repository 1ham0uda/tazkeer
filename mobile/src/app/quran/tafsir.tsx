// A surah's tafsir (al-Muyassar) and English translation (Rowwad), ayah by
// ayah, as on the website's tafsir page. Notes are shown unchanged and
// labelled; the translation is never presented as the Arabic text.
import { openSurah } from "@/features/quran/open";
import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SURAH_COUNT } from "@tazkeer/core/quran/pages";
import { loadNotes } from "@/content/notes";
import { loadSurah, loadSurahList } from "@/content/quran";
import { ToggleChip } from "@/features/quran/AyahSheet";
import { QURAN_FONT, ayahMarker } from "@/features/quran/font";
import { readerPrefs } from "@/features/quran/reading";
import { NotesSourceNote } from "@/features/quran/SourceNotes";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, Row, Screen, Txt, useArabicStyle } from "@/lib/ui";

export default function SurahTafsir() {
  const params = useLocalSearchParams<{ n: string }>();
  const n = Math.min(SURAH_COUNT, Math.max(1, Number(params.n) || 1));
  const { t, locale, colors } = usePrefs();
  const q = t.quran;
  const prefs = readerPrefs.use();
  const ar = useArabicStyle();
  const info = loadSurahList()[n - 1];
  const data = loadSurah(n);
  const notes = loadNotes(n);
  const ltr = { writingDirection: "ltr" as const, textAlign: (locale === "ar" ? "right" : "left") as "right" | "left" };

  return (
    <Screen>
      <Back />
      <Text style={{ fontFamily: QURAN_FONT, fontSize: 30, lineHeight: 52, color: colors.textPrimary, textAlign: "center" }} accessibilityRole="header">
        {`${q.surahAr} ${info.ar}`}
      </Text>
      <Txt tone="secondary" style={{ textAlign: "center" }}>{q.notes.title}</Txt>
      <Row>
        <ToggleChip label={q.notes.showTafsir} on={prefs.tafsir} onPress={() => readerPrefs.set({ ...prefs, tafsir: !prefs.tafsir })} />
        <ToggleChip label={q.notes.showTranslation} on={prefs.translation} onPress={() => readerPrefs.set({ ...prefs, translation: !prefs.translation })} />
      </Row>

      {data.ayahs.map((a, i) => {
        const note = notes[i];
        return (
          <Card key={a.n}>
            <Text style={{ fontFamily: QURAN_FONT, fontSize: 24, lineHeight: 46, color: colors.textPrimary, textAlign: "justify", writingDirection: "rtl" }}>
              {a.text}
              <Text style={{ color: colors.brandAccent }}>{` ${ayahMarker(a.n)}`}</Text>
            </Text>
            {note && prefs.tafsir && (
              <View style={{ gap: 4 }}>
                <Txt tone="secondary" size="small" style={{ fontWeight: "600" }}>{q.notes.tafsirLabel}</Txt>
                <Text style={StyleSheet.flatten([ar, { color: colors.textPrimary, fontSize: 18, lineHeight: 32 }])}>{note.tafsir}</Text>
              </View>
            )}
            {note && prefs.translation && (
              <View style={{ gap: 4 }}>
                <Txt tone="secondary" size="small" style={{ fontWeight: "600" }}>{q.notes.translationLabel}</Txt>
                <Text style={{ ...ltr, color: colors.textPrimary, fontSize: 16, lineHeight: 26 }}>{note.en}</Text>
                {note.fn ? (
                  <>
                    <Txt tone="secondary" size="small">{q.notes.footnotes}</Txt>
                    <Text style={{ ...ltr, color: colors.textSecondary, fontSize: 14, lineHeight: 22 }}>{note.fn}</Text>
                  </>
                ) : null}
              </View>
            )}
          </Card>
        );
      })}

      <Button label={q.notes.backToSurah} icon="chevron-start" onPress={() => (router.canGoBack() ? router.back() : openSurah(n, undefined, "replace"))} />
      <NotesSourceNote />
    </Screen>
  );
}
