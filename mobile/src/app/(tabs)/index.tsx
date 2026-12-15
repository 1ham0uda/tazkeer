// Prayer times: computed on the phone from packages/core (same code as the website).
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { formatHijri, toHijri } from "@tazkeer/core/hijri/hijri";
import { addDays, computeDay, dateInZone, formatTime, nextPrayer, type YMD } from "@tazkeer/core/prayer/calc";
import { countryDefault } from "@tazkeer/core/prayer/defaults";
import { prayerKeys, type MadhabKey, type MethodKey } from "@tazkeer/core/prayer/methods";
import { PRAYERS } from "@tazkeer/core/tracker/definitions";
import { HelpButton } from "@/features/guide/HelpButton";
import { countryName } from "@/features/prayer/cities";
import { Countdown } from "@/features/prayer/Countdown";
import { SkyBackdrop } from "@/features/prayer/SkyBackdrop";
import { DayPicker, dayDiff } from "@/features/prayer/DayPicker";
import { Icon } from "@/lib/icons";
import { LocationChooser } from "@/features/prayer/LocationChooser";
import { usePrayerPrefs } from "@/features/prayer/PrayerPrefs";
import { DayStrip } from "@/features/tracker/Glance";
import { AccountInvite } from "@/features/account/AccountInvite";
import { TrackCheck } from "@/features/tracker/TrackCheck";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Button, Card, IconButton, Note, Screen, Txt, PageHeader, useSideInsets } from "@/lib/ui";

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
        <PageHeader icon="clock" title={t.prayer.title} />
        <LocationChooser onChoose={(location) => update({ ...prefs, location })} />
      </Screen>
    );
  return <TimesView />;
}

function TimesView() {
  const { prefs, update, now, refresh, moved, dismissMoved } = usePrayerPrefs();
  const { t, locale, colors, hijriOffset, scheme } = usePrefs();
  // The card already sits about 34 pt in from the edge; the place line keeps clear of a side camera.
  const side = useSideInsets();
  const clear = { paddingLeft: Math.max(0, side.paddingLeft - 34), paddingRight: Math.max(0, side.paddingRight - 34) };
  const p = t.prayer;
  const h = t.hijri;
  const [dayOffset, setDayOffset] = useState(0);
  const [picking, setPicking] = useState(false);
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

  const pickDay = (d: YMD) => {
    setDayOffset(dayDiff(todayYmd, d));
    setPicking(false);
  };
  const place = loc.source === "gps" ? fill(p.nearLabel, { city: loc.name }) : loc.name;
  const onBrand = colors.onPrimary;

  return (
    <Screen>
      {moved && (
        <Note>
          <Txt>{fill(p.moved, { from: moved.from, to: moved.to })}</Txt>
          <Button kind="link" label={p.dismiss} onPress={dismissMoved} />
        </Note>
      )}

      {/* The place and the next prayer, on the brand colour. */}
      <View style={StyleSheet.flatten([styles.hero, { backgroundColor: colors.brandPrimary }])}>
        {next && <SkyBackdrop today={times} dark={scheme === "dark"} cardColor={colors.brandPrimary} />}
        <View style={StyleSheet.flatten([{ flexDirection: "row", alignItems: "center", gap: 8 }, clear])}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${place}، ${country} · ${p.change}`} onPress={() => update({ ...prefs, location: null })} style={[styles.place, { flex: 1 }]}>
          <Icon name="pin" size={18} color={onBrand} />
          <Text style={{ color: onBrand, fontSize: 15, fontWeight: "600", flexShrink: 1 }} numberOfLines={1}>
            {`${place}${locale === "ar" ? "، " : ", "}${country}`}
          </Text>
          <Text style={{ color: onBrand, opacity: 0.85, fontSize: 13, fontWeight: "600" }}>{p.change}</Text>
        </Pressable>
        {/* Solid, so the moon of the backdrop does not show through it. */}
        <HelpButton color={onBrand} background={colors.brandPrimary} />
        </View>
        {next ? (
          <View style={{ alignItems: "center", gap: 2 }}>
            <Text style={{ color: onBrand, opacity: 0.8, fontSize: 15 }}>{p.next}</Text>
            <Text style={{ color: onBrand, fontSize: 32, lineHeight: 42, fontWeight: "700" }}>{p.names[next.key]}</Text>
            <Countdown target={next.at} labels={p.countdown} onElapsed={refresh} onBrand />
            <Text style={{ color: onBrand, opacity: 0.85, fontSize: 15, textAlign: "center" }}>
              {formatTime(next.at, loc.timeZone, locale)} · {fill(p.inTime, { duration: formatDuration(next.at.getTime() - now.getTime(), locale) })}
            </Text>
          </View>
        ) : (
          <View style={{ alignItems: "center", gap: 8 }}>
            <Text style={{ color: onBrand, fontSize: 22, fontWeight: "700", textAlign: "center" }}>{dateLabel}</Text>
            <Pressable accessibilityRole="button" onPress={() => setDayOffset(0)} style={[styles.heroButton, { borderColor: onBrand }]}>
              <Text style={{ color: onBrand, fontWeight: "600" }}>{p.backToToday}</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* The day: arrows, or tap the date for a month calendar. */}
      <View style={StyleSheet.flatten([styles.dayBar, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }])}>
        <IconButton icon="chevron-start" label={p.prevDay} onPress={() => setDayOffset(dayOffset - 1)} />
        <Pressable accessibilityRole="button" accessibilityHint={t.hijri.page.title} onPress={() => setPicking(true)} style={({ pressed }) => [styles.dayCenter, { opacity: pressed ? 0.7 : 1 }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Icon name="calendar" size={18} color={colors.brandAccent} />
            <Txt style={{ fontWeight: "600", textAlign: "center" }}>{dateLabel}</Txt>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            {dayOffset === 0 && <Txt size="small" style={StyleSheet.flatten([styles.badge, { backgroundColor: colors.bgSubtle }])}>{p.today}</Txt>}
            {hijri && (
              <Txt tone="secondary" size="small" style={styles.center}>
                {formatHijri(hijri, h.months, h.format, locale)}
                {hijriOffset !== 0 ? ` (${h.adjust.active})` : ""}
              </Txt>
            )}
          </View>
        </Pressable>
        <IconButton icon="chevron-end" label={p.nextDay} onPress={() => setDayOffset(dayOffset + 1)} />
      </View>
      <DayPicker key={picking ? dayStr : "closed"} visible={picking} today={todayYmd} selected={ymd} onPick={pickDay} onClose={() => setPicking(false)} />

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
                isNext && { backgroundColor: colors.bgSubtle, borderRadius: 12, borderTopWidth: 0 },
              ])}
            >
              <View style={StyleSheet.flatten([styles.dot, { backgroundColor: isNext ? colors.brandAccent : "transparent" }])} />
              <Txt tone={k === "sunrise" ? "secondary" : "primary"} style={{ flex: 1, fontWeight: isNext ? "700" : "500" }}>{p.names[k]}</Txt>
              <Txt tone={k === "sunrise" ? "secondary" : "primary"} style={{ fontSize: 19, fontWeight: isNext ? "700" : "600", fontVariant: ["tabular-nums"] }}>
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

      {/* Shortcuts. */}
      <View style={styles.tiles}>
        {(
          [
            ["compass", t.app.tabs.qibla, "/qibla"],
            ["bell", t.app.alerts.title, "/alerts"],
            ["sliders", p.settings, "/prayer-settings"],
          ] as const
        ).map(([icon, label, href]) => (
          <Pressable
            key={href}
            accessibilityRole="button"
            onPress={() => router.push(href)}
            style={({ pressed }) => StyleSheet.flatten([styles.tile, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle, opacity: pressed ? 0.75 : 1 }])}
          >
            <View style={StyleSheet.flatten([styles.tileIcon, { backgroundColor: colors.bgSubtle }])}>
              <Icon name={icon} size={24} color={colors.brandPrimary} />
            </View>
            <Txt size="small" style={{ fontWeight: "600", textAlign: "center" }} numberOfLines={2}>
              {label}
            </Txt>
          </Pressable>
        ))}
      </View>

      <DayStrip />

      <AccountInvite />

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
  hero: { borderRadius: 24, padding: 18, gap: 14, overflow: "hidden" },
  place: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "stretch" },
  heroButton: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 18, minHeight: 42, justifyContent: "center" },
  dayBar: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 18, padding: 6 },
  dayCenter: { flex: 1, alignItems: "center", gap: 4, paddingVertical: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  tiles: { flexDirection: "row", gap: 10 },
  tile: { flex: 1, alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 6 },
  tileIcon: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  dayNav: { flexDirection: "row", alignItems: "center", gap: 8 },
  badge: { borderRadius: 999, paddingHorizontal: 10, overflow: "hidden", fontWeight: "600" },
  timeRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingHorizontal: 8, minHeight: 52 },
});
