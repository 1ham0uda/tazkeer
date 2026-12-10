// Tasbih: named counters with today's count, rounds toward a target and a
// running total, kept on this phone. Labels are the person's own words.
import { counterLabel } from "@tazkeer/core/tasbih/label";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { resetKeys, tap, tasbihKey, useCounts } from "@/features/counts/counts";
import { addCounter, addToTotal, editCounter, ensureDefault, removeCounter, useTasbihList } from "@/features/tasbih/store";
import { complete, tick } from "@/lib/haptics";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, Choice, Row, Screen, Txt, PageHeader } from "@/lib/ui";

const TARGETS = [null, 33, 100, 1000] as const;

export default function TasbihScreen() {
  const { t, locale, colors, rtl } = usePrefs();
  const s = t.tasbih;
  const nf = new Intl.NumberFormat(locale);
  const items = useTasbihList();
  const counts = useCounts();
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [label, setLabel] = useState("");
  const [target, setTarget] = useState<number | null>(33);

  useEffect(() => ensureDefault(s.defaultLabel), [s.defaultLabel]);

  const current = items.find((x) => x.id === selected) ?? items[0];
  if (!current) return <Screen><Back /></Screen>;
  const today = counts[tasbihKey(current.id)] ?? 0;
  const goal = current.target;
  const inRound = goal ? today % goal : today;
  const rounds = goal ? Math.floor(today / goal) : 0;
  const roundJustDone = goal !== null && today > 0 && inRound === 0;

  function count() {
    const next = tap(tasbihKey(current.id))[tasbihKey(current.id)];
    addToTotal(current.id, 1);
    if (goal && next % goal === 0) complete();
    else tick();
  }

  function startEdit(id: string | "new") {
    const it = id === "new" ? null : items.find((x) => x.id === id);
    setLabel(it ? counterLabel(it, s.defaultLabel) : "");
    setTarget(it ? it.target : 33);
    setEditing(id);
  }

  function save() {
    if (!label.trim()) return;
    if (editing === "new") setSelected(addCounter(label, target));
    else if (editing) editCounter(editing, label, target);
    setEditing(null);
  }

  function confirmDelete(id: string) {
    Alert.alert(s.delete, s.deleteConfirm, [
      { text: s.cancel, style: "cancel" },
      { text: s.delete, style: "destructive", onPress: () => { removeCounter(id); resetKeys([tasbihKey(id)]); setEditing(null); setSelected(null); } },
    ]);
  }

  return (
    <Screen>
      <Back />
      <PageHeader icon="beads" title={s.title} lead={s.lead} />

      {items.length > 1 && (
        <Row>
          {items.map((x) => (
            <Choice key={x.id} label={counterLabel(x, s.defaultLabel)} selected={x.id === current.id} onPress={() => setSelected(x.id)} />
          ))}
        </Row>
      )}

      {editing ? (
        <Card>
          <Txt style={{ fontWeight: "600" }}>{s.label}</Txt>
          <TextInput
            value={label}
            onChangeText={setLabel}
            maxLength={60}
            placeholder={s.labelHint}
            placeholderTextColor={colors.textSecondary}
            accessibilityLabel={s.label}
            style={StyleSheet.flatten([styles.input, { color: colors.textPrimary, borderColor: colors.controlOutline, textAlign: rtl ? "right" : "left" }])}
          />
          <Txt style={{ fontWeight: "600" }}>{s.target}</Txt>
          <Row>
            {TARGETS.map((g) => (
              <Choice key={String(g)} label={g ? nf.format(g) : s.noTarget} selected={g === target} onPress={() => setTarget(g)} />
            ))}
          </Row>
          <Row>
            <Button kind="primary" label={s.save} disabled={!label.trim()} onPress={save} />
            <Button label={s.cancel} onPress={() => setEditing(null)} />
            {editing !== "new" && items.length > 1 && <Button kind="link" label={s.delete} onPress={() => confirmDelete(editing)} />}
          </Row>
        </Card>
      ) : (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={s.tapLabel.replace("{n}", nf.format(today))}
            onPress={count}
            style={({ pressed }) => StyleSheet.flatten([styles.tap, { backgroundColor: colors.brandPrimary, borderColor: colors.brandAccent, transform: [{ scale: pressed ? 0.97 : 1 }] }])}
          >
            <Text style={{ color: colors.onPrimary, fontSize: 18, fontWeight: "600" }}>{counterLabel(current, s.defaultLabel)}</Text>
            <Text style={{ color: colors.onPrimary, fontSize: 64, fontWeight: "700" }}>{nf.format(goal ? inRound : today)}</Text>
            {goal ? <Text style={{ color: colors.onPrimary, fontSize: 16 }}>{`/ ${nf.format(goal)}`}</Text> : null}
            <Text style={{ color: colors.onPrimary, fontSize: 15, marginTop: 6 }}>{roundJustDone ? s.roundDone : s.tap}</Text>
          </Pressable>
          <View style={styles.stats}>
            <Stat label={s.today} value={nf.format(today)} />
            {goal ? <Stat label={s.roundsLabel} value={nf.format(rounds)} /> : null}
            <Stat label={s.total} value={nf.format(current.total)} />
          </View>
          <Row>
            <Button icon="reset" label={s.resetToday} disabled={today === 0} onPress={() => resetKeys([tasbihKey(current.id)])} />
            <Button label={s.edit} onPress={() => startEdit(current.id)} />
            <Button icon="plus" label={s.add} onPress={() => startEdit("new")} />
          </Row>
        </>
      )}
      <Txt tone="secondary" size="small">{t.app.tasbihLocal}</Txt>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ alignItems: "center", flex: 1 }}>
      <Txt tone="secondary" size="small" style={{ textAlign: "center" }}>{label}</Txt>
      <Txt size="large" style={{ textAlign: "center" }}>{value}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  tap: { alignSelf: "center", width: 260, height: 260, borderRadius: 130, borderWidth: 4, alignItems: "center", justifyContent: "center" },
  stats: { flexDirection: "row", gap: 8 },
  input: { borderWidth: 1.5, borderRadius: 12, minHeight: 48, paddingHorizontal: 14, fontSize: 17 },
});
