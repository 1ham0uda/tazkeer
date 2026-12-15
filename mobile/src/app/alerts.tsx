// Prayer notification choices. Permission is asked only when the first prayer
// is switched on (point of need); the system can still delay notifications.
import { useEffect, useRef, useState } from "react";
import { AppState, Linking, Platform, Pressable, Switch, View } from "react-native";
import { muezzins, type MuezzinId } from "@tazkeer/core/alerts/adhan";
import { alertPrayers, beforeChoices, type AlertPrayer } from "@tazkeer/core/alerts/plan";
import { useAlerts } from "@/features/alerts/Alerts";
import { playAdhan, stopAdhan } from "@/features/alerts/adhanAudio";
import { PlayButton } from "@/features/alerts/PlayButton";
import { alarmAuthorization, alarmsSupported, fullScreenAllowed, openAlarmSettings, requestAlarmAuthorization, type AlarmAuth } from "../../modules/tazkeer-alarm";
import { markUsed } from "@/features/guide/store";
import { usePrayerPrefs } from "@/features/prayer/PrayerPrefs";
import { fill, minutesText } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, Choice, Note, Row, Screen, Txt, PageHeader } from "@/lib/ui";

export default function AlertsScreen() {
  const { t, locale, colors } = usePrefs();
  const { prefs: prayer } = usePrayerPrefs();
  const { prefs, update, permission, ask, until } = useAlerts();
  const a = t.app.alerts;
  const blocked = permission === "blocked" || permission === "denied";
  const [preview, setPreview] = useState<MuezzinId | null>(null);
  useEffect(() => () => stopAdhan(), []);
  // Full-screen alarms: iOS 26 and later (AlarmKit), Android 8 and later.
  const canAlarm = alarmsSupported();
  const android = Platform.OS === "android";
  const [alarmAuth, setAlarmAuth] = useState<AlarmAuth>("unavailable");
  const [fullScreen, setFullScreen] = useState(true);
  // Android grants alarms in Settings, not in a prompt: when the person comes
  // back from there, check again and finish choosing the alarm.
  const wantsAlarm = useRef(false);
  const latest = useRef({ prefs, update });
  latest.current = { prefs, update };
  useEffect(() => {
    if (!canAlarm) return;
    const check = async () => {
      const r = await alarmAuthorization();
      setAlarmAuth(r);
      setFullScreen(fullScreenAllowed());
      if (r === "authorized" && wantsAlarm.current) {
        wantsAlarm.current = false;
        latest.current.update({ ...latest.current.prefs, style: "alarm" });
      }
    };
    void check();
    const sub = AppState.addEventListener("change", (s) => s === "active" && void check());
    return () => sub.remove();
  }, [canAlarm]);

  async function chooseStyle(style: "notification" | "alarm") {
    if (style === "alarm" && alarmAuth !== "authorized") {
      // Asked here, when the person picks the alarm (point of need).
      if (android && permission !== "granted" && !(await ask())) return;
      wantsAlarm.current = android;
      const r = await requestAlarmAuthorization();
      setAlarmAuth(r);
      if (r !== "authorized") return;
      wantsAlarm.current = false;
    }
    update({ ...prefs, style });
  }

  async function togglePreview(id: MuezzinId) {
    if (preview === id) {
      stopAdhan();
      setPreview(null);
      return;
    }
    setPreview(id);
    await playAdhan(id, "dhuhr", () => setPreview(null));
  }

  async function toggle(k: AlertPrayer, on: boolean) {
    if (on && permission !== "granted" && !(await ask())) return;
    update({ ...prefs, on: { ...prefs.on, [k]: on } });
  }

  const untilText = until
    ? new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${until}T12:00:00Z`))
    : null;

  return (
    <Screen>
      <Back />
      <PageHeader icon="bell" title={a.title} lead={a.lead} />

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
            <Choice key={n} label={n === 0 ? a.beforeNone : fill(a.beforeN, { n: minutesText(n, locale) })} selected={prefs.before === n} onPress={() => {
              if (n) markUsed("alerts.before");
              update({ ...prefs, before: n });
            }} />
          ))}
        </Row>
      </Card>

      <Card>
        <Txt size="large" accessibilityRole="header">{a.sound}</Txt>
        <Row>
          <Choice label={a.soundAdhan} selected={prefs.sound === "adhan"} onPress={() => update({ ...prefs, sound: "adhan" })} />
          <Choice label={a.soundOn} selected={prefs.sound === "sound"} onPress={() => update({ ...prefs, sound: "sound" })} />
          <Choice label={a.soundOff} selected={prefs.sound === "silent"} onPress={() => update({ ...prefs, sound: "silent" })} />
        </Row>
        {prefs.sound === "adhan" && <Txt tone="secondary" size="small">{a.adhanNote}</Txt>}
      </Card>

      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Txt style={{ flex: 1, fontWeight: "600" }}>{a.phrases}</Txt>
          <Switch
            accessibilityLabel={a.phrases}
            value={prefs.phrases}
            onValueChange={(v) => update({ ...prefs, phrases: v })}
            trackColor={{ true: colors.brandPrimary, false: colors.borderSubtle }}
            ios_backgroundColor={colors.borderSubtle}
          />
        </View>
        <Txt tone="secondary" size="small">{a.phrasesNote}</Txt>
      </Card>

      {canAlarm && prefs.sound !== "silent" && (
        <Card>
          <Txt size="large" accessibilityRole="header">{a.styleLabel}</Txt>
          <Row>
            <Choice label={a.styleNotification} selected={prefs.style !== "alarm" || alarmAuth !== "authorized"} onPress={() => void chooseStyle("notification")} />
            <Choice label={a.styleAlarm} selected={prefs.style === "alarm" && alarmAuth === "authorized"} onPress={() => void chooseStyle("alarm")} />
          </Row>
          {prefs.style === "alarm" && alarmAuth === "authorized" && <Txt tone="secondary" size="small">{a.styleAlarmNote}</Txt>}
          {prefs.style === "alarm" && alarmAuth === "authorized" && !fullScreen && (
            <>
              <Txt tone="secondary" size="small">{a.fullScreenOff}</Txt>
              <Button kind="link" label={a.fullScreenAllow} onPress={() => openAlarmSettings("fullScreen")} />
            </>
          )}
          {alarmAuth === "denied" && (
            <>
              <Txt tone="secondary" size="small">{android ? a.styleAlarmDeniedAndroid : a.styleAlarmDenied}</Txt>
              <Button
                kind="link"
                label={t.app.openSettings}
                onPress={() => {
                  if (!android) return void Linking.openSettings();
                  wantsAlarm.current = true;
                  openAlarmSettings(permission === "granted" ? "exact" : "notifications");
                }}
              />
            </>
          )}
        </Card>
      )}

      {prefs.sound === "adhan" && (
        <Card>
          <Txt size="large" accessibilityRole="header">{a.muezzinLabel}</Txt>
          {muezzins.map((m, i) => {
            const on = prefs.muezzin === m.id;
            return (
              <View key={m.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56, borderTopWidth: i ? 0.5 : 0, borderColor: colors.borderSubtle }}>
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => update({ ...prefs, muezzin: m.id })}
                  style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}
                >
                  <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: on ? colors.brandPrimary : colors.borderSubtle, alignItems: "center", justifyContent: "center" }}>
                    {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brandPrimary }} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Txt>{m.name[locale]}</Txt>
                    <Txt tone="secondary" size="small">{m.place[locale]}</Txt>
                  </View>
                </Pressable>
                <PlayButton size={40} playing={preview === m.id} label={`${preview === m.id ? a.previewStop : a.preview}: ${m.name[locale]}`} onPress={() => void togglePreview(m.id)} />
              </View>
            );
          })}
        </Card>
      )}

      {untilText && permission === "granted" && <Txt tone="secondary">{fill(a.scheduledUntil, { date: untilText })}</Txt>}
      <Note>
        <Txt>{a.delayNote}</Txt>
      </Note>
    </Screen>
  );
}
