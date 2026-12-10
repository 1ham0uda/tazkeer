// The tracker (stage M6), as the website's /tracker: the day (prayers,
// adhkar, fasts), Quran progress with the khatma plan, hadith read, fasting
// and qada, listening time, and totals over time. Everything here is what the
// user recorded; the numbers are for them alone and never a judgement.
import { hijriMonth, toHijri } from "@tazkeer/core/hijri/hijri";
import { DAILY_ADHKAR, FASTS, PRAYERS, QURAN_PAGES, addDaysTo, localDate, type Entry } from "@tazkeer/core/tracker/definitions";
import { dailyCounts, hadithByBook, khatma, monthRange, nextUnreadPage, prayersByDay, qadaDone, ramadanSummary, rollingRanges, shiftMonth, summarize, type Summary } from "@tazkeer/core/tracker/stats";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, TextInput, View } from "react-native";
import { bundledBooks } from "@/content/hadith";
import { loadSurahList } from "@/content/quran";
import { useAccount } from "@/features/account/session";
import { useListeningRecord } from "@/features/audio/listening";
import { useCounts } from "@/features/counts/counts";
import { lastPlace } from "@/features/quran/reading";
import { useSyncStatus } from "@/features/sync/engine";
import { KhatmaPlanBox } from "@/features/tracker/KhatmaPlanBox";
import { ListeningCard } from "@/features/tracker/ListeningCard";
import { setQada, useFasting } from "@/features/tracker/fasting";
import { Meter, Ring, TrackCheck } from "@/features/tracker/TrackCheck";
import { clearTracker, mark, useTrackerList } from "@/features/tracker/store";
import { summarizeListening } from "@tazkeer/core/audio/listening-data";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, Choice, IconButton, ListRow, Note, Row, Screen, Txt } from "@/lib/ui";

const inRamadan = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return toHijri({ year: y, month: m, day: d })?.month === 9;
};

const ADHKAR_LINKS: ["morning" | "evening" | "waking" | "sleep" | "after", string][] = [
  ["morning", "morning"],
  ["evening", "evening"],
  ["waking", "1"],
  ["sleep", "28"],
  ["after", "25"],
];

export default function Tracker() {
  const { t, locale, colors } = usePrefs();
  const tr = t.tracker;
  const account = useAccount();
  const sync = useSyncStatus();
  const { entries, list, pending } = useTrackerList();
  const counts = useCounts();
  const listening = useListeningRecord();
  const today = localDate();
  const [day, setDay] = useState(today);
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [month, setMonth] = useState({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) });
  const last = lastPlace.use();
  const k = useMemo(() => khatma(list), [list]);
  const byBook = useMemo(() => hadithByBook(list), [list]);
  const num = new Intl.NumberFormat(locale);
  const pct = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const surahs = loadSurahList();
  const surahName = (n: number) => (locale === "ar" ? surahs[n - 1]?.ar : surahs[n - 1]?.tr) ?? num.format(n);
  const books = bundledBooks();

  const dayLabel = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(day + "T00:00:00Z"));
  const prayersOnDay = PRAYERS.filter((p) => `prayer|${p}|${day}` in entries).length;
  const pagesOnDay = list.filter((e) => e.kind === "quran_page" && e.on === day).length;
  const hadithOnDay = list.filter((e) => e.kind === "hadith" && e.on === day).length;
  const hadithTotal = list.filter((e) => e.kind === "hadith").length;
  // Tasbih counts exist for today only (they reset daily, ADR 0010).
  const tasbihToday = Object.entries(counts).reduce((sum, [key, n]) => (key.startsWith("t:") ? sum + n : sum), 0);
  const continuePage = nextUnreadPage(k);

  // Totals over time
  let range: { from: string; to: string }, prevRange: { from: string; to: string }, current: Summary, previous: Summary, periodTitle: string;
  if (period === "week") {
    const r = rollingRanges(today, 7);
    range = r.current;
    prevRange = r.previous;
    periodTitle = tr.last7;
  } else {
    range = monthRange(month.year, month.month);
    const p = shiftMonth(month.year, month.month, -1);
    prevRange = monthRange(p.year, p.month);
    periodTitle = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(range.from + "T00:00:00Z"));
  }
  current = summarize(list, range.from, range.to);
  previous = summarize(list, prevRange.from, prevRange.to);
  const thisMonth = month.year === Number(today.slice(0, 4)) && month.month === Number(today.slice(5, 7));
  const tiles = [
    { label: tr.stats.prayers, value: current.prayers, prev: previous.prayers },
    { label: tr.stats.fullDays, value: current.daysWithAll5, prev: previous.daysWithAll5 },
    { label: tr.stats.adhkar, value: current.adhkar, prev: previous.adhkar },
    { label: tr.stats.quranPages, value: current.quranPages, prev: previous.quranPages },
    { label: tr.stats.hadith, value: current.hadith, prev: previous.hadith },
    { label: tr.stats.fasts, value: current.fasts, prev: previous.fasts },
  ];
  const minutes = (r: { from: string; to: string }) => Math.round(summarizeListening(listening, r).total / 60);
  tiles.push({ label: tr.stats.listening, value: minutes(range), prev: minutes(prevRange) });
  const days = dailyCounts(
    list.filter((e) => e.kind === "prayer").map((e) => ({ ...e, on: e.period })),
    "prayer",
    range.from,
    range.to > today ? today : range.to,
  );

  const openPage = (page: number, s?: number, a?: number) => router.push({ pathname: "/quran/read", params: { page: String(page), ...(s && a ? { s: String(s), a: String(a) } : {}) } });

  return (
    <Screen>
      <Back />
      <Txt size="title" accessibilityRole="header">{tr.title}</Txt>
      <Txt tone="secondary">{tr.lead}</Txt>

      {account ? (
        <Txt tone="secondary" size="small" accessibilityRole="text">
          {sync.running ? tr.syncing : sync.offline || pending ? tr.syncPending : tr.synced}
        </Txt>
      ) : (
        <Note>
          <Txt style={{ fontWeight: "700" }}>{tr.localOnlyTitle}</Txt>
          <Txt>{tr.localOnly}</Txt>
          <Row>
            <Button kind="primary" label={tr.logIn} onPress={() => router.push("/account")} />
          </Row>
        </Note>
      )}

      {/* The day */}
      <Card>
        <View style={styles.head}>
          <Ring value={prayersOnDay} max={PRAYERS.length} size={64} label={fill(tr.todayPrayers, { n: num.format(prayersOnDay) })}>
            <Txt style={{ fontWeight: "700", textAlign: "center" }}>{`${num.format(prayersOnDay)}/${num.format(PRAYERS.length)}`}</Txt>
          </Ring>
          <View style={{ flex: 1 }}>
            <Txt size="large" accessibilityRole="header">{day === today ? tr.today : dayLabel}</Txt>
            {day === today && <Txt tone="secondary" size="small">{dayLabel}</Txt>}
          </View>
          <IconButton icon="chevron-start" label={tr.prevDay} onPress={() => setDay(addDaysTo(day, -1))} />
          <IconButton icon="chevron-end" label={tr.nextDay} disabled={day >= today} onPress={() => setDay(addDaysTo(day, 1))} />
        </View>
        <Txt style={styles.sub}>{tr.prayersTitle}</Txt>
        <Row>
          {PRAYERS.map((p) => (
            <TrackCheck key={p} entry={{ kind: "prayer", ref: p, period: day, on: day }} label={t.prayer.names[p]} />
          ))}
        </Row>
        <Txt style={styles.sub}>{tr.adhkarTitle}</Txt>
        <Row>
          {DAILY_ADHKAR.map((a) => (
            <TrackCheck key={a} entry={{ kind: "adhkar", ref: a, period: day, on: day }} label={tr.adhkar[a]} />
          ))}
        </Row>
        <Txt tone="secondary" size="small" style={{ fontWeight: "600" }}>{tr.afterPrayerTitle}</Txt>
        <Row>
          {PRAYERS.map((p) => (
            <TrackCheck key={p} entry={{ kind: "adhkar", ref: `after_${p}`, period: day, on: day }} label={t.prayer.names[p]} />
          ))}
        </Row>
        <Txt style={styles.sub}>{tr.fastTitle}</Txt>
        <Row>
          {FASTS.filter((f) => f !== "ramadan" || inRamadan(day)).map((f) => (
            <TrackCheck key={f} entry={{ kind: "fast", ref: f, period: day, on: day }} label={tr.fast[f]} />
          ))}
        </Row>
        <Row style={{ marginTop: 4 }}>
          <Stat n={num.format(pagesOnDay)} label={tr.todayPages} />
          <Stat n={num.format(hadithOnDay)} label={tr.todayHadith} />
          {day === today && <Stat n={num.format(tasbihToday)} label={tr.todayTasbih} onPress={() => router.push("/tasbih")} />}
        </Row>
        <Row>
          {ADHKAR_LINKS.map(([key, id]) => (
            <Button key={key} kind="link" label={tr.openSession[key]} onPress={() => router.push({ pathname: "/adhkar/[id]", params: { id } })} />
          ))}
        </Row>
      </Card>

      {/* Progress */}
      <Txt size="large" accessibilityRole="header">{tr.progressTitle}</Txt>
      <Card>
        <Txt size="large" accessibilityRole="header">{tr.quranTitle}</Txt>
        <View style={styles.head}>
          <Ring value={k.pagesRead} max={QURAN_PAGES} size={120} label={`${pct.format(k.percent)}% ${tr.quranRing}`}>
            <Txt size="large" style={{ textAlign: "center" }}>{`${pct.format(k.percent)}%`}</Txt>
            <Txt tone="secondary" size="small" style={{ textAlign: "center" }}>{tr.quranRing}</Txt>
          </Ring>
          <View style={{ flex: 1, gap: 4 }}>
            <Txt style={{ fontWeight: "700" }}>{fill(tr.khatmaN, { n: num.format(k.current) })}</Txt>
            {k.completed > 0 && <Txt tone="secondary" size="small">{fill(tr.completedKhatmas, { n: num.format(k.completed) })}</Txt>}
            <Txt>{fill(tr.pagesOf, { n: num.format(k.pagesRead), total: num.format(QURAN_PAGES) })}</Txt>
            {last && <Txt tone="secondary" size="small">{fill(tr.lastPlace, { surah: surahName(last.surah), ayah: num.format(last.ayah), page: num.format(last.page) })}</Txt>}
          </View>
        </View>
        <Row>
          {last && <Button kind="primary" label={tr.continueLast} onPress={() => openPage(last.page, last.surah, last.ayah)} />}
          {continuePage && <Button label={fill(tr.firstUnread, { n: num.format(continuePage) })} onPress={() => openPage(continuePage)} />}
        </Row>
        <KhatmaPlanBox list={list} k={k} today={today} onOpenPage={openPage} />
        <Txt tone="secondary" size="small">{tr.quranHint}</Txt>
        {k.pagesRead > 0 && (
          <Button
            kind="link"
            label={tr.newKhatma}
            onPress={() =>
              Alert.alert(tr.newKhatma, tr.newKhatmaConfirm, [
                { text: tr.cancel, style: "cancel" },
                { text: tr.newKhatma, onPress: () => mark({ kind: "khatma", ref: "start", period: `k${k.current + 1}`, on: today }, true) },
              ])
            }
          />
        )}
      </Card>

      <Card>
        <Txt size="large" accessibilityRole="header">{tr.hadithTitle}</Txt>
        <Txt>{fill(tr.hadithCount, { n: num.format(hadithTotal) })}</Txt>
        {books.map((b, i) => {
          const n = byBook.get(b.slug) ?? 0;
          return (
            <ListRow
              key={b.slug}
              first={i === 0}
              title={locale === "ar" ? b.ar : b.en}
              subtitle={
                <View style={{ gap: 4 }}>
                  <Txt tone="secondary" size="small">{fill(tr.bookRead, { n: num.format(n), total: num.format(b.count) })}</Txt>
                  <Meter value={n ? Math.max(0.015, n / b.count) : 0} />
                </View>
              }
              onPress={() => router.push({ pathname: "/hadith/[book]", params: { book: b.slug } })}
            />
          );
        })}
        {hadithTotal === 0 && <Txt tone="secondary" size="small">{tr.hadithNone}</Txt>}
      </Card>

      <FastingCard list={list} today={today} />

      <ListeningCard today={today} />

      {/* Over time */}
      <Card>
        <Txt size="large" accessibilityRole="header">{tr.overTime}</Txt>
        <Row>
          <Choice label={tr.week} selected={period === "week"} onPress={() => setPeriod("week")} />
          <Choice label={tr.month} selected={period === "month"} onPress={() => setPeriod("month")} />
        </Row>
        <View style={styles.head}>
          {period === "month" && <IconButton icon="chevron-start" label={tr.prevMonth} onPress={() => setMonth(shiftMonth(month.year, month.month, -1))} />}
          <Txt style={{ flex: 1, textAlign: "center", fontWeight: "700" }}>{periodTitle}</Txt>
          {period === "month" && <IconButton icon="chevron-end" label={tr.nextMonth} disabled={thisMonth} onPress={() => setMonth(shiftMonth(month.year, month.month, 1))} />}
        </View>
        <View style={styles.tiles}>
          {tiles.map((s) => (
            <View key={s.label} style={StyleSheet.flatten([styles.tile, { borderColor: colors.borderSubtle }])}>
              <Txt tone="secondary" size="small">{s.label}</Txt>
              <Txt size="title">{num.format(s.value)}</Txt>
              <Txt tone="secondary" size="small">{fill(tr.before, { n: num.format(s.prev) })}</Txt>
            </View>
          ))}
        </View>
        <Txt tone="secondary" size="small">{period === "week" ? `${tr.thisPeriod} · ${tr.prevPeriod}` : `${tr.thisMonth} · ${tr.prevMonthCol}`}</Txt>
        {period === "month" && thisMonth && <Txt tone="secondary" size="small">{tr.monthInProgress}</Txt>}
        <Txt style={styles.sub}>{tr.chartPrayers}</Txt>
        {period === "week" ? <DayBars days={days} /> : <PrayerCalendar list={list} year={month.year} month={month.month} today={today} />}
        <Txt tone="secondary" size="small">{tr.gentle}</Txt>
      </Card>

      {!account && Object.keys(entries).length > 0 && (
        <Button
          kind="link"
          label={tr.clear}
          onPress={() =>
            Alert.alert(tr.clear, tr.clearConfirm, [
              { text: tr.cancel, style: "cancel" },
              { text: tr.clear, style: "destructive", onPress: clearTracker },
            ])
          }
        />
      )}
    </Screen>
  );
}

function Stat({ n, label, onPress }: { n: string; label: string; onPress?: () => void }) {
  const { colors } = usePrefs();
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? "link" : "text"}
      onPress={onPress}
      style={({ pressed }) => StyleSheet.flatten([styles.stat, { backgroundColor: colors.bgSubtle, opacity: pressed ? 0.7 : 1 }])}
    >
      <Txt style={{ fontWeight: "700" }}>{n}</Txt>
      <Txt size="small" style={onPress ? { textDecorationLine: "underline" } : undefined}>{label}</Txt>
    </Pressable>
  );
}

/** Prayers recorded per day over the last seven days (0–5), time running in the reading direction. */
function DayBars({ days }: { days: { date: string; n: number }[] }) {
  const { locale, colors, t } = usePrefs();
  const num = new Intl.NumberFormat(locale);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const long = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6, height: 150, paddingTop: 16 }} accessibilityLabel={t.tracker.chartPrayers}>
      {days.map((d) => (
        <View
          key={d.date}
          style={{ flex: 1, alignItems: "center", gap: 4 }}
          accessible
          accessibilityLabel={fill(t.tracker.chartDay, { day: long.format(new Date(d.date + "T00:00:00Z")), n: num.format(d.n) })}
        >
          {d.n > 0 && <Txt size="small" style={{ textAlign: "center" }}>{num.format(d.n)}</Txt>}
          <View style={{ width: 20, height: Math.max(2, (d.n / 5) * 100), borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: d.n > 0 ? colors.brandAccent : colors.borderSubtle }} />
          <Txt tone="secondary" size="small" style={{ textAlign: "center" }}>{weekday.format(new Date(d.date + "T00:00:00Z"))}</Txt>
        </View>
      ))}
    </View>
  );
}

function PrayerCalendar({ list, year, month, today }: { list: Entry[]; year: number; month: number; today: string }) {
  const { locale, colors, t } = usePrefs();
  const { from, to } = monthRange(year, month);
  const byDay = prayersByDay(list, from, to);
  const count = Number(to.slice(8));
  const num = new Intl.NumberFormat(locale);
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }} accessibilityLabel={t.tracker.calendarLabel}>
      {Array.from({ length: count }, (_, i) => {
        const d = `${from.slice(0, 8)}${String(i + 1).padStart(2, "0")}`;
        const n = byDay.get(d)?.size ?? 0;
        const label = fill(t.tracker.calendarDay, { day: num.format(i + 1), n: num.format(n) });
        return (
          <View key={d} accessible accessibilityLabel={label} style={StyleSheet.flatten([styles.calDay, { borderColor: colors.borderSubtle, opacity: d > today ? 0.4 : 1 }])}>
            <Txt size="small" style={{ textAlign: "center" }}>{num.format(i + 1)}</Txt>
            <View style={{ flexDirection: "row", gap: 2, justifyContent: "center" }}>
              {PRAYERS.map((p, j) => (
                <View key={p} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: j < n ? colors.brandAccent : colors.borderSubtle }} />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Ramadan fasts and the qada count the user enters. */
function FastingCard({ list, today }: { list: Entry[]; today: string }) {
  const { t, locale, colors } = usePrefs();
  const tr = t.tracker;
  const nf = new Intl.NumberFormat(locale);
  const yf = new Intl.NumberFormat(locale, { useGrouping: false });
  const fasting = useFasting();
  const [editing, setEditing] = useState(false);
  const [owed, setOwed] = useState("");
  const r = ramadanSummary(list, today, { toHijri, month: hijriMonth });
  const done = fasting ? qadaDone(list, fasting.since) : 0;
  const save = () => {
    const n = Number(owed.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)));
    if (!Number.isInteger(n) || n < 0 || n > 10_000) return;
    // Keep the original start date when only the number changes, so fasts already marked still count.
    setQada(n, fasting?.since ?? today);
    setEditing(false);
  };
  return (
    <Card>
      <Txt size="large" accessibilityRole="header">{tr.fastTitle}</Txt>
      {r && (
        <View style={{ gap: 6 }}>
          <Txt style={{ fontWeight: "700" }}>{fill(tr.ramadanTitle, { year: yf.format(r.hijriYear) })}</Txt>
          <Meter value={r.fasted / r.days} />
          <Txt tone="secondary" size="small">
            {r.ongoing ? fill(tr.ramadanSoFar, { n: nf.format(r.fasted), elapsed: nf.format(r.elapsed) }) : fill(tr.ramadanFasted, { n: nf.format(r.fasted), total: nf.format(r.days) })}
          </Txt>
        </View>
      )}
      <Txt style={{ fontWeight: "700" }}>{tr.qadaTitle}</Txt>
      {fasting && fasting.qadaOwed > 0 && !editing ? (
        <View style={{ gap: 6 }}>
          <Txt>{done >= fasting.qadaOwed ? tr.qadaDoneAll : fill(tr.qadaLeft, { n: nf.format(fasting.qadaOwed - done), total: nf.format(fasting.qadaOwed) })}</Txt>
          <Meter value={done / fasting.qadaOwed} />
          <Button kind="link" label={tr.qadaChange} onPress={() => (setOwed(String(fasting.qadaOwed)), setEditing(true))} />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Txt tone="secondary" size="small">{tr.qadaNone}</Txt>
          <Row>
            <TextInput
              value={owed}
              onChangeText={setOwed}
              onSubmitEditing={save}
              keyboardType="number-pad"
              maxLength={5}
              placeholder={tr.qadaOwed}
              placeholderTextColor={colors.textSecondary}
              accessibilityLabel={tr.qadaOwed}
              style={StyleSheet.flatten([styles.input, { color: colors.textPrimary, borderColor: colors.controlOutline }])}
            />
            <Button label={tr.qadaSave} onPress={save} />
          </Row>
        </View>
      )}
      <Txt tone="secondary" size="small">{tr.fastHint}</Txt>
    </Card>
  );
}


const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  sub: { fontWeight: "700", marginTop: 6 },
  stat: { borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12, flexDirection: "row", gap: 6, alignItems: "center" },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { flexBasis: "47%", flexGrow: 1, borderWidth: 1, borderRadius: 12, padding: 10, gap: 2 },
  calDay: { width: 42, borderWidth: 1, borderRadius: 8, paddingVertical: 4, gap: 2 },
  input: { borderWidth: 1.5, borderRadius: 12, minHeight: 48, paddingHorizontal: 14, fontSize: 17, minWidth: 120, flex: 1 },
});
