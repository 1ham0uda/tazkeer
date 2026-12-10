// Listening time by reciter and by surah (as the website's ListeningCard).
// Signed in it is the account's total from all devices; otherwise this phone's.
import { durationParts, summarizeListening } from "@tazkeer/core/audio/listening-data";
import { addDaysTo } from "@tazkeer/core/tracker/definitions";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { loadSurahList } from "@/content/quran";
import { SurahName } from "@/features/quran/SurahName";
import { clearListening, useListeningRecord } from "@/features/audio/listening";
import { reciterName, useReciters } from "@/features/audio/reciters";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Button, Card, Choice, Txt } from "@/lib/ui";
import { Meter } from "./TrackCheck";

type Range = "all" | "month" | "week" | "today";
const RANGES: Range[] = ["all", "month", "week", "today"];
const TOP = 8;

/** "2 hours and 5 minutes" in the app language; falls back to plain numbers where Intl units are missing. */
export function useDuration() {
  const { t, locale } = usePrefs();
  const and = t.tracker.listening.and;
  return useMemo(() => {
    const unit = (u: string, short: string) => {
      try {
        const f = new Intl.NumberFormat(locale, { style: "unit", unit: u, unitDisplay: "long" });
        return (n: number) => f.format(n);
      } catch {
        const nf = new Intl.NumberFormat(locale);
        return (n: number) => `${nf.format(n)} ${short}`;
      }
    };
    const h = unit("hour", "h"), m = unit("minute", "min"), s = unit("second", "s");
    return (seconds: number) => {
      const p = durationParts(seconds);
      if (p.h) return p.m ? `${h(p.h)}${and}${m(p.m)}` : h(p.h);
      if (p.m) return m(p.m);
      return s(p.s);
    };
  }, [locale, and]);
}

type Row = { key: string; title: string; isSurah: boolean; seconds: number; sub: string; items: { key: string; title: string; isSurah: boolean; seconds: number; reciter: string; surah: number }[] };

export function ListeningCard({ today }: { today: string }) {
  const { t, locale } = usePrefs();
  const l = t.tracker.listening;
  const data = useListeningRecord();
  const reciters = useReciters().list;
  const [range, setRange] = useState<Range>("all");
  const fmt = useDuration();
  const num = new Intl.NumberFormat(locale);
  const surahs = loadSurahList();
  const surahName = (n: number) => (locale === "ar" ? surahs[n - 1]?.ar : surahs[n - 1]?.tr) ?? num.format(n);
  const name = (id: string) => reciterName(reciters.find((r) => r.id === id), locale) || id;

  const summary = useMemo(() => {
    const r =
      range === "all" ? undefined : range === "today" ? { from: today, to: today } : range === "week" ? { from: addDaysTo(today, -6), to: today } : { from: today.slice(0, 8) + "01", to: today };
    return summarizeListening(data, r);
  }, [data, range, today]);

  const byReciter: Row[] = summary.reciters.map((r) => ({
    key: r.id,
    title: name(r.id),
    isSurah: false,
    seconds: r.seconds,
    sub: fill(l.surahsCount, { n: num.format(r.surahs.length) }),
    items: r.surahs.map((s) => ({ key: String(s.surah), title: surahName(s.surah), isSurah: true, seconds: s.seconds, reciter: r.id, surah: s.surah })),
  }));
  const bySurah: Row[] = summary.surahs.map((s) => ({
    key: String(s.surah),
    title: surahName(s.surah),
    isSurah: true,
    seconds: s.seconds,
    sub: fill(l.recitersCount, { n: num.format(s.reciters.length) }),
    items: s.reciters.map((r) => ({ key: r.id, title: name(r.id), isSurah: false, seconds: r.seconds, reciter: r.id, surah: s.surah })),
  }));
  const hasAny = Object.keys(data.old).length > 0 || Object.values(data.days).some((b) => Object.keys(b).length > 0);

  const confirmClear = () =>
    Alert.alert(l.clear, l.clearConfirm, [
      { text: t.tracker.cancel, style: "cancel" },
      {
        text: l.clear,
        style: "destructive",
        onPress: () => {
          void clearListening().then((r) => {
            if (!r.ok) Alert.alert(l.clear, t.app.audio.offline);
          });
        },
      },
    ]);

  return (
    <Card>
      <Txt size="title" accessibilityRole="header">
        {l.title}
      </Txt>
      <View style={styles.ranges}>
        {RANGES.map((r) => (
          <Choice key={r} label={l.ranges[r]} selected={range === r} onPress={() => setRange(r)} />
        ))}
      </View>
      <View>
        <Txt tone="secondary" size="small">
          {l.total}
        </Txt>
        <Txt size="title">{fmt(summary.total)}</Txt>
      </View>
      {summary.total === 0 ? (
        <>
          <Txt tone="secondary">{l.empty}</Txt>
          <Button kind="link" icon="headphones" label={l.listenLink} onPress={() => router.push("/listen")} />
        </>
      ) : (
        <>
          <Bars title={l.byReciter} rows={byReciter} fmt={fmt} />
          <Bars title={l.bySurah} rows={bySurah} fmt={fmt} />
        </>
      )}
      <Txt tone="secondary" size="small">
        {l.localNote}
      </Txt>
      {hasAny && <Button kind="link" label={l.clear} onPress={confirmClear} />}
    </Card>
  );
}

function Bars({ title, rows, fmt }: { title: string; rows: Row[]; fmt: (s: number) => string }) {
  const { t, locale, colors } = usePrefs();
  const l = t.tracker.listening;
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const num = new Intl.NumberFormat(locale);
  const max = Math.max(1, ...rows.map((r) => r.seconds));
  const shown = all ? rows : rows.slice(0, TOP);
  return (
    <View style={{ gap: 10 }}>
      <Txt size="large">{title}</Txt>
      {shown.map((r) => (
        <View key={r.key} style={{ gap: 4 }}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === r.key }} onPress={() => setOpen(open === r.key ? null : r.key)} style={{ gap: 4 }}>
            <View style={styles.head}>
              <View style={{ flex: 1 }}>{r.isSurah ? <SurahName name={r.title} /> : <Txt>{r.title}</Txt>}</View>
              <Txt tone="secondary">{fmt(r.seconds)}</Txt>
            </View>
            <Meter value={Math.max(0.015, r.seconds / max)} />
            <Txt tone="secondary" size="small">
              {r.sub}
            </Txt>
          </Pressable>
          {open === r.key && (
            <View style={[styles.sub, { borderColor: colors.borderSubtle }]}>
              {r.items.map((i) => (
                <Pressable key={i.key} accessibilityRole="link" onPress={() => router.push({ pathname: "/listen/reciter", params: { id: i.reciter } })} style={styles.head}>
                  <View style={{ flex: 1 }}>{i.isSurah ? <SurahName name={i.title} /> : <Txt>{i.title}</Txt>}</View>
                  <Txt tone="secondary">{fmt(i.seconds)}</Txt>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      ))}
      {rows.length > TOP && <Button kind="link" label={all ? l.showLess : fill(l.showAll, { n: num.format(rows.length) })} onPress={() => setAll(!all)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  ranges: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  sub: { borderStartWidth: 2, paddingStart: 10, gap: 8, marginStart: 4 },
});
