import type { ColorValue } from "react-native";
import { Tabs } from "expo-router/tabs";
import { Icon, type IconName } from "@/lib/icons";
import { usePrefs } from "@/lib/prefs";

const tab = (icon: IconName) => ({ color }: { color: ColorValue }) => <Icon name={icon} size={26} color={String(color)} />;

export default function TabsLayout() {
  const { t, colors, scheme } = usePrefs();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: scheme === "dark" ? colors.brandAccent : colors.brandPrimary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { backgroundColor: colors.bgSurface, borderTopColor: colors.borderSubtle },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
        sceneStyle: { backgroundColor: colors.bgPage },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t.app.tabs.prayer, tabBarIcon: tab("clock") }} />
      <Tabs.Screen name="qibla" options={{ title: t.app.tabs.qibla, tabBarIcon: tab("compass") }} />
      <Tabs.Screen name="hijri" options={{ title: t.app.tabs.hijri, tabBarIcon: tab("calendar") }} />
      <Tabs.Screen name="settings" options={{ title: t.app.tabs.settings, tabBarIcon: tab("gear") }} />
    </Tabs>
  );
}
