// Development only: rings a full-screen adhan alarm twenty seconds from now, to
// try the alarm without waiting for a prayer time. Open tazkeer://dev-alarm.
// The real schedule is put back the next time the app opens.
import { useEffect, useState } from "react";
import { alarmSound, fullAdhan, muezzinById } from "@tazkeer/core/alerts/adhan";
import { useAlerts } from "@/features/alerts/Alerts";
import { fill } from "@/lib/i18n";
import { writeText } from "@/lib/kv";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, PageHeader, Screen, Txt } from "@/lib/ui";
import { alarmsSupported, replaceAlarms, requestAlarmAuthorization } from "../../modules/tazkeer-alarm";

export default function DevAlarm() {
  const { t, locale, colors } = usePrefs();
  const { prefs } = useAlerts();
  const [status, setStatus] = useState("…");

  async function ring() {
    if (!__DEV__) return setStatus("Development builds only.");
    if (!alarmsSupported()) return setStatus("Full-screen alarms are not available here (iOS 26+ or Android 8+).");
    const auth = await requestAlarmAuthorization();
    if (auth !== "authorized") return setStatus(`Alarm permission: ${auth}`);
    const n = await replaceAlarms(
      [
        {
          epochSeconds: Date.now() / 1000 + 20,
          title: fill(t.app.alerts.adhanTitle, { prayer: t.prayer.names.maghrib }),
          stopLabel: t.app.alerts.alarmStop,
          sound: alarmSound(fullAdhan(prefs.muezzin, "maghrib").file),
        },
      ],
      colors.brandPrimary,
    );
    // The test replaced the real alarms. Only after it has rung, mark the
    // schedule as stale, so opening the app again puts the real alarms back
    // (doing it now would cancel the test before it rings).
    setTimeout(() => writeText("tazkeer.alerts.signature", ""), 30_000);
    setStatus(n ? `Alarm set for 20 seconds from now: lock the screen (⌘L) to see it full screen · ${muezzinById(prefs.muezzin).name[locale]}` : "The system refused the alarm.");
  }

  useEffect(() => {
    void ring();
    // Once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen>
      <Back />
      <PageHeader icon="bell" title="Alarm test" />
      <Card>
        <Txt>{status}</Txt>
        <Button label="Again" onPress={() => void ring()} />
      </Card>
    </Screen>
  );
}
