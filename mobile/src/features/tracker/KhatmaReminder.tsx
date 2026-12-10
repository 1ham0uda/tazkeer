// The khatma reminder's switch and time (inside the plan box), and the
// component that keeps the scheduled reminders in step with the tracker.
import { useEffect } from "react";
import { AppState, Linking, StyleSheet, Switch, View } from "react-native";
import { useAlerts } from "@/features/alerts/Alerts";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Button, IconButton, Txt } from "@/lib/ui";
import { reminderStore, scheduleKhatmaReminder } from "./reminder";
import { useTrackerList } from "./store";

const STEP = 15;

export function KhatmaReminderSettings() {
  const { t, locale, colors } = usePrefs();
  const r = t.app.khatmaReminder;
  const prefs = reminderStore.use();
  const { permission, ask } = useAlerts();
  const blocked = permission === "blocked" || permission === "denied";
  const time = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(new Date(2000, 0, 1, prefs.hour, prefs.minute));
  const shift = (by: number) => {
    const total = (((prefs.hour * 60 + prefs.minute + by) % 1440) + 1440) % 1440;
    reminderStore.set({ ...prefs, hour: Math.floor(total / 60), minute: total % 60 });
  };
  const toggle = async (on: boolean) => {
    // Permission is asked here, when the user turns the reminder on (point of need).
    if (on && permission !== "granted" && !(await ask())) return;
    reminderStore.set({ ...prefs, on });
  };
  const on = prefs.on && permission === "granted";

  return (
    <View style={[styles.box, { borderColor: colors.borderSubtle }]}>
      <View style={styles.row}>
        <Txt style={{ flex: 1 }}>{r.label}</Txt>
        <Switch
          accessibilityLabel={r.label}
          value={on}
          onValueChange={(v) => void toggle(v)}
          trackColor={{ true: colors.brandPrimary, false: colors.borderSubtle }}
          ios_backgroundColor={colors.borderSubtle}
        />
      </View>
      <Txt tone="secondary" size="small">
        {r.lead}
      </Txt>
      {on && (
        <View style={styles.row} accessibilityLabel={`${r.time}: ${time}`}>
          <Txt style={{ flex: 1 }}>{r.time}</Txt>
          <IconButton icon="minus" label={r.earlier} onPress={() => shift(-STEP)} />
          <Txt size="large" style={{ minWidth: 90, textAlign: "center" }}>
            {time}
          </Txt>
          <IconButton icon="plus" label={r.later} onPress={() => shift(STEP)} />
        </View>
      )}
      {blocked && prefs.on && (
        <>
          <Txt tone="secondary" size="small">
            {r.denied}
          </Txt>
          <Button kind="link" label={t.app.openSettings} onPress={() => void Linking.openSettings()} />
        </>
      )}
      {on && (
        <Txt tone="secondary" size="small">
          {t.app.alerts.delayNote}
        </Txt>
      )}
    </View>
  );
}

/** Mounted once (root layout): reschedules when the list, the choice or the language change, and when the app comes back. */
export function KhatmaReminderSync() {
  const { t, locale } = usePrefs();
  const { list } = useTrackerList();
  const prefs = reminderStore.use();
  const { permission } = useAlerts();
  useEffect(() => {
    const nf = new Intl.NumberFormat(locale);
    const tr = t.tracker;
    const texts = {
      title: tr.planTitle,
      body: (pages: number, from: number | null) => [fill(tr.planToday, { n: nf.format(pages) }), from ? fill(tr.planFrom, { p: nf.format(from) }) : ""].filter(Boolean).join(" · "),
    };
    const run = () => void scheduleKhatmaReminder(list, texts);
    const timer = setTimeout(run, 800); // marks come in bursts
    const sub = AppState.addEventListener("change", (s) => s === "active" && run());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [list, prefs, permission, t, locale]);
  return null;
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
});
