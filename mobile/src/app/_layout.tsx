import { Stack, useSegments } from "expo-router";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AdhanOpener } from "@/features/alerts/AdhanOpener";
import { LaunchRoute } from "@/features/nav/LaunchRoute";
import { AlertsProvider } from "@/features/alerts/Alerts";
import { PlayerBar } from "@/features/audio/PlayerBar";
import { GuideHost } from "@/features/guide/GuideHost";
import { KhatmaReminderSync } from "@/features/tracker/KhatmaReminder";
import { UsageBeacon } from "@/features/usage/UsageBeacon";
import { WidgetSync } from "@/features/widgets/WidgetSync";
import { startSync } from "@/features/sync/engine";
import { PrayerPrefsProvider } from "@/features/prayer/PrayerPrefs";
import { PrefsProvider, usePrefs } from "@/lib/prefs";

SplashScreen.preventAutoHideAsync();

// Amiri Quran and Amiri (SIL OFL 1.1), copied and checked by scripts/build_mobile_packs.mjs.
const fonts = {
  AmiriQuran: require("../../content/fonts/AmiriQuran.ttf"),
  Amiri: require("../../content/fonts/Amiri-Regular.ttf"),
};

function Shell() {
  const { colors, scheme, rtl } = usePrefs();
  // If a font fails to load, the system Arabic font is used rather than blocking the app.
  const [loaded, error] = useFonts(fonts);
  // The tab screens show the player bar above the tab bar (tabs layout); other screens show it here.
  const inTabs = useSegments()[0] === "(tabs)";
  const ready = loaded || !!error;
  // Account sync runs in the background when signed in (stage M4).
  useEffect(() => startSync(), []);
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bgPage);
    if (ready) SplashScreen.hideAsync();
  }, [colors.bgPage, ready]);
  if (!ready) return null;
  return (
    // Direction for the whole app (screens and tab bar) follows the app
    // language, not the phone's, and changes without a restart.
    <View style={{ flex: 1, direction: rtl ? "rtl" : "ltr", backgroundColor: colors.bgPage }}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      {/* iOS lets each screen set the status bar (react-native-screens), so the style is set here too. */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bgPage }, statusBarStyle: scheme === "dark" ? "light" : "dark" }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
      {!inTabs && <PlayerBar bottomInset />}
      <GuideHost />
      <KhatmaReminderSync />
      <WidgetSync />
      <AdhanOpener />
      <LaunchRoute />
      <UsageBeacon />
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
