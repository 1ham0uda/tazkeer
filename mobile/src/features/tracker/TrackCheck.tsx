// A done / not-done toggle for one tracker entry (as the website's TrackCheck),
// and the progress ring used on the tracker screen.
import type { Entry } from "@tazkeer/core/tracker/definitions";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { Icon } from "@/lib/icons";
import { usePrefs } from "@/lib/prefs";
import { isDone, mark, useTrackerState } from "./store";

export function TrackCheck({ entry, label, a11yLabel, disabled = false, compact = false }: { entry: Entry; label: string; a11yLabel?: string; disabled?: boolean; compact?: boolean }) {
  const { colors } = usePrefs();
  const { entries } = useTrackerState();
  const done = isDone(entries, entry);
  const off = disabled && !done;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done, disabled: off }}
      accessibilityLabel={a11yLabel ?? label}
      disabled={off}
      onPress={() => mark(entry, !done)}
      hitSlop={compact ? 8 : 0}
      style={({ pressed }) =>
        StyleSheet.flatten([
          compact ? styles.compact : styles.chip,
          { borderColor: done ? colors.brandPrimary : compact ? colors.controlOutline : colors.borderSubtle, backgroundColor: done ? colors.brandPrimary : "transparent", opacity: off ? 0.4 : pressed ? 0.75 : 1 },
        ])
      }
    >
      {/* Not done: an empty circle, so nothing looks already checked. */}
      {done ? (
        <Icon name="check" size={18} color={colors.onPrimary} />
      ) : compact ? null : (
        <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: colors.controlOutline }} />
      )}
      {!compact && <Text style={{ color: done ? colors.onPrimary : colors.textPrimary, fontSize: 15, fontWeight: "600" }}>{label}</Text>}
    </Pressable>
  );
}

/** A progress ring (one value, brand accent). The label carries the value for screen readers. */
export function Ring({ value, max, size = 96, label, children }: { value: number; max: number; size?: number; label: string; children: ReactNode }) {
  const { colors } = usePrefs();
  const stroke = size < 50 ? 4 : size < 80 ? 6 : 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const frac = max ? Math.min(1, value / max) : 0;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.borderSubtle} strokeWidth={stroke} fill="none" />
        {frac > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={colors.brandAccent}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${Math.max(frac * c, 0.01)} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      <View style={{ alignItems: "center" }} importantForAccessibility="no-hide-descendants">
        {children}
      </View>
    </View>
  );
}

/** A thin horizontal bar (0–1). */
export function Meter({ value }: { value: number }) {
  const { colors } = usePrefs();
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.bgSubtle, overflow: "hidden" }}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: 6, borderRadius: 3, backgroundColor: colors.brandAccent }} />
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1.5, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, minHeight: 42 },
  compact: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
});
