// Live hours:minutes:seconds until `target`, ticking each second.
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { usePrefs } from "@/lib/prefs";

type Labels = { hours: string; minutes: string; seconds: string };

export function Countdown({ target, labels, onElapsed, onBrand = false }: { target: Date; labels: Labels; onElapsed: () => void; onBrand?: boolean }) {
  const { locale, colors } = usePrefs();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let fired = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (!fired && t >= target.getTime()) {
        fired = true;
        onElapsed();
      }
    };
    const align = setTimeout(() => {
      tick();
      timer = setInterval(tick, 1000);
    }, 1000 - (Date.now() % 1000));
    return () => {
      clearTimeout(align);
      if (timer) clearInterval(timer);
    };
  }, [target, onElapsed]);

  const left = Math.max(0, Math.floor((target.getTime() - now) / 1000));
  const two = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  const parts = [
    [Math.floor(left / 3600), labels.hours],
    [Math.floor((left % 3600) / 60), labels.minutes],
    [left % 60, labels.seconds],
  ] as const;

  // Always hours:minutes:seconds from left to right, as on the website.
  // Hidden from screen readers: the sentence below it gives the same time.
  return (
    <View style={styles.row} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {parts.map(([value, label], i) => (
        <View key={label} style={styles.part}>
          {i > 0 && <Text style={StyleSheet.flatten([styles.sep, { color: onBrand ? colors.onPrimary : colors.textSecondary, opacity: onBrand ? 0.7 : 1 }])}>:</Text>}
          <View style={styles.unit}>
            <Text style={StyleSheet.flatten([styles.value, { color: onBrand ? colors.onPrimary : colors.textPrimary }])}>{two.format(value)}</Text>
            <Text style={StyleSheet.flatten([styles.label, { color: onBrand ? colors.onPrimary : colors.textSecondary, opacity: onBrand ? 0.8 : 1 }])}>{label}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", direction: "ltr", justifyContent: "center", alignItems: "flex-start" },
  part: { flexDirection: "row", alignItems: "flex-start" },
  unit: { alignItems: "center", minWidth: 64 },
  value: { fontSize: 40, lineHeight: 48, fontWeight: "700", fontVariant: ["tabular-nums"] },
  label: { fontSize: 13 },
  sep: { fontSize: 36, lineHeight: 46, marginHorizontal: 2 },
});
