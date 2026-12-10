// Set, follow and change a reading plan for the current khatma (as the
// website's KhatmaPlanBox). The plan is a tracker entry, so it syncs like the rest.
import { type Entry } from "@tazkeer/core/tracker/definitions";
import { khatmaPlan, type Khatma } from "@tazkeer/core/tracker/stats";
import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Button, Choice, Row, Txt } from "@/lib/ui";
import { KhatmaReminderSettings } from "./KhatmaReminder";
import { mark } from "./store";
import { Meter } from "./TrackCheck";

const CHOICES = [7, 10, 15, 20, 30, 60] as const;
const toLatin = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660));

export function KhatmaPlanBox({ list, k, today, onOpenPage }: { list: Entry[]; k: Khatma; today: string; onOpenPage: (page: number) => void }) {
  const { t, locale, colors } = usePrefs();
  const tr = t.tracker;
  const [editing, setEditing] = useState(false);
  const [days, setDays] = useState(30);
  const [custom, setCustom] = useState("");
  const plan = khatmaPlan(list, k, today);
  const nf = new Intl.NumberFormat(locale);
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" });
  const period = `k${k.current}`;
  const planEntries = list.filter((e) => e.kind === "khatma" && e.ref.startsWith("plan-") && e.period === period);

  const setPlan = (n: number) => {
    for (const e of planEntries) mark(e, false);
    mark({ kind: "khatma", ref: `plan-${n}`, period, on: today }, true);
    setEditing(false);
  };

  if (plan && !editing) {
    const ended = plan.daysLeft === 0 && !plan.done;
    return (
      <View style={[styles.box, { borderColor: colors.borderSubtle }]}>
        <Txt size="large">{tr.planTitle}</Txt>
        <Txt tone="secondary">{fill(tr.planSummary, { n: nf.format(plan.days), date: date.format(new Date(plan.endOn + "T00:00:00Z")) })}</Txt>
        {plan.done ? (
          <Txt>{tr.planDone}</Txt>
        ) : ended ? (
          <Txt>{tr.planEnded}</Txt>
        ) : (
          <>
            <Txt style={{ fontWeight: "700" }}>{fill(tr.planToday, { n: nf.format(plan.todayTarget) })}</Txt>
            {plan.nextPage ? <Button kind="primary" label={fill(tr.planFrom, { p: nf.format(plan.nextPage) })} onPress={() => onOpenPage(plan.nextPage!)} /> : null}
            <Meter value={plan.readToday / Math.max(1, plan.todayTarget)} />
            <Txt tone="secondary" size="small">
              {fill(tr.planReadToday, { n: nf.format(plan.readToday), total: nf.format(plan.todayTarget) })} · {fill(tr.planDaysLeft, { n: nf.format(plan.daysLeft) })}
            </Txt>
            <Txt tone="secondary" size="small">
              {tr.planNote}
            </Txt>
            <KhatmaReminderSettings />
          </>
        )}
        <Row>
          <Button kind="link" label={tr.planChange} onPress={() => setEditing(true)} />
          <Button kind="link" label={tr.planRemove} onPress={() => planEntries.forEach((e) => mark(e, false))} />
        </Row>
      </View>
    );
  }

  const customN = Number(toLatin(custom.trim()));
  const chosen = custom.trim() ? (Number.isInteger(customN) && customN >= 1 && customN <= 365 ? customN : null) : days;
  return (
    <View style={[styles.box, { borderColor: colors.borderSubtle }]}>
      <Txt size="large">{tr.planTitle}</Txt>
      <Txt tone="secondary">{tr.planNone}</Txt>
      <View style={styles.choices} accessibilityLabel={tr.planChoose}>
        {CHOICES.map((n) => (
          <Choice key={n} label={fill(tr.planDays, { n: nf.format(n) })} selected={!custom.trim() && days === n} onPress={() => (setDays(n), setCustom(""))} />
        ))}
      </View>
      <View style={styles.custom}>
        <Txt>{tr.planCustom}</Txt>
        <TextInput
          value={custom}
          onChangeText={setCustom}
          keyboardType="number-pad"
          placeholder="1–365"
          placeholderTextColor={colors.textSecondary}
          maxLength={3}
          accessibilityLabel={tr.planCustom}
          style={[styles.input, { borderColor: colors.borderSubtle, color: colors.textPrimary }]}
        />
      </View>
      <Row>
        <Button kind="primary" label={tr.planSet} disabled={!chosen} onPress={() => chosen && setPlan(chosen)} />
        {editing && <Button label={tr.cancel} onPress={() => setEditing(false)} />}
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  custom: { flexDirection: "row", alignItems: "center", gap: 10 },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, minWidth: 80, fontSize: 16, textAlign: "center" },
});
