import { router } from "expo-router";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { dateInZone } from "@tazkeer/core/prayer/calc";
import { formatHijri, toHijri } from "@tazkeer/core/hijri/hijri";
import { usePrefs } from "@/lib/prefs";
import { Card, Screen, Txt } from "@/lib/ui";

const marks = { light: require("../../assets/splash-icon-light.png"), dark: require("../../assets/splash-icon-dark.png") };

export default function Home() {
  const { t, locale, scheme, colors } = usePrefs();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const hijri = toHijri(dateInZone(new Date(), zone));
  const gregorian = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: zone }).format(new Date());

  return (
    <Screen>
      <View style={styles.header}>
        <Image source={marks[scheme]} style={styles.mark} accessibilityIgnoresInvertColors />
        <Txt style={styles.title}>{t.appName}</Txt>
        <Txt tone="secondary" style={styles.center}>{t.tagline}</Txt>
      </View>
      <Card>
        <Txt tone="secondary">{t.today}</Txt>
        <Txt style={styles.big}>{gregorian}</Txt>
        {hijri && <Txt style={styles.big}>{formatHijri(hijri, t.hijri.months, t.hijri.format, locale)}</Txt>}
        <Txt tone="secondary" style={styles.small}>{t.hijriCalendar}</Txt>
      </Card>
      <Txt tone="secondary" style={styles.small}>{t.building}</Txt>
      <Pressable accessibilityRole="button" onPress={() => router.push("/settings")} style={StyleSheet.flatten([styles.button, { backgroundColor: colors.brandPrimary }])}>
        <Txt style={StyleSheet.flatten([styles.buttonText, { color: colors.onPrimary }])}>{t.settings}</Txt>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", gap: 6, marginTop: 24, marginBottom: 8 },
  mark: { width: 88, height: 88 },
  title: { fontSize: 34, lineHeight: 46, fontWeight: "700", textAlign: "center" },
  center: { textAlign: "center" },
  big: { fontSize: 20, lineHeight: 30, fontWeight: "600" },
  small: { fontSize: 14, lineHeight: 21 },
  button: { borderRadius: 999, minHeight: 48, justifyContent: "center", paddingHorizontal: 20 },
  buttonText: { textAlign: "center", fontWeight: "600" },
});
