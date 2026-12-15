// Repeating a passage to memorise it: in the player's settings and in the ayah sheet.
import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { AYAH_COUNTS } from "@tazkeer/core/audio/model";
import { markUsed } from "@/features/guide/store";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Button, Choice, Row, Txt } from "@/lib/ui";
import { play, setSettings, usePlayer } from "./player";

/** 0 = without end. */
export const REPEATS = [1, 2, 3, 5, 10, 0];

/** A passage to repeat. `fresh` (the ayah sheet) starts from the pressed ayah alone, whatever is already repeating. */
export function RangeForm({ surah, ayah, fresh, onDone }: { surah: number; ayah: number; fresh?: boolean; onDone?: () => void }) {
  const s = usePlayer();
  const { t, locale, colors } = usePrefs();
  const a = t.audio;
  const nf = new Intl.NumberFormat(locale, { useGrouping: false });
  const max = AYAH_COUNTS[surah - 1];
  const active = fresh ? null : s.settings.range;
  const [from, setFrom] = useState(String(active?.from ?? ayah));
  const [to, setTo] = useState(String(active?.to ?? (fresh ? ayah : Math.min(max, ayah + 4))));
  const [loops, setLoops] = useState(active?.loops ?? 3);
  const clamp = (v: string) => Math.min(max, Math.max(1, Math.round(Number(v.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))))) || 1));
  const input = StyleSheet.flatten([styles.input, { borderColor: colors.controlOutline, color: colors.textPrimary, backgroundColor: colors.bgSurface }]);
  return (
    <View style={{ gap: 10 }}>
      <Txt style={{ fontWeight: "700" }}>{a.range}</Txt>
      <Txt tone="secondary" size="small">{a.rangeHint}</Txt>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt size="small">{a.from}</Txt>
          <TextInput style={input} keyboardType="number-pad" value={from} onChangeText={setFrom} onBlur={() => setFrom(String(clamp(from)))} accessibilityLabel={a.from} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt size="small">{a.to}</Txt>
          <TextInput style={input} keyboardType="number-pad" value={to} onChangeText={setTo} onBlur={() => setTo(String(clamp(to)))} accessibilityLabel={a.to} />
        </View>
      </View>
      <Txt size="small">{a.loops}</Txt>
      <Row>
        {REPEATS.map((n) => (
          <Choice key={n} label={n === 0 ? a.endless : fill(a.times, { n: nf.format(n) })} selected={loops === n} onPress={() => setLoops(n)} />
        ))}
      </Row>
      <Row>
        <Button
          kind="primary"
          label={a.applyRange}
          onPress={() => {
            const x = clamp(from), y = clamp(to);
            const lo = Math.min(x, y), hi = Math.max(x, y);
            markUsed("reader.memorise");
            void play({ surah, ayah: lo, settings: { range: { surah, from: lo, to: hi, loops } } });
            onDone?.();
          }}
        />
        {active && <Button label={a.clearRange} onPress={() => setSettings({ range: null })} />}
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1.5, borderRadius: 12, minHeight: 48, paddingHorizontal: 14, fontSize: 18 },
});
