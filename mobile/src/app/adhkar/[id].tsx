// One adhkar chapter with a tap counter per item. The text is shown unchanged;
// repeat counts follow the source. Counts are kept on this phone for today.
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { localDate, type AdhkarRef } from "@tazkeer/core/tracker/definitions";
import { AFTER_PRAYER, MORNING_EVENING, SESSIONS, SLEEP, WAKING, adhkarManifest, loadCategory, type Dhikr, type SessionSlug } from "@/content/adhkar";
import { countKey, resetKeys, tap, useCounts } from "@/features/counts/counts";
import { ARABIC_FONT } from "@/features/quran/font";
import { TrackCheck } from "@/features/tracker/TrackCheck";
import { isDone, mark, useTrackerState } from "@/features/tracker/store";
import { fill } from "@/lib/i18n";
import { complete, tick } from "@/lib/haptics";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, Choice, IconButton, Row, Screen, Txt, useArabicStyle, PageHeader } from "@/lib/ui";
import { Icon } from "@/lib/icons";

const PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;

export default function AdhkarChapter() {
  const { id, d: target } = useLocalSearchParams<{ id: string; d?: string }>();
  const scroll = useRef<ScrollViewInstance>(null);
  const insets = useSafeAreaInsets();
  const { t, locale, colors } = usePrefs();
  const a = t.adhkar;
  const nf = new Intl.NumberFormat(locale);
  const ar = useArabicStyle();
  const counts = useCounts();
  const session = (SESSIONS as readonly string[]).includes(id) ? (id as SessionSlug) : null;
  const category = loadCategory(session ? MORNING_EVENING : Number(id));
  const tracker = useTrackerState();
  const today = localDate();
  // After-prayer: by default the first prayer whose adhkar are not yet recorded today (as the website).
  const [chosen, setPrayer] = useState<(typeof PRAYERS)[number] | null>(null);
  const prayer = chosen ?? PRAYERS.find((p) => !isDone(tracker.entries, { kind: "adhkar", ref: `after_${p}`, period: today })) ?? "fajr";
  if (!category) return <Screen><Back /></Screen>;
  const isAfterPrayer = category.id === AFTER_PRAYER;
  const sessionKey = session ?? (isAfterPrayer ? prayer : "");
  const keyOf = (d: Dhikr) => countKey(category.id, sessionKey, d.id);
  const countOf = (d: Dhikr) => Math.min(counts[keyOf(d)] ?? 0, d.repeat);
  const done = category.items.filter((d) => countOf(d) >= d.repeat).length;
  const ref: AdhkarRef | undefined = session ?? (isAfterPrayer ? (`after_${prayer}` as AdhkarRef) : category.id === WAKING ? "waking" : category.id === SLEEP ? "sleep" : undefined);
  const trackEntry = ref ? ({ kind: "adhkar", ref, period: today, on: today } as const) : null;
  const trackName = ref ? t.tracker.adhkar[ref] : "";
  const onTap = (d: Dhikr) => {
    // Read the counts tap() returns, not this render's: taps can come faster than renders.
    const next = tap(keyOf(d), d.repeat);
    if ((next[keyOf(d)] ?? 0) === d.repeat) complete();
    else tick();
    const finished = category.items.every((x) => Math.min(next[keyOf(x)] ?? 0, x.repeat) >= x.repeat);
    if (finished && trackEntry && !isDone(tracker.entries, trackEntry)) mark(trackEntry, true);
  };
  const repeatLabel = (n: number) => (n === 1 ? a.repeatOnce : n === 2 ? a.repeatTwice : fill(a.repeat, { n: nf.format(n) }));
  const m = adhkarManifest().adhkar;
  const [before, after] = fill(a.source, {
    book: locale === "ar" ? m.book.ar : m.book.en,
    author: locale === "ar" ? m.book.authorAr : m.book.authorEn,
    version: m.editions.ar.source_version.replace("snapshot-", ""),
    site: "\u0000",
  }).split("\u0000");
  const other = session === "morning" ? "evening" : "morning";

  return (
    <Screen scrollRef={scroll}>
      <Back />
      <PageHeader icon={session === "evening" ? "moon" : session === "morning" ? "sun" : isAfterPrayer ? "prayer" : category.id === WAKING ? "sunrise" : category.id === SLEEP ? "sleep" : "book"} title={session ? a.sessionTitle[session] : locale === "ar" ? category.ar : category.en} />
      {session && <Txt tone="secondary" size="small">{fill(a.fromChapter, { chapter: locale === "ar" ? category.ar : category.en })}</Txt>}
      {isAfterPrayer && (
        <View style={{ gap: 8 }}>
          <Txt tone="secondary">{a.prayerPicker}</Txt>
          <Row>
            {PRAYERS.map((p) => (
              <Choice key={p} label={t.prayer.names[p]} selected={p === prayer} onPress={() => setPrayer(p)} />
            ))}
          </Row>
        </View>
      )}
      <View style={styles.bar}>
        <Txt tone="secondary" style={{ flex: 1 }} accessibilityLiveRegion="polite">
          {fill(a.progress, { done: nf.format(done), total: nf.format(category.items.length) })}
        </Txt>
        <Button kind="link" label={a.resetAll} disabled={!category.items.some((d) => countOf(d) > 0)} onPress={() => resetKeys(category.items.map(keyOf))} />
      </View>
      <View style={StyleSheet.flatten([styles.meter, { backgroundColor: colors.bgSubtle }])}>
        <View style={{ width: `${(done / category.items.length) * 100}%`, height: "100%", backgroundColor: colors.brandAccent, borderRadius: 3 }} />
      </View>

      {category.items.map((d, i) => {
        const count = countOf(d);
        const finished = count >= d.repeat;
        return (
          <View
            key={d.id}
            onLayout={(e) => {
              if (String(d.id) === target) scroll.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - insets.top - 12), animated: false });
            }}
          >
          <Card style={StyleSheet.flatten([finished ? { opacity: 0.75 } : {}, String(d.id) === target ? { borderColor: colors.brandAccent, borderWidth: 2 } : {}])}>
            <View style={styles.head}>
              <Txt tone="secondary" size="small" style={{ fontWeight: "700" }}>{nf.format(i + 1)}</Txt>
              <Txt tone="secondary" size="small">{repeatLabel(d.repeat)}</Txt>
            </View>
            <Text style={StyleSheet.flatten([ar, { fontFamily: ARABIC_FONT, fontSize: 21, lineHeight: 40, color: colors.textPrimary , textAlign: "center" }])}>{d.ar}</Text>
            {locale === "en" && d.en ? (
              <View style={{ gap: 4 }}>
                <Txt tone="secondary" size="small" style={{ fontWeight: "600" }}>{`${a.translation} (${a.translatorUnknown})`}</Txt>
                <Txt>{d.en}</Txt>
              </View>
            ) : null}
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: finished }}
                accessibilityLabel={fill(a.tapLabel, { n: nf.format(i + 1), count: nf.format(count), total: nf.format(d.repeat) })}
                disabled={finished}
                onPress={() => onTap(d)}
                style={({ pressed }) => StyleSheet.flatten([styles.counter, { backgroundColor: finished ? colors.bgSubtle : colors.brandPrimary, opacity: pressed ? 0.85 : 1 }])}
              >
                {/* Fills as the count goes up. */}
                {!finished && count > 0 && (
                  <View pointerEvents="none" style={[styles.fill, { width: `${(count / d.repeat) * 100}%`, backgroundColor: colors.brandAccent }]} />
                )}
                {finished ? (
                  <View style={styles.counterRow}>
                    <Icon name="check" size={20} color={colors.textPrimary} />
                    <Text style={[styles.counterLabel, { color: colors.textPrimary, fontWeight: "700", fontSize: 16 }]}>{a.done}</Text>
                  </View>
                ) : (
                  <View style={styles.counterRow}>
                    <Text style={[styles.counterNum, { color: colors.onPrimary }]}>{`${nf.format(count)} / ${nf.format(d.repeat)}`}</Text>
                    <Text style={[styles.counterLabel, { color: colors.onPrimary }]}>{a.tap}</Text>
                  </View>
                )}
              </Pressable>
              {count > 0 && <IconButton icon="reset" label={a.resetItem} onPress={() => resetKeys([keyOf(d)])} />}
            </View>
          </Card>
          </View>
        );
      })}

      {done === category.items.length && <Txt style={{ fontWeight: "600" }}>{trackEntry ? fill(a.allDoneTracked, { session: trackName }) : a.allDone}</Txt>}
      {trackEntry && (
        <Row>
          <TrackCheck entry={trackEntry} label={fill(a.markTracker, { session: trackName })} />
          <Button kind="link" label={a.trackerLink} onPress={() => router.push("/tracker")} />
        </Row>
      )}
      {session && <Button icon={other === "morning" ? "sun" : "moon"} label={a.sessionTitle[other]} onPress={() => router.replace({ pathname: "/adhkar/[id]", params: { id: other } })} />}
      <Txt tone="secondary" size="small">{t.app.adhkarCounts}</Txt>
      <View style={{ gap: 6 }}>
        <Txt tone="secondary" size="small">
          {before}
          <Text style={{ color: colors.link, textDecorationLine: "underline" }} onPress={() => void Linking.openURL("https://www.hisnmuslim.com/")}>hisnmuslim.com</Text>
          {after}
        </Txt>
        <Txt tone="secondary" size="small">{`${a.repeatNote} ${a.noTakhrij}`}</Txt>
        <Txt tone="secondary" size="small">{a.reviewNote}</Txt>
        <Button kind="link" label={t.app.report} onPress={() => void Linking.openURL(`https://tazkeer.app/${locale}/contact`)} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 8 },
  meter: { height: 6, borderRadius: 3, overflow: "hidden" },
  head: { flexDirection: "row", justifyContent: "space-between" },
  actions: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
  counter: { flex: 1, height: 54, borderRadius: 14, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  fill: { position: "absolute", top: 0, bottom: 0, start: 0, opacity: 0.35 },
  counterRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  // Same line height for both texts, so they sit on one centre line.
  counterNum: { fontSize: 20, lineHeight: 26, fontWeight: "700", includeFontPadding: false, fontVariant: ["tabular-nums"] },
  counterLabel: { fontSize: 14, lineHeight: 26, includeFontPadding: false },
});
