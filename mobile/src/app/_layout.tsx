import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AlertsProvider } from "@/features/alerts/Alerts";
import { PrayerPrefsProvider } from "@/features/prayer/PrayerPrefs";
import { PrefsProvider, usePrefs } from "@/lib/prefs";

SplashScreen.preventAutoHideAsync();

function Shell() {
  const { colors, scheme, rtl } = usePrefs();
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bgPage);
    SplashScreen.hideAsync();
  }, [colors.bgPage]);
  return (
    // Direction for the whole app (screens and tab bar) follows the app
    // language, not the phone's, and changes without a restart.
    <View style={{ flex: 1, direction: rtl ? "rtl" : "ltr", backgroundColor: colors.bgPage }}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bgPage } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="prayer-settings" />
        <Stack.Screen name="alerts" />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <PrefsProvider>
        <PrayerPrefsProvider>
          <AlertsProvider>
            <Shell />
          </AlertsProvider>
        </PrayerPrefsProvider>
      </PrefsProvider>
    </SafeAreaProvider>
  );
}
