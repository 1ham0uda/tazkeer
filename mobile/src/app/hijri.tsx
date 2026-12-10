// Hijri calendar (Umm al-Qura, from packages/core), upcoming seasons and the
// reader's ±2 day adjustment, as on the website.
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { upcomingEvents, type Upcoming } from "@tazkeer/core/hijri/events";
import { HIJRI_OFFSETS, epochDayToDate, formatHijri, hijriMonth, shiftHijriMonth, toHijri } from "@tazkeer/core/hijri/hijri";
import { usePrayerPrefs } from "@/features/prayer/PrayerPrefs";
import { localToday } from "@/features/hijri/today";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, IconButton, RadioRow, Screen, Txt } from "@/lib/ui";

// Short Arabic weekday names (by getUTCDay) fit narrow columns, as on the website.
const AR_DAYS = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
const offsetLabel = (n: number, a: { none: string; behind1: string; behind2: string; ahead1: string; ahead2: string }) =>
  n === 0 ? a.none : n === -1 ? a.behind1 : n === -2 ? a.behind2 : n === 1 ? a.ahead1 : a.ahead2;

export default function Hijri() {
  const { t, locale, colors, hijriOffset, setHijriOffset } = usePrefs();
  const { now } = usePrayerPrefs();
  const h = t.hijri;
  const today = localToday(now);
  const current = toHijri(today.ymd, hijriOffset);
  const [shown, setShown] = useState<{ year: number; month: number } | null>(null);
  const view = shown ?? (current ? { year: current.year, month: current.month } : null);
  const events = useMemo(() => upcomingEvents(today.epochDay, hijriOffset), [today.epochDay, hijriOffset]);

  const nf = new Intl.NumberFormat(locale, { useGrouping: false });
  const gregLong = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <Screen>
      <Back />
      <Txt size="title" accessibilityRole="header">{h.page.title}</Txt>
      {current && (
        <Card style={{ alignItems: "center" }}>
          <Txt tone="secondary">{h.page.today}</Txt>
          <Txt size="title" style={styles.center}>{formatHijri(current, h.months, h.format, locale)}</Txt>
          <Txt tone="secondary" style={styles.center}>{gregLong.format(epochDayToDate(today.epochDay))}</Txt>
          <Txt tone="secondary" size="small" style={styles.center}>
            {h.calendar}
            {hijriOffset !== 0 ? ` (${h.adjust.active})` : ""}
          </Txt>
        </Card>
      )}

      {view && <MonthGrid view={view} today={today.epochDay} onShow={setShown} isCurrent={!!current && view.year === current.year && view.month === current.month} onBack={() => setShown(null)} />}

      <Card>
        <Txt size="large" accessibilityRole="header">{h.events.title}</Txt>
        {events.map((e, i) => (
          <EventRow key={e.key} e={e} first={i === 0} />
        ))}
        <Txt tone="secondary" size="small">{h.events.note}</Txt>
      </Card>

      <Card>
        <Txt size="large" accessibilityRole="header">{h.adjust.label}</Txt>
        <Txt tone="secondary" size="small">{h.adjust.hint}</Txt>
        <View accessibilityRole="radiogroup">
          {[0, -1, -2, 1, 2].filter((n) => (HIJRI_OFFSETS as readonly number[]).includes(n)).map((n) => (
            <RadioRow key={n} label={offsetLabel(n, h.adjust)} selected={hijriOffset === n} onPress={() => setHijriOffset(n)} />
          ))}
        </View>
      </Card>

      <Txt tone="secondary" size="small">
        {h.page.regional}
        {"\n"}
        {h.note}
      </Txt>
      <View style={{ height: 4, backgroundColor: colors.bgPage }} />
    </Screen>
  );

  function EventRow({ e, first }: { e: Upcoming; first: boolean }) {
    const ev = h.events;
    const n = new Intl.NumberFormat(locale);
    const when = e.ongoing
      ? e.startEpochDay === e.endEpochDay
        ? ev.today
        : ev.ongoing.replace("{n}", n.format(e.dayOf))
      : e.daysLeft === 1
        ? ev.oneDay
        : e.daysLeft === 2
          ? ev.twoDays
          : ev.daysLeft.replace("{n}", n.format(e.daysLeft));
    return (
      <View accessible style={StyleSheet.flatten([styles.event, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.borderSubtle }])}>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontWeight: "600" }}>{ev.names[e.key]}</Txt>
          <Txt tone="secondary" size="small">
            {`${h.months[e.month - 1]} ${nf.format(e.hijriYear)}`} · {gregLong.format(epochDayToDate(e.startEpochDay))}
          </Txt>
        </View>
        <Txt style={{ fontWeight: "700", color: e.ongoing ? colors.success : colors.textPrimary }}>{when}</Txt>
      </View>
    );
  }
}

function MonthGrid({ view, today, onShow, isCurrent, onBack }: { view: { year: number; month: number }; today: number; onShow: (v: { year: number; month: number }) => void; isCurrent: boolean; onBack: () => void }) {
  const { t, locale, colors, hijriOffset } = usePrefs();
  const h = t.hijri;
  const info = hijriMonth(view.year, view.month, hijriOffset);
  const nf = new Intl.NumberFormat(locale, { useGrouping: false });
  const greg = new Intl.DateTimeFormat(locale, { day: "numeric", timeZone: "UTC" });
  const gregMonth = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const gregSpan = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const weekStart = locale === "ar" ? 6 : 0; // Saturday in Arabic, Sunday in English
  const prev = shiftHijriMonth(view.year, view.month, -1);
  const next = shiftHijriMonth(view.year, view.month, 1);
  const title = `${h.months[view.month - 1]} ${nf.format(view.year)}`;

  const cells: ({ day: number; epochDay: number } | null)[] = [];
  if (info) {
    const pad = (epochDayToDate(info.startEpochDay).getUTCDay() - weekStart + 7) % 7;
    for (let i = 0; i < pad; i++) cells.push(null);
    for (let i = 0; i < info.length; i++) cells.push({ day: i + 1, epochDay: info.startEpochDay + i });
    while (cells.length % 7) cells.push(null);
  }

  return (
    <Card>
      <View style={styles.head}>
        <IconButton icon="chevron-start" label={h.page.prev} onPress={() => onShow(prev)} disabled={!hijriMonth(prev.year, prev.month, hijriOffset)} />
        <View style={{ flex: 1, alignItems: "center" }}>
          <Txt size="large" style={styles.center} accessibilityLiveRegion="polite">{title}</Txt>
          {info && (
            <Txt tone="secondary" size="small" style={styles.center}>
              {gregSpan.format(epochDayToDate(info.startEpochDay))}
              {gregSpan.format(epochDayToDate(info.startEpochDay)) !== gregSpan.format(epochDayToDate(info.startEpochDay + info.length - 1)) &&
                ` – ${gregSpan.format(epochDayToDate(info.startEpochDay + info.length - 1))}`}
              {" · "}
              {h.page.days.replace("{n}", nf.format(info.length))}
            </Txt>
          )}
        </View>
        <IconButton icon="chevron-end" label={h.page.next} onPress={() => onShow(next)} disabled={!hijriMonth(next.year, next.month, hijriOffset)} />
      </View>
      {!isCurrent && <Button kind="link" label={h.page.backToday} onPress={onBack} />}
      {!info ? (
        <Txt tone="secondary">{h.page.outOfRange}</Txt>
      ) : (
        <View>
          <View style={styles.week}>
            {Array.from({ length: 7 }, (_, i) => (
              <Txt key={i} tone="secondary" size="small" style={styles.weekday} importantForAccessibility="no">
                {locale === "ar" ? AR_DAYS[(weekStart + i) % 7] : weekday.format(epochDayToDate((weekStart + i - 4 + 14) % 7))}
              </Txt>
            ))}
          </View>
          {Array.from({ length: cells.length / 7 }, (_, r) => (
            <View key={r} style={styles.week}>
              {cells.slice(r * 7, r * 7 + 7).map((c, i) => {
                if (!c) return <View key={i} style={styles.cell} />;
                const date = epochDayToDate(c.epochDay);
                const isToday = c.epochDay === today;
                return (
                  <View
                    key={i}
                    accessible
                    accessibilityLabel={`${nf.format(c.day)} ${h.months[view.month - 1]} — ${new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date)}${isToday ? ` (${h.page.today})` : ""}`}
                    style={StyleSheet.flatten([styles.cell, isToday && { backgroundColor: colors.brandPrimary, borderRadius: 10 }])}
                  >
                    <Txt style={StyleSheet.flatten([styles.cellText, { fontWeight: "700" }, isToday && { color: colors.onPrimary }])}>{nf.format(c.day)}</Txt>
                    <Txt size="small" tone="secondary" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={StyleSheet.flatten([styles.cellText, { fontSize: 11, lineHeight: 14 }, isToday && { color: colors.onPrimary }])}>
                      {greg.format(date)}
                      {date.getUTCDate() === 1 || c.day === 1 ? ` ${gregMonth.format(date)}` : ""}
                    </Txt>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: "center" },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  week: { flexDirection: "row" },
  cell: { flex: 1, alignItems: "center", paddingVertical: 6, minHeight: 48 },
  cellText: { textAlign: "center" },
  weekday: { flex: 1, textAlign: "center", fontWeight: "600" },
  event: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
});
