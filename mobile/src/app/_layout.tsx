import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PrefsProvider, usePrefs } from "@/lib/prefs";

SplashScreen.preventAutoHideAsync();

function Shell() {
  const { colors, scheme } = usePrefs();
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bgPage);
    SplashScreen.hideAsync();
  }, [colors.bgPage]);
  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bgPage } }} />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <PrefsProvider>
        <Shell />
      </PrefsProvider>
    </SafeAreaProvider>
  );
}
