import type { ColorValue } from "react-native";
import { Tabs } from "expo-router/tabs";
import { PlayerBar } from "@/features/audio/PlayerBar";
import { QuickActionsSync } from "@/features/nav/QuickActions";
import { TabBar } from "@/features/nav/TabBar";
import { Icon, type IconName } from "@/lib/icons";
import { usePrefs } from "@/lib/prefs";

const tab =
  (icon: IconName) =>
  ({ color }: { color: ColorValue }) => (
    <Icon name={icon} size={24} color={String(color)} />
  );

export default function TabsLayout() {
  const { t, colors, scheme } = usePrefs();
  return (
    <>
      <QuickActionsSync />
      <Tabs
        // The recitation player bar sits just above the tab bar.
        tabBar={(props) => (
          <>
            <PlayerBar />
            <TabBar {...props} />
          </>
        )}
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor:
            scheme === "dark" ? colors.brandAccent : colors.brandPrimary,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarStyle: {
            backgroundColor: colors.bgSurface,
            borderTopColor: colors.borderSubtle,
          },
          tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
          sceneStyle: { backgroundColor: colors.bgPage },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{ title: t.app.tabs.prayer, tabBarIcon: tab("clock") }}
        />
        <Tabs.Screen
          name="quran"
          options={{ title: t.app.tabs.quran, tabBarIcon: tab("book") }}
        />
        <Tabs.Screen
          name="listen"
          options={{ title: t.app.tabs.listen, tabBarIcon: tab("headphones") }}
        />
        <Tabs.Screen
          name="adhkar"
          options={{ title: t.app.tabs.adhkar, tabBarIcon: tab("sun") }}
        />
        <Tabs.Screen
          name="more"
          options={{ title: t.app.tabs.more, tabBarIcon: tab("grid") }}
        />
      </Tabs>
    </>
  );
}
