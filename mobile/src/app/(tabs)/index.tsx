// Prayer times: computed on the phone from packages/core (same code as the website).
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { formatHijri, toHijri } from "@tazkeer/core/hijri/hijri";
import { addDays, computeDay, dateInZone, formatTime, nextPrayer, type YMD } from "@tazkeer/core/prayer/calc";
import { countryDefault } from "@tazkeer/core/prayer/defaults";
import { prayerKeys, type MadhabKey, type MethodKey } from "@tazkeer/core/prayer/methods";
import { PRAYERS } from "@tazkeer/core/tracker/definitions";
import { countryName } from "@/features/prayer/cities";
import { Countdown } from "@/features/prayer/Countdown";
import { LocationChooser } from "@/features/prayer/LocationChooser";
import { usePrayerPrefs } from "@/features/prayer/PrayerPrefs";
import { TrackCheck } from "@/features/tracker/TrackCheck";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Button, Card, IconButton, Note, Screen, Txt } from "@/lib/ui";

function formatDuration(ms: number, locale: string): string {
  const total = Math.max(0, Math.round(ms / 60_000));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const DurationFormat = (Intl as unknown as { DurationFormat?: new (l: string, o: object) => { format(d: object): string } }).DurationFormat;
  if (DurationFormat) {
    const parts: Record<string, number> = {};
    if (hours) parts.hours = hours;
    if (minutes || !hours) parts.minutes = minutes;
    return new DurationFormat(locale, { style: "long" }).format(parts);
  }
  const n = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  return `${new Intl.NumberFormat(locale).format(hours)}:${n.format(minutes)}`;
}

export default function PrayerTimes() {
  const { prefs, update } = usePrayerPrefs();
  const { t } = usePrefs();
  if (!prefs.location)
    return (
      <Screen>
        <Txt size="title" accessibilityRole="header">{t.prayer.title}</Txt>
        <LocationChooser onChoose={(location) => update({ ...prefs, location })} />
      </Screen>
    );
  return <TimesView />;
}

function TimesView() {
  const { prefs, update, now, refresh, moved, dismissMoved } = usePrayerPrefs();
  const { t, locale, colors, hijriOffset } = usePrefs();
  const p = t.prayer;
  const h = t.hijri;
  const [dayOffset, setDayOffset] = useState(0);
  const loc = prefs.location!;
  const defaults = countryDefault(loc.countryCode);
  const method: MethodKey = prefs.method ?? defaults.method;
  const madhab: MadhabKey = prefs.madhab ?? defaults.madhab;
  const settings = useMemo(() => ({ method, madhab, highLatitude: prefs.highLatitude }), [method, madhab, prefs.highLatitude]);

  const todayYmd: YMD = dateInZone(now, loc.timeZone);
  const ymd = addDays(todayYmd, dayOffset);
  const key = `${ymd.year}-${ymd.month}-${ymd.day}`;
  const times = useMemo(() => computeDay(loc.lat, loc.lon, ymd, settings), [loc.lat, loc.lon, key, settings]); // eslint-disable-line react-hooks/exhaustive-deps
  const tomorrow = useMemo(() => computeDay(loc.lat, loc.lon, addDays(ymd, 1), settings), [loc.lat, loc.lon, key, settings]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = dayOffset === 0 ? nextPrayer(now, times, tomorrow) : null;
  const dayStr = `${ymd.year}-${String(ymd.month).padStart(2, "0")}-${String(ymd.day).padStart(2, "0")}`;
  const country = countryName(loc.countryCode, locale);
  const anyMissing = prayerKeys.some((k) => times[k] === null);
  const dateInstant = times.dhuhr ?? new Date(Date.UTC(ymd.year, ymd.month - 1, ymd.day, 12));
  const hijri = toHijri(ymd, hijriOffset);
  const dateLabel = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: loc.timeZone }).format(dateInstant);

  return (
    <Screen>
      {moved && (
        <Note>
          <Txt>{fill(p.moved, { from: moved.from, to: moved.to })}</Txt>
          <Button kind="link" label={p.dismiss} onPress={dismissMoved} />
        </Note>
      )}
      <Card>
        <Txt size="large">
          {loc.source === "gps" ? fill(p.nearLabel, { city: loc.name }) : loc.name}
          <Txt tone="secondary">{(locale === "ar" ? "، " : ", ") + country}</Txt>
        </Txt>
        <View style={styles.dayNav}>
          <IconButton icon="chevron-start" label={p.prevDay} onPress={() => setDayOffset(dayOffset - 1)} />
          <View style={{ flex: 1, alignItems: "center" }}>
            {dayOffset === 0 && <Txt size="small" style={StyleSheet.flatten([styles.badge, { backgroundColor: colors.bgSubtle }])}>{p.today}</Txt>}
            <Txt style={styles.center}>{dateLabel}</Txt>
            {hijri && (
              <Txt tone="secondary" size="small" style={styles.center}>
                {formatHijri(hijri, h.months, h.format, locale)}
                {hijriOffset !== 0 ? ` (${h.adjust.active})` : ""}
              </Txt>
            )}
          </View>
          <IconButton icon="chevron-end" label={p.nextDay} onPress={() => setDayOffset(dayOffset + 1)} />
        </View>
        {dayOffset !== 0 && <Button kind="link" label={p.backToToday} onPress={() => setDayOffset(0)} />}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          <Button label={p.change} icon="pin" onPress={() => update({ ...prefs, location: null })} />
          <Button label={t.app.tabs.qibla} icon="compass" onPress={() => router.push("/qibla")} />
        </View>
      </Card>

      {next && (
        <Card style={{ alignItems: "center", backgroundColor: colors.bgSubtle }}>
          <Txt tone="secondary" style={styles.center}>{p.next}</Txt>
          <Txt size="title" style={styles.center}>{p.names[next.key]}</Txt>
          <Countdown target={next.at} labels={p.countdown} onElapsed={refresh} />
          <Txt tone="secondary" style={styles.center}>
            {formatTime(next.at, loc.timeZone, locale)} · {fill(p.inTime, { duration: formatDuration(next.at.getTime() - now.getTime(), locale) })}
          </Txt>
        </Card>
      )}

      <Card style={{ paddingVertical: 4 }}>
        {prayerKeys.map((k, i) => {
          const at = times[k];
          const isNext = next && next.at === at;
          return (
            <View
              key={k}
              style={StyleSheet.flatten([
                styles.timeRow,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.borderSubtle },
                isNext && { backgroundColor: colors.bgSubtle, borderRadius: 10 },
              ])}
            >
              <Txt tone={k === "sunrise" ? "secondary" : "primary"} style={{ flex: 1, fontWeight: isNext ? "700" : "400" }}>{p.names[k]}</Txt>
              <Txt tone={k === "sunrise" ? "secondary" : "primary"} style={{ fontWeight: isNext ? "700" : "600", fontVariant: ["tabular-nums"] }}>
                {at ? formatTime(at, loc.timeZone, locale) : p.unavailableTime}
              </Txt>
              {(PRAYERS as readonly string[]).includes(k) && (
                <TrackCheck
                  compact
                  entry={{ kind: "prayer", ref: k, period: dayStr, on: dayStr }}
                  label={fill(t.tracker.markPrayed, { prayer: p.names[k] })}
                  // Only once the prayer's time has begun (as the website).
                  disabled={dayOffset > 0 || (dayOffset === 0 && (!at || at.getTime() > now.getTime()))}
                />
              )}
              {k === "sunrise" && <View style={{ width: 36 }} />}
            </View>
          );
        })}
      </Card>
      {anyMissing && <Txt tone="secondary">{p.polarNote}</Txt>}

      <Note>
        <Txt style={{ fontWeight: "600" }}>{p.estimateTitle}</Txt>
        <Txt>{fill(p.estimate, { method: p.methods[method], country })}</Txt>
      </Note>
      <Button kind="primary" label={t.app.alerts.open} icon="bell" onPress={() => router.push("/alerts")} />
      <Button label={p.settings} icon="sliders" onPress={() => router.push("/prayer-settings")} />

      <Txt tone="secondary" size="small">
        {fill(p.timeZone, { tz: loc.timeZone })}
        {"\n"}
        {h.note}
        {"\n"}
        {p.credit}
      </Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: "center" },
  dayNav: { flexDirection: "row", alignItems: "center", gap: 8 },
  badge: { borderRadius: 999, paddingHorizontal: 10, overflow: "hidden", fontWeight: "600" },
  timeRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingHorizontal: 8, minHeight: 52 },
});
