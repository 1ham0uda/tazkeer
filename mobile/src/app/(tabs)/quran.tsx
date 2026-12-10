// Quran index: continue reading, bookmarks, surahs and juz. Works offline.
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { PAGE_COUNT, loadJuzStarts, loadSurahList } from "@/content/quran";
import { QURAN_FONT } from "@/features/quran/font";
import { bookmarks, lastPlace } from "@/features/quran/reading";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Button, Card, Choice, ListRow, Row, Screen, Txt, useArabicStyle } from "@/lib/ui";
import { SurahName } from "@/features/quran/SurahName";

const openPage = (page: number, s?: number, a?: number) => router.push({ pathname: "/quran/read", params: { page: String(page), ...(s && a ? { s: String(s), a: String(a) } : {}) } });

export default function QuranIndex() {
  const { t, locale, colors, rtl } = usePrefs();
  const [goTo, setGoTo] = useState("");
  const goPage = () => {
    const n = Number(goTo.trim().replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)));
    if (Number.isInteger(n) && n >= 1 && n <= PAGE_COUNT) openPage(n);
  };
  const q = t.quran;
  const nf = new Intl.NumberFormat(locale);
  const [view, setView] = useState<"surah" | "juz">("surah");
  const last = lastPlace.use();
  const marks = bookmarks.use();
  const surahs = loadSurahList();
  const ar = useArabicStyle();
  const surahName = (n: number) => (locale === "ar" ? `${q.surahAr} ${surahs[n - 1].ar}` : `${surahs[n - 1].tr}`);

  return (
    <Screen>
      <Txt size="title" accessibilityRole="header">{q.title}</Txt>
      <Txt tone="secondary">{q.lead}</Txt>
      <Row>
        <Button kind="primary" icon="book" label={last ? t.app.reader.continue : q.startReading} onPress={() => (last ? openPage(last.page, last.surah, last.ayah) : openPage(1))} />
        <Button icon="search" label={q.search.open} onPress={() => router.push("/quran/search")} />
        <Button icon="headphones" label={t.audio.title} onPress={() => router.push("/listen")} />
      </Row>
      {last && <Txt tone="secondary" size="small">{fill(t.app.reader.lastPlace, { surah: surahName(last.surah), page: nf.format(last.page) })}</Txt>}
      <Row>
        <TextInput
          value={goTo}
          onChangeText={setGoTo}
          onSubmitEditing={goPage}
          keyboardType="number-pad"
          maxLength={3}
          placeholder={`${q.goTo.label} (${nf.format(1)}–${nf.format(PAGE_COUNT)})`}
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel={q.goTo.label}
          style={StyleSheet.flatten([styles.input, { color: colors.textPrimary, borderColor: colors.controlOutline, textAlign: rtl ? "right" : "left" }])}
        />
        <Button label={q.goTo.go} onPress={goPage} disabled={!goTo.trim()} />
      </Row>

      {marks.length > 0 && (
        <Card>
          <Txt size="large" accessibilityRole="header">{t.app.reader.bookmarks}</Txt>
          {marks.map((b, i) => (
            <ListRow
              key={`${b.s}:${b.a}`}
              first={i === 0}
              icon="bookmark"
              title={fill(q.search.ayahRef, { surah: locale === "ar" ? surahs[b.s - 1].ar : surahs[b.s - 1].tr, ayah: nf.format(b.a) })}
              subtitle={fill(q.pageN, { n: nf.format(b.p) })}
              onPress={() => openPage(b.p, b.s, b.a)}
            />
          ))}
        </Card>
      )}

      <Row>
        <Choice label={q.bySurah} selected={view === "surah"} onPress={() => setView("surah")} />
        <Choice label={q.byJuz} selected={view === "juz"} onPress={() => setView("juz")} />
      </Row>

      <Card>
        {view === "surah"
          ? surahs.map((s, i) => (
              <ListRow
                key={s.n}
                first={i === 0}
                onPress={() => router.push({ pathname: "/quran/surah", params: { n: String(s.n) } })}
                title={
                  <View style={styles.titleRow}>
                    <View style={StyleSheet.flatten([styles.num, { borderColor: colors.brandAccent }])}>
                      <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: "600" }}>{nf.format(s.n)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <SurahName name={locale === "ar" ? s.ar : `${s.tr} · ${s.en}`} size={22} />
                      <Txt tone="secondary" size="small">
                        {s.type === "Meccan" ? q.meccan : q.medinan} · {fill(q.ayahCount, { n: nf.format(s.ayahs) })}
                      </Txt>
                    </View>
                    {locale === "en" && <Text style={StyleSheet.flatten([ar, { fontFamily: QURAN_FONT, fontSize: 22, color: colors.textPrimary }])}>{s.ar}</Text>}
                  </View>
                }
              />
            ))
          : loadJuzStarts().map((j, i) => (
              <ListRow key={j.juz} first={i === 0} title={fill(q.juz, { n: nf.format(j.juz) })} subtitle={fill(q.pageN, { n: nf.format(j.page) })} onPress={() => openPage(j.page)} />
            ))}
      </Card>
      <Txt tone="secondary" size="small">{t.app.reader.savedLocal}</Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  input: { flex: 1, minWidth: 140, borderWidth: 1.5, borderRadius: 12, minHeight: 48, paddingHorizontal: 14, fontSize: 17 },
  num: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
});
