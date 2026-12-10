// One chapter of a downloaded hadith book, 40 hadiths per page as on the
// website. The Arabic text and the English translation are shown unchanged;
// the translation is labelled and never shown as the original.
import { useKeepAwake } from "expo-keep-awake";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Share, StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Hadith } from "@tazkeer/core/hadith/pack";
import { hadithId } from "@tazkeer/core/hadith/ids";
import { localDate } from "@tazkeer/core/tracker/definitions";
import { HadithSource } from "@/features/hadith/HadithSource";
import { TrackCheck } from "@/features/tracker/TrackCheck";
import { HadithPackError, loadChapter, type PackError } from "@/features/hadith/pack";
import { useBook } from "@/features/hadith/useBook";
import { ARABIC_FONT } from "@/features/quran/font";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { SITE } from "@/lib/site";
import { createStore } from "@/lib/store";
import { Back, Button, Card, Choice, Note, Row, Screen, Txt, useArabicStyle } from "@/lib/ui";

/** Hadiths per page inside a chapter, as on the website (web/src/features/hadith/content.ts). */
const PART_SIZE = 40;

/** null = follow the app language (English shows the translation). */
const showTranslation = createStore<boolean | null>("tazkeer-hadith-reader-v1", (v) => (typeof v === "boolean" ? v : null));

export default function HadithChapter() {
  // The screen stays on while reading (a phone-only addition).
  useKeepAwake();
  const params = useLocalSearchParams<{ book: string; chapter: string; n?: string }>();
  const slug = params.book;
  const chapterNo = Number(params.chapter);
  const target = params.n ? Number(params.n) : null;
  const { t, locale, colors } = usePrefs();
  const h = t.hadith;
  const nf = new Intl.NumberFormat(locale);
  const ar = useArabicStyle();
  const state = useBook(slug);
  const [hadiths, setHadiths] = useState<Hadith[] | null>(null);
  const [failure, setFailure] = useState<PackError | null>(null);
  const [part, setPart] = useState(1);
  const translation = showTranslation.use() ?? locale === "en";
  const scroll = useRef<ScrollViewInstance>(null);
  const insets = useSafeAreaInsets();

  const version = state.status === "ready" ? state.source.version : null;
  const online = state.status === "ready" && state.source.online;
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!version) return;
    let live = true;
    setHadiths(null);
    setFailure(null);
    loadChapter(slug, version, chapterNo, online)
      .then((list) => {
        if (!live) return;
        setHadiths(list);
        const at = target ? list.findIndex((x) => x.n === target) : -1;
        setPart(at >= 0 ? Math.floor(at / PART_SIZE) + 1 : 1);
      })
      .catch((e) => live && setFailure(e instanceof HadithPackError ? e.code : "damaged"));
    return () => {
      live = false;
    };
  }, [slug, version, online, chapterNo, target, attempt]);

  if (state.status !== "ready" || failure) {
    const code = failure ?? (state.status === "error" ? state.code : null);
    return (
      <Screen>
        <Back />
        {code && <Note tone="warning">{code === "offline" ? t.app.hadithPack.readOffline : t.app.hadithPack.errors[code]}</Note>}
        {(code === "offline" || code === "server") && (
          <Button
            label={t.app.hadithPack.retry}
            onPress={() => {
              setFailure(null);
              if (state.status === "ready") setAttempt((n) => n + 1);
              else state.retry();
            }}
          />
        )}
        {state.status === "missing" && <Note>{t.app.hadithPack.notOnPhone}</Note>}
        {(code || state.status === "missing") && <Button label={h.back} onPress={() => router.replace("/hadith")} />}
      </Screen>
    );
  }

  const { book } = state;
  const index = book.chapters.findIndex((c) => c.i === chapterNo);
  const chapter = book.chapters[index];
  if (!chapter) return <Screen><Back /></Screen>;
  const prev = book.chapters[index - 1];
  const next = book.chapters[index + 1];
  const parts = Math.max(1, Math.ceil(chapter.count / PART_SIZE));
  const shown = hadiths?.slice((part - 1) * PART_SIZE, part * PART_SIZE) ?? [];
  const bookName = locale === "ar" ? book.ar : book.en;
  const goPart = (p: number) => {
    setPart(p);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const goChapter = (i: number) => router.replace({ pathname: "/hadith/[book]/[chapter]", params: { book: slug, chapter: String(i) } });
  const share = (x: Hadith) =>
    void Share.share({ message: `${x.ar}\n\n${bookName} · ${fill(h.copyNumber, { n: nf.format(x.n) })}\n${SITE}/${locale}/hadith/${slug}/n/${x.n}` });

  return (
    <Screen scrollRef={scroll}>
      <Back />
      <Txt tone="secondary">{bookName}</Txt>
      <Txt size="title" accessibilityRole="header">{locale === "ar" ? chapter.ar : chapter.en}</Txt>
      <Txt tone="secondary" size="small">{fill(h.range, { first: nf.format(chapter.first), last: nf.format(chapter.last) })}</Txt>
      <Row>
        <Choice label={t.app.hadithPack.showTranslation} selected={translation} onPress={() => showTranslation.set(!translation)} />
      </Row>
      {parts > 1 && <Txt tone="secondary" size="small">{fill(h.part, { n: nf.format(part), total: nf.format(parts) })}</Txt>}

      {!hadiths ? null : (
        shown.map((x) => (
          <View
            key={x.n}
            onLayout={(e) => {
              if (x.n === target) scroll.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - insets.top - 12), animated: false });
            }}
          >
            <Card style={x.n === target ? { borderColor: colors.brandAccent, borderWidth: 2 } : undefined}>
              <View style={styles.head}>
                <Txt tone="secondary" size="small" style={{ flex: 1 }}>{fill(h.copyNumber, { n: nf.format(x.n) })}</Txt>
                <Button kind="link" label={t.app.hadithPack.share} onPress={() => share(x)} />
                <TrackCheck entry={{ kind: "hadith", ref: hadithId(slug, x.n), period: "", on: localDate() }} label={h.read} a11yLabel={fill(h.readLabel, { n: nf.format(x.n) })} />
              </View>
              <Text selectable style={StyleSheet.flatten([ar, { fontFamily: ARABIC_FONT, fontSize: 22, lineHeight: 42, color: colors.textPrimary }])}>{x.ar}</Text>
              {translation && (
                <View style={{ gap: 4 }}>
                  <Txt tone="secondary" size="small" style={{ fontWeight: "600" }}>{`${h.translation} · ${h.translatorUnknown}`}</Txt>
                  {x.en || x.nr ? (
                    <Text selectable style={{ writingDirection: "ltr", textAlign: locale === "ar" ? "right" : "left", fontSize: 16, lineHeight: 25, color: colors.textPrimary }}>
                      {[x.nr, x.en].filter(Boolean).join(" ")}
                    </Text>
                  ) : (
                    <Txt tone="secondary" size="small">{h.noTranslation}</Txt>
                  )}
                </View>
              )}
            </Card>
          </View>
        ))
      )}

      <Row>
        {part > 1 ? <Button label={h.prevPart} icon="chevron-start" onPress={() => goPart(part - 1)} /> : prev && <Button label={h.prevChapter} icon="chevron-start" onPress={() => goChapter(prev.i)} />}
        {part < parts ? <Button label={h.nextPart} icon="chevron-end" onPress={() => goPart(part + 1)} /> : next && <Button label={h.nextChapter} icon="chevron-end" onPress={() => goChapter(next.i)} />}
      </Row>
      <HadithSource meta={state.source.manifest} />
    </Screen>
  );
}

const styles = StyleSheet.create({ head: { flexDirection: "row", alignItems: "center", gap: 8 } });
