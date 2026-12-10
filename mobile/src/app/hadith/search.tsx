// Hadith search on the phone, over downloaded books with search files.
// Nothing typed is stored or sent.
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { HadithPackError, useInstalled } from "@/features/hadith/pack";
import { findMatches, loadHits, PAGE, type Match, type SearchHit } from "@/features/hadith/search";
import { bundledBooks } from "@/content/hadith";
import { ARABIC_FONT } from "@/features/quran/font";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, Choice, Note, Row, Screen, Txt, useArabicStyle } from "@/lib/ui";

type Result = { words: string[]; matches: Match[]; hits: SearchHit[] } | "short" | null;

export default function HadithSearch() {
  const { t, locale, colors, rtl } = usePrefs();
  const s = t.hadith.search;
  const nf = new Intl.NumberFormat(locale);
  const ar = useArabicStyle();
  const installed = useInstalled();
  const searchable = Object.entries(installed ?? {}).filter(([, v]) => v.search);
  const { q } = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(q ?? "");
  const [submitted, setSubmitted] = useState(q ?? "");
  const [book, setBook] = useState<string | null>(null);
  const [english, setEnglish] = useState(locale === "en");
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const names = Object.fromEntries(bundledBooks().map((b) => [b.slug, locale === "ar" ? b.ar : b.en]));
  const scope = searchable.filter(([slug]) => !book || slug === book);
  const scopeKey = scope.map(([slug, v]) => `${slug}@${v.version}`).join(",");

  useEffect(() => {
    if (!submitted) return setResult(null);
    let live = true;
    setBusy(true);
    setFailed(false);
    (async () => {
      const found = await findMatches(submitted, scope, english);
      if (!found) return live && setResult("short");
      const hits = await loadHits(found.matches.slice(0, PAGE), found.words);
      if (live) setResult({ ...found, hits });
    })()
      .catch((e) => live && (setFailed(true), e instanceof HadithPackError || console.warn(e)))
      .finally(() => live && setBusy(false));
    return () => {
      live = false;
    };
    // scopeKey stands for `scope`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted, english, scopeKey]);

  const more = async () => {
    if (!result || result === "short") return;
    setBusy(true);
    try {
      const next = await loadHits(result.matches.slice(result.hits.length, result.hits.length + PAGE), result.words);
      setResult({ ...result, hits: [...result.hits, ...next] });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Back />
      <Txt size="title" accessibilityRole="header">{s.title}</Txt>
      {searchable.length === 0 ? (
        <Note>{t.app.hadithPack.searchNeedsDownload}</Note>
      ) : (
        <>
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
          {searchable.length > 1 && (
            <View style={{ gap: 8 }}>
              <Txt tone="secondary" size="small">{s.bookLabel}</Txt>
              <Row>
                <Choice label={s.allBooks} selected={!book} onPress={() => setBook(null)} />
                {searchable.map(([slug]) => (
                  <Choice key={slug} label={names[slug] ?? slug} selected={book === slug} onPress={() => setBook(slug)} />
                ))}
              </Row>
            </View>
          )}
          <View style={styles.switchRow}>
            <Txt style={{ flex: 1 }}>{t.app.reader.includeEnglish}</Txt>
            <Switch value={english} onValueChange={setEnglish} trackColor={{ true: colors.brandPrimary, false: colors.borderSubtle }} ios_backgroundColor={colors.borderSubtle} />
          </View>
          {searchable.length < bundledBooks().length && <Txt tone="secondary" size="small">{t.app.hadithPack.searchOnlyDownloaded}</Txt>}
        </>
      )}

      {busy && !result && <Txt tone="secondary">{s.loading}</Txt>}
      {failed && <Note tone="warning">{t.app.hadithPack.errors.damaged}</Note>}
      {result === "short" && <Txt tone="secondary">{s.tooShort}</Txt>}
      {result && result !== "short" && (
        <>
          <Txt tone="secondary" accessibilityLiveRegion="polite">{result.matches.length ? fill(s.total, { n: nf.format(result.matches.length) }) : s.none}</Txt>
          {result.hits.length > 0 && (
            <Card>
              {result.hits.map((h, i) => (
                <Pressable
                  key={`${h.slug}:${h.n}`}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: "/hadith/[book]/[chapter]", params: { book: h.slug, chapter: String(h.chapter), n: String(h.n) } })}
                  style={({ pressed }) => StyleSheet.flatten([styles.hit, { borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderColor: colors.borderSubtle, opacity: pressed ? 0.7 : 1 }])}
                >
                  <Txt tone="secondary" size="small" style={{ fontWeight: "600" }}>
                    {`${names[h.slug] ?? h.slug} · ${fill(t.hadith.copyNumber, { n: nf.format(h.n) })}${h.lang === "en" ? ` · ${s.inEnglish}` : ""}`}
                  </Txt>
                  <Text
                    style={
                      h.lang === "ar"
                        ? StyleSheet.flatten([ar, { fontFamily: ARABIC_FONT, fontSize: 19, lineHeight: 34, color: colors.textPrimary }])
                        : { writingDirection: "ltr", textAlign: rtl ? "right" : "left", fontSize: 16, lineHeight: 24, color: colors.textPrimary }
                    }
                  >
                    {h.cutStart ? "… " : ""}
                    {h.hl ? (
                      <>
                        {h.text.slice(0, h.hl[0])}
                        <Text style={{ backgroundColor: colors.brandAccent + "55" }}>{h.text.slice(h.hl[0], h.hl[1])}</Text>
                        {h.text.slice(h.hl[1])}
                      </>
                    ) : (
                      h.text
                    )}
                    {h.cutEnd ? " …" : ""}
                  </Text>
                </Pressable>
              ))}
            </Card>
          )}
          {result.hits.length < result.matches.length && <Button label={s.more} onPress={() => void more()} disabled={busy} />}
        </>
      )}
      <Txt tone="secondary" size="small">{s.note}</Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1.5, borderRadius: 12, minHeight: 50, paddingHorizontal: 14, fontSize: 18 },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  hit: { paddingVertical: 12, gap: 4 },
});
