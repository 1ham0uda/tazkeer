// Small building blocks that follow the chosen language direction and theme.
// Direction is applied per view (style.direction) so switching Arabic/English
// takes effect at once, without restarting the app.
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type TextProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePrefs } from "./prefs";

export function Screen({ children }: { children: ReactNode }) {
  const { rtl, colors } = usePrefs();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bgPage }}
      contentContainerStyle={StyleSheet.flatten([styles.screen, { direction: rtl ? "rtl" : "ltr", paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }])}
    >
      {children}
    </ScrollView>
  );
}

type Tone = "primary" | "secondary";
export function Txt({ tone = "primary", style, ...rest }: TextProps & { tone?: Tone }) {
  const { rtl, colors } = usePrefs();
  return (
    <Text
      {...rest}
      style={[
        // Under an RTL parent, React Native mirrors "left" to the right edge, so "left"
        // means "start of the line" in both languages.
        { color: tone === "primary" ? colors.textPrimary : colors.textSecondary, textAlign: "left", writingDirection: rtl ? "rtl" : "ltr", fontSize: 17, lineHeight: 26 },
        style,
      ]}
    />
  );
}

export function Card({ children }: { children: ReactNode }) {
  const { colors } = usePrefs();
  return <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>{children}</View>;
}

export function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { colors } = usePrefs();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.choice,
        { borderColor: selected ? colors.controlOutline : colors.borderSubtle, backgroundColor: selected ? colors.brandPrimary : "transparent" },
      ]}
    >
      <Text style={{ color: selected ? colors.onPrimary : colors.textPrimary, fontSize: 16, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 20, gap: 16 },
  card: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 8 },
  choice: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 18, minHeight: 44, justifyContent: "center" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
});
