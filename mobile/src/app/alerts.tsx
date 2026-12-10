// Prayer notification choices. Permission is asked only when the first prayer
// is switched on (point of need); the system can still delay notifications.
import { router } from "expo-router";
import { Linking, Switch, View } from "react-native";
import { alertPrayers, beforeChoices, type AlertPrayer } from "@tazkeer/core/alerts/plan";
import { useAlerts } from "@/features/alerts/Alerts";
import { usePrayerPrefs } from "@/features/prayer/PrayerPrefs";
import { fill, minutesText } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Button, Card, Choice, Note, Row, Screen, Txt } from "@/lib/ui";

export default function AlertsScreen() {
  const { t, locale, colors } = usePrefs();
  const { prefs: prayer } = usePrayerPrefs();
  const { prefs, update, permission, ask, until } = useAlerts();
  const a = t.app.alerts;
  const blocked = permission === "blocked" || permission === "denied";

  async function toggle(k: AlertPrayer, on: boolean) {
    if (on && permission !== "granted" && !(await ask())) return;
    update({ ...prefs, on: { ...prefs.on, [k]: on } });
  }

  const untilText = until
    ? new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${until}T12:00:00Z`))
    : null;

  return (
    <Screen>
      <Button kind="link" icon="chevron-start" label={t.app.back} onPress={() => router.back()} />
      <Txt size="title" accessibilityRole="header">{a.title}</Txt>
      <Txt tone="secondary">{a.lead}</Txt>

      {!prayer.location && (
        <Note tone="warning">
          <Txt>{a.noLocation}</Txt>
        </Note>
      )}
      {blocked && (
        <Note tone="warning">
          <Txt>{a.denied}</Txt>
          <Button kind="link" label={t.app.openSettings} onPress={() => void Linking.openSettings()} />
        </Note>
      )}

      <Card>
        <Txt size="large" accessibilityRole="header">{a.prayersLabel}</Txt>
        {alertPrayers.map((k, i) => (
          <View key={k} style={{ flexDirection: "row", alignItems: "center", minHeight: 52, borderTopWidth: i ? 0.5 : 0, borderColor: colors.borderSubtle }}>
            <Txt style={{ flex: 1 }}>{t.prayer.names[k]}</Txt>
            <Switch
              accessibilityLabel={t.prayer.names[k]}
              value={prefs.on[k] && permission === "granted"}
              disabled={!prayer.location}
              onValueChange={(v) => void toggle(k, v)}
              trackColor={{ true: colors.brandPrimary, false: colors.borderSubtle }}
              ios_backgroundColor={colors.borderSubtle}
            />
          </View>
        ))}
      </Card>

      <Card>
        <Txt size="large" accessibilityRole="header">{a.before}</Txt>
        <Row>
          {beforeChoices.map((n) => (
            <Choice key={n} label={n === 0 ? a.beforeNone : fill(a.beforeN, { n: minutesText(n, locale) })} selected={prefs.before === n} onPress={() => update({ ...prefs, before: n })} />
          ))}
        </Row>
      </Card>

      <Card>
        <Txt size="large" accessibilityRole="header">{a.sound}</Txt>
        <Row>
          <Choice label={a.soundOn} selected={prefs.sound === "sound"} onPress={() => update({ ...prefs, sound: "sound" })} />
          <Choice label={a.soundOff} selected={prefs.sound === "silent"} onPress={() => update({ ...prefs, sound: "silent" })} />
        </Row>
        <Txt tone="secondary" size="small">{a.adhanNote}</Txt>
      </Card>

      {untilText && permission === "granted" && <Txt tone="secondary">{fill(a.scheduledUntil, { date: untilText })}</Txt>}
      <Note>
        <Txt>{a.delayNote}</Txt>
      </Note>
    </Screen>
  );
}
