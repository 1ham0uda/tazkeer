// Quran search on the phone (no connection needed). Nothing typed is stored.
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { loadSurahList } from "@/content/quran";
import { MAX_HITS, searchQuran } from "@/content/search";
import { QURAN_FONT } from "@/features/quran/font";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Card, Screen, Txt, useArabicStyle } from "@/lib/ui";

export default function QuranSearch() {
  const { t, locale, colors, rtl } = usePrefs();
  const s = t.quran.search;
  const { q } = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(q ?? "");
  const [submitted, setSubmitted] = useState(q ?? "");
  const [english, setEnglish] = useState(locale === "en");
  const result = useMemo(() => (submitted ? searchQuran(submitted, english) : null), [submitted, english]);
  const nf = new Intl.NumberFormat(locale);
  const surahs = loadSurahList();
  const ar = useArabicStyle();
  const surahName = (n: number) => (locale === "ar" ? surahs[n - 1].ar : surahs[n - 1].tr) // the template adds "سورة";

  return (
    <Screen>
      <Back />
      <Txt size="title" accessibilityRole="header">{s.title}</Txt>
      <TextInput
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={() => setSubmitted(query.trim())}
        placeholder={s.placeholder}
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel={s.label}
        returnKeyType="search"
        autoCorrect={false}
        autoFocus={!q}
        style={StyleSheet.flatten([styles.input, { color: colors.textPrimary, borderColor: colors.controlOutline, backgroundColor: colors.bgSurface, textAlign: rtl ? "right" : "left" }])}
      />
      <View style={styles.switchRow}>
        <Txt style={{ flex: 1 }}>{t.app.reader.includeEnglish}</Txt>
        <Switch value={english} onValueChange={setEnglish} trackColor={{ true: colors.brandPrimary, false: colors.borderSubtle }} ios_backgroundColor={colors.borderSubtle} />
      </View>

      {submitted !== "" && result === null && <Txt tone="secondary">{s.tooShort}</Txt>}
      {result && (
        <>
          <Txt tone="secondary" accessibilityLiveRegion="polite">
            {result.total ? fill(s.total, { n: nf.format(result.total) }) : s.none}
            {result.total > MAX_HITS ? ` ${fill(t.app.reader.firstN, { n: nf.format(MAX_HITS) })}` : ""}
          </Txt>
          {result.hits.length > 0 && (
            <Card>
              {result.hits.map((h, i) => (
                <Pressable
                  key={`${h.s}:${h.a}`}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: "/quran/read", params: { page: String(h.p), s: String(h.s), a: String(h.a) } })}
                  style={({ pressed }) => StyleSheet.flatten([styles.hit, { borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderColor: colors.borderSubtle, opacity: pressed ? 0.7 : 1 }])}
                >
                  <Txt tone="secondary" size="small" style={{ fontWeight: "600" }}>
                    {fill(s.ayahRef, { surah: surahName(h.s), ayah: nf.format(h.a) })}
                    {h.lang === "en" ? ` · ${s.inTranslation}` : ""}
                  </Txt>
                  <Text style={StyleSheet.flatten([ar, { fontFamily: QURAN_FONT, fontSize: 22, lineHeight: 42, color: colors.textPrimary }])}>{h.text}</Text>
                </Pressable>
              ))}
            </Card>
          )}
        </>
      )}
      <Txt tone="secondary" size="small">{t.app.reader.searchNote}</Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1.5, borderRadius: 12, minHeight: 50, paddingHorizontal: 14, fontSize: 18 },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  hit: { paddingVertical: 12, gap: 4 },
});
