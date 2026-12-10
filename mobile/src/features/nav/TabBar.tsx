// The bottom tab bar: the active tab's icon sits in a soft pill, labels stay
// readable, and the bar clears the home indicator. Order follows the language
// direction (the root sets it).
import type { ComponentProps } from "react";
import type { Tabs } from "expo-router/tabs";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePrefs } from "@/lib/prefs";

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

export function TabBar({ state, descriptors, emitter, navigateToTab }: Props) {
  const { colors, scheme } = usePrefs();
  const insets = useSafeAreaInsets();
  const active = scheme === "dark" ? colors.brandAccent : colors.brandPrimary;
  return (
    <View style={[styles.bar, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle, paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        if ((options as { href?: unknown }).href === null) return null;
        const focused = state.index === index;
        const color = focused ? active : colors.textSecondary;
        const label = typeof options.title === "string" ? options.title : route.name;
        const onPress = () => {
          const e = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !e.defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={onPress}
            onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
            style={styles.item}
          >
            <View style={[styles.pill, focused && { backgroundColor: `${active}22` }]}>{options.tabBarIcon?.({ focused, color, size: 24 })}</View>
            <Text numberOfLines={1} style={{ color, fontSize: 12, fontWeight: focused ? "700" : "500" }}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    paddingHorizontal: 6,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -2 },
    elevation: 8,
  },
  item: { flex: 1, alignItems: "center", gap: 3, minHeight: 50 },
  pill: { width: 58, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
});
