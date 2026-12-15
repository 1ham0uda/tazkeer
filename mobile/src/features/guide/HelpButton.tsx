// The "?" at the top of every screen: opens the guide for that screen.
import { usePathname } from "expo-router";
import { Pressable, StyleSheet } from "react-native";
import { Icon } from "@/lib/icons";
import { usePrefs } from "@/lib/prefs";
import { guideRequests } from "./store";

export function HelpButton({ color, background }: { color?: string; background?: string }) {
  const { t, colors } = usePrefs();
  if (usePathname() === "/guide") return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.guide.button}
      hitSlop={6}
      onPress={() => guideRequests.set((n) => n + 1)}
      style={({ pressed }) => StyleSheet.flatten([styles.button, { borderColor: color ?? colors.borderSubtle, backgroundColor: background, opacity: pressed ? 0.6 : 1 }])}
    >
      <Icon name="help" size={22} color={color ?? colors.textPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: "center", justifyContent: "center" },
});
