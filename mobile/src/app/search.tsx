// One search across the app's sections (Quran, hadith, adhkar, Names of
// Allah), as on the website's search page, but on the phone with no
// connection. Each section shows its first matches and its total; its own
// search screen has the rest. Nothing typed is stored or sent.
import { matchAdhkar, matchNames } from "@tazkeer/core/search/sections";
import { queryWords } from "@tazkeer/core/search/lines";
import { router } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { loadCategories, MORNING_EVENING } from "@/content/adhkar";
import { bundledBooks } from "@/content/hadith";
import { loadNames } from "@/content/names";
import { loadSurahList } from "@/content/quran";
import { searchQuran } from "@/content/search";
import { useInstalled } from "@/features/hadith/pack";
import { findMatches, loadHits, type SearchHit } from "@/features/hadith/search";
import { ARABIC_FONT, QURAN_FONT } from "@/features/quran/font";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { SnipText } from "@/lib/SnipText";
import { Back, Button, Card, Screen, Txt, useArabicStyle } from "@/lib/ui";

const LIMIT = { quran: 4, hadith: 4, adhkar: 5, names: 6 };

type Result = {
  quran: ReturnType<typeof searchQuran>;
  hadith: { total: number; hits: SearchHit[] } | null;
  adhkar: ReturnType<typeof matchAdhkar>;
  names: ReturnType<typeof matchNames>;
};

export default function SiteSearch() {
  const { t, locale, colors, rtl } = usePrefs();
  const s = t.siteSearch;
  const nf = new Intl.NumberFormat(locale);
  const ar = useArabicStyle();
  const installed = useInstalled();
  const searchable = Object.entries(installed ?? {}).filter(([, v]) => v.search);
  const [query, setQuery] = useState("");
  const [asked, setAsked] = useState("");
  const [english, setEnglish] = useState(locale === "en");
  const [result, setResult] = useState<Result | "short" | null>(null);
  const [busy, setBusy] = useState(false);
  const surahs = loadSurahList();
  const books = Object.fromEntries(bundledBooks().map((b) => [b.slug, locale === "ar" ? b.ar : b.en]));
  const searchableKey = searchable.map(([k, v]) => `${k}@${v.version}`).join(",");

  useEffect(() => {
    if (!asked) return;
    const words = queryWords(asked);
    if (!words) return setResult("short");
    let live = true;
    setBusy(true);
    (async () => {
      const quran = searchQuran(asked, english);
      let hadith: Result["hadith"] = null;
      if (searchable.length) {
        try {
          const found = await findMatches(asked, searchable, english);
          if (found) hadith = { total: found.matches.length, hits: await loadHits(found.matches.slice(0, LIMIT.hadith), found.words) };
        } catch {
          hadith = null;
        }
      }
      if (live) setResult({ quran, hadith, adhkar: matchAdhkar(loadCategories(), words, english), names: matchNames(loadNames(), words) });
    })().finally(() => live && setBusy(false));
    return () => {
      live = false;
    };
    // searchableKey stands for `searchable`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked, english, searchableKey]);

  const r = result && result !== "short" ? result : null;
  const empty = !!r && !r.quran?.total && !r.hadith?.total && !r.adhkar.length && !r.names.length;
  const count = (n: number) => fill(s.count, { n: nf.format(n) });
  const surahName = (n: number) => (locale === "ar" ? surahs[n - 1].ar : surahs[n - 1].tr) // the template adds "سورة";
  const ltrText = { writingDirection: "ltr" as const, textAlign: (rtl ? "right" : "left") as "right" | "left", fontSize: 16, lineHeight: 24, color: colors.textPrimary };

  return (
    <Screen>
      <Back />
      <Txt size="title" accessibilityRole="header">{s.title}</Txt>
      <Txt tone="secondary">{s.lead}</Txt>
      <TextInput
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={() => setAsked(query.trim())}
        placeholder={s.placeholder}
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel={s.label}
        returnKeyType="search"
        autoCorrect={false}
        autoFocus
        maxLength={200}
        style={StyleSheet.flatten([styles.input, { color: colors.textPrimary, borderColor: colors.controlOutline, backgroundColor: colors.bgSurface, textAlign: rtl ? "right" : "left" }])}
      />
      <View style={styles.switchRow}>
        <Txt style={{ flex: 1 }}>{t.app.reader.includeEnglish}</Txt>
        <Switch value={english} onValueChange={setEnglish} trackColor={{ true: colors.brandPrimary, false: colors.borderSubtle }} ios_backgroundColor={colors.borderSubtle} />
      </View>
      <Txt tone="secondary" size="small">{s.note}</Txt>

      {result === "short" && <Txt tone="secondary">{s.tooShort}</Txt>}
      {busy && !r && <Txt tone="secondary">{s.loading}</Txt>}
      {empty && <Txt accessibilityLiveRegion="polite">{s.noneAll}</Txt>}

      {r && !empty && (
        <>
          {!!r.quran?.total && (
            <Section title={t.nav.quran} count={count(r.quran.total)} more={r.quran.total > LIMIT.quran ? () => router.push({ pathname: "/quran/search", params: { q: asked } }) : undefined}>
              {r.quran.hits.slice(0, LIMIT.quran).map((h, i) => (
                <Hit key={`${h.s}:${h.a}`} first={i === 0} onPress={() => router.push({ pathname: "/quran/read", params: { page: String(h.p), s: String(h.s), a: String(h.a) } })}>
                  <Txt tone="secondary" size="small" style={styles.ref}>{`${fill(t.quran.search.ayahRef, { surah: surahName(h.s), ayah: nf.format(h.a) })}${h.lang === "en" ? ` · ${s.inTranslation}` : ""}`}</Txt>
                  <Text numberOfLines={3} style={StyleSheet.flatten([ar, { fontFamily: QURAN_FONT, fontSize: 20, lineHeight: 38, color: colors.textPrimary }])}>{h.text}</Text>
                </Hit>
              ))}
            </Section>
          )}

          {r.hadith && r.hadith.total > 0 && (
            <Section title={t.nav.hadith} count={count(r.hadith.total)} more={r.hadith.total > LIMIT.hadith ? () => router.push({ pathname: "/hadith/search", params: { q: asked } }) : undefined}>
              {r.hadith.hits.map((h, i) => (
                <Hit key={`${h.slug}:${h.n}`} first={i === 0} onPress={() => router.push({ pathname: "/hadith/[book]/[chapter]", params: { book: h.slug, chapter: String(h.chapter), n: String(h.n) } })}>
                  <Txt tone="secondary" size="small" style={styles.ref}>{`${books[h.slug] ?? h.slug} · ${fill(t.hadith.copyNumber, { n: nf.format(h.n) })}${h.lang === "en" ? ` · ${s.inTranslation}` : ""}`}</Txt>
                  <SnipText snip={h} style={h.lang === "ar" ? StyleSheet.flatten([ar, { fontFamily: ARABIC_FONT, fontSize: 18, lineHeight: 32, color: colors.textPrimary }]) : ltrText} />
                </Hit>
              ))}
            </Section>
          )}
          {searchable.length < bundledBooks().length && (
            <Txt tone="secondary" size="small">{`${t.nav.hadith}: ${searchable.length ? t.app.hadithPack.searchOnlyDownloaded : t.app.hadithPack.searchNeedsDownload}`}</Txt>
          )}

          {r.adhkar.length > 0 && (
            <Section title={t.nav.adhkar} count={count(r.adhkar.length)}>
              {r.adhkar.slice(0, LIMIT.adhkar).map((h, i) => (
                <Hit
                  key={`${h.chapter}:${h.dhikr}`}
                  first={i === 0}
                  onPress={() =>
                    router.push({ pathname: "/adhkar/[id]", params: { id: h.chapter === MORNING_EVENING ? "morning" : String(h.chapter), ...(h.dhikr !== null ? { d: String(h.dhikr) } : {}) } })
                  }
                >
                  <Txt tone="secondary" size="small" style={styles.ref}>{h.dhikr === null ? `${s.chapterMatch} · ${h.title}` : h.title}</Txt>
                  {h.snip && <SnipText snip={h.snip} style={h.lang === "ar" ? StyleSheet.flatten([ar, { fontFamily: ARABIC_FONT, fontSize: 18, lineHeight: 32, color: colors.textPrimary }]) : ltrText} />}
                </Hit>
              ))}
              {r.adhkar.length > LIMIT.adhkar && <Txt tone="secondary" size="small">{fill(s.moreHere, { n: nf.format(r.adhkar.length - LIMIT.adhkar) })}</Txt>}
            </Section>
          )}

          {r.names.length > 0 && (
            <Section title={t.nav.names} count={count(r.names.length)}>
              {r.names.slice(0, LIMIT.names).map((h, i) => (
                <Hit key={h.id} first={i === 0} onPress={() => router.push({ pathname: "/names/[id]", params: { id: String(h.id) } })}>
                  <Text style={StyleSheet.flatten([ar, { fontFamily: ARABIC_FONT, fontSize: 22, lineHeight: 38, color: colors.textPrimary }])}>{h.ar}</Text>
                  {h.meaning && <SnipText snip={h.meaning} style={StyleSheet.flatten([ar, { fontSize: 15, lineHeight: 24, color: colors.textSecondary }])} />}
                </Hit>
              ))}
              {r.names.length > LIMIT.names && <Txt tone="secondary" size="small">{fill(s.moreHere, { n: nf.format(r.names.length - LIMIT.names) })}</Txt>}
            </Section>
          )}
        </>
      )}
    </Screen>
  );
}

function Section({ title, count, more, children }: { title: string; count: string; more?: () => void; children: ReactNode }) {
  const { t } = usePrefs();
  return (
    <Card>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
        <Txt size="large" accessibilityRole="header" style={{ flex: 1 }}>{title}</Txt>
        <Txt tone="secondary" size="small">{count}</Txt>
      </View>
      {children}
      {more && <Button kind="link" label={t.siteSearch.seeAll} onPress={more} />}
    </Card>
  );
}

function Hit({ first, onPress, children }: { first: boolean; onPress: () => void; children: ReactNode }) {
  const { colors } = usePrefs();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => StyleSheet.flatten([styles.hit, { borderTopWidth: first ? 0 : StyleSheet.hairlineWidth, borderColor: colors.borderSubtle, opacity: pressed ? 0.7 : 1 }])}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1.5, borderRadius: 12, minHeight: 50, paddingHorizontal: 14, fontSize: 18 },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  hit: { paddingVertical: 12, gap: 4 },
  ref: { fontWeight: "600" },
});
