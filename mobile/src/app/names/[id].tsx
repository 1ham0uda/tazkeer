// One name: meaning, the book's explanation and its evidence, quoted unchanged.
import { router, useLocalSearchParams } from "expo-router";
import type { ReactNode } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { findByPlain, loadName, loadNames, namesManifest } from "@/content/names";
import { loadSurahList, pageOf } from "@/content/quran";
import { ARABIC_FONT, QURAN_FONT, ayahMarker } from "@/features/quran/font";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, Row, Screen, Txt, useArabicStyle } from "@/lib/ui";

export default function NameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, locale, colors } = usePrefs();
  const ar = useArabicStyle();
  const nf = new Intl.NumberFormat(locale);
  const n = loadName(Number(id));
  if (!n) return <Screen><Back /></Screen>;
  const nt = t.names;
  const body = StyleSheet.flatten([ar, { fontFamily: ARABIC_FONT, fontSize: 19, lineHeight: 36, color: colors.textPrimary }]);
  const count = loadNames().length;
  const surahs = loadSurahList();
  const surahName = (s: number) => (locale === "ar" ? surahs[s - 1].ar : surahs[s - 1].tr);
  const go = (to: number) => router.replace({ pathname: "/names/[id]", params: { id: String(to) } });
  const m = namesManifest().names;
  const [before, after] = fill(nt.source, { book: m.book.ar, author: m.book.authorAr, version: m.edition.source_version.replace("commit-", ""), repo: "\u0000" }).split("\u0000");

  const section = (title: string, children: ReactNode) => (
    <Card>
      <Txt size="large" accessibilityRole="header">{title}</Txt>
      {children}
    </Card>
  );

  return (
    <Screen>
      <Back />
      <Text accessibilityRole="header" style={StyleSheet.flatten([ar, { fontFamily: ARABIC_FONT, fontSize: 40, lineHeight: 70, color: colors.textPrimary }])}>{n.ar}</Text>
      {section(nt.meaning, <Text style={body}>{n.meaning}</Text>)}
      {section(nt.explanation, <><Text style={body}>{n.explanation}</Text><Txt tone="secondary" size="small">{nt.explanationNote}</Txt></>)}
      {n.quran.length > 0 &&
        section(
          nt.quran,
          n.quran.map((q, i) => (
            <View key={i} style={{ gap: 4, paddingTop: i ? 8 : 0 }}>
              {q.ayahs?.length ? (
                <Text style={StyleSheet.flatten([ar, { fontFamily: QURAN_FONT, fontSize: 22, lineHeight: 44, color: colors.textPrimary }])}>
                  {q.ayahs.map((a) => `${a.text} ${ayahMarker(a.n)} `).join("")}
                </Text>
              ) : (
                <Text style={body}>{q.ref}</Text>
              )}
              {q.s && q.a ? (
                <Button
                  kind="link"
                  label={`${q.a2 ? fill(nt.ayahRange, { surah: surahName(q.s), from: nf.format(q.a), to: nf.format(q.a2) }) : fill(nt.ayahRef, { surah: surahName(q.s), ayah: nf.format(q.a) })} · ${nt.openInQuran}`}
                  onPress={() => router.push({ pathname: "/quran/read", params: { page: String(pageOf(q.s!, q.a)), s: String(q.s), a: String(q.a) } })}
                />
              ) : (
                <Txt tone="secondary" size="small">{nt.refOnly}</Txt>
              )}
            </View>
          )),
        )}
      {n.hadith.length > 0 &&
        section(
          nt.hadith,
          n.hadith.map((h, i) => (
            <View key={i} style={{ gap: 2 }}>
              <Text style={body}>{h.text}</Text>
              {h.ref ? <Text style={StyleSheet.flatten([ar, { color: colors.textSecondary, fontSize: 14 }])}>{h.ref}</Text> : null}
            </View>
          )),
        )}
      {n.statements.length > 0 && section(nt.statements, n.statements.map((s, i) => <Text key={i} style={body}>{s}</Text>))}
      {n.related.length > 0 &&
        section(
          nt.related,
          <Row>
            {n.related.map((r) => {
              const target = findByPlain(r);
              return target ? <Button key={r} label={r} onPress={() => go(target.id)} /> : <Text key={r} style={body}>{r}</Text>;
            })}
          </Row>,
        )}
      {n.sources.length > 0 && section(nt.sources, n.sources.map((s, i) => <Text key={i} style={StyleSheet.flatten([body, { fontSize: 15, lineHeight: 26 }])}>{s}</Text>))}
      {n.book.page && n.book.chapter ? <Txt tone="secondary" size="small">{fill(nt.bookRef, { chapter: n.book.chapter, page: nf.format(n.book.page) })}</Txt> : null}
      {n.book.url ? <Button kind="link" label={nt.bookLink} onPress={() => void Linking.openURL(n.book.url!)} /> : null}
      <Row>
        <Button icon="chevron-start" label={nt.prev} disabled={n.id <= 1} onPress={() => go(n.id - 1)} />
        <Button label={nt.next} disabled={n.id >= count} onPress={() => go(n.id + 1)} />
      </Row>
      <Txt tone="secondary" size="small">
        {before}
        <Text style={{ color: colors.link, textDecorationLine: "underline" }} onPress={() => void Linking.openURL("https://github.com/rn0x/Names_Of_Allah_Json")}>Names_Of_Allah_Json</Text>
        {after}
      </Txt>
      <Txt tone="secondary" size="small">{nt.reviewNote}</Txt>
      <Button kind="link" label={t.app.report} onPress={() => void Linking.openURL(`https://tazkeer.app/${locale}/contact`)} />
    </Screen>
  );
}
