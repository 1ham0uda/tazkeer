// One downloaded hadith book: its chapters, and go to a hadith by number.
import { chapterOf } from "@tazkeer/core/hadith/pack";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, TextInput } from "react-native";
import { HadithSource } from "@/features/hadith/HadithSource";
import { useBook } from "@/features/hadith/useBook";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, ListRow, Note, Row, Screen, Txt } from "@/lib/ui";

export default function HadithBook() {
  const { book: slug } = useLocalSearchParams<{ book: string }>();
  const { t, locale, colors, rtl } = usePrefs();
  const h = t.hadith;
  const nf = new Intl.NumberFormat(locale);
  const state = useBook(slug);
  const [number, setNumber] = useState("");
  const [invalid, setInvalid] = useState(false);

  if (state.status !== "ready") {
    return (
      <Screen>
        <Back />
        {state.status === "loading" && <Txt tone="secondary">{t.tracker.loading}</Txt>}
        {state.status === "error" && <Note tone="warning">{state.code === "offline" ? t.app.hadithPack.readOffline : t.app.hadithPack.errors[state.code]}</Note>}
        {state.status === "error" && (state.code === "offline" || state.code === "server") && <Button label={t.app.hadithPack.retry} onPress={state.retry} />}
        {state.status === "missing" && <Note>{t.app.hadithPack.notOnPhone}</Note>}
        {state.status !== "loading" && <Button label={h.back} onPress={() => router.replace("/hadith")} />}
      </Screen>
    );
  }
  const { book, source } = state;
  const open = (chapter: number, n?: number) =>
    router.push({ pathname: "/hadith/[book]/[chapter]", params: { book: slug, chapter: String(chapter), ...(n ? { n: String(n) } : {}) } });
  const goTo = () => {
    const n = Number(number.trim().replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)));
    const c = Number.isInteger(n) ? chapterOf(book, n) : null;
    setInvalid(!c);
    if (c) open(c.i, n);
  };

  return (
    <Screen>
      <Back />
      <Txt size="title" accessibilityRole="header">{locale === "ar" ? book.ar : book.en}</Txt>
      <Txt tone="secondary">{`${locale === "ar" ? book.authorAr : book.authorEn} · ${fill(h.hadithCount, { n: nf.format(book.count) })}`}</Txt>
      {source.online && (
        <Note>
          <Txt>{t.app.hadithPack.onlineNote}</Txt>
          <Button kind="link" icon="download" label={t.app.hadithPack.download} onPress={() => router.push("/hadith")} />
        </Note>
      )}

      <Card>
        <Txt style={{ fontWeight: "600" }}>{h.goTo}</Txt>
        <Row>
          <TextInput
            value={number}
            onChangeText={(v) => {
              setNumber(v);
              setInvalid(false);
            }}
            keyboardType="number-pad"
            maxLength={6}
            onSubmitEditing={goTo}
            accessibilityLabel={h.goToLabel}
            placeholder={h.goToLabel}
            placeholderTextColor={colors.textSecondary}
            style={StyleSheet.flatten([styles.input, { color: colors.textPrimary, borderColor: colors.controlOutline, textAlign: rtl ? "right" : "left" }])}
          />
          <Button kind="primary" label={h.goToButton} onPress={goTo} disabled={!number.trim()} />
        </Row>
        {invalid && <Txt tone="secondary" accessibilityLiveRegion="polite">{fill(h.goToInvalid, { max: nf.format(book.count) })}</Txt>}
        <Txt tone="secondary" size="small">{h.numberNote}</Txt>
      </Card>

      <Txt size="large" accessibilityRole="header">{`${h.chapters} · ${fill(h.chapterCount, { n: nf.format(book.chapters.length) })}`}</Txt>
      <Card>
        {book.chapters.map((c, i) => (
          <ListRow
            key={c.i}
            first={i === 0}
            title={locale === "ar" ? c.ar : c.en}
            subtitle={`${nf.format(c.i)} · ${fill(h.range, { first: nf.format(c.first), last: nf.format(c.last) })}`}
            onPress={() => open(c.i)}
          />
        ))}
      </Card>
      <HadithSource meta={source.manifest} />
    </Screen>
  );
}

const styles = StyleSheet.create({ input: { flex: 1, minWidth: 120, borderWidth: 1.5, borderRadius: 12, minHeight: 48, paddingHorizontal: 14, fontSize: 17 } });
