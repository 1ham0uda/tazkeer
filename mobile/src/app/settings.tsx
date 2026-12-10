import Constants from "expo-constants";
import { Image, StyleSheet, View } from "react-native";
import { themeChoices } from "@tazkeer/core/theme/theme";
import { fill, languageNames, locales } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { router } from "expo-router";
import { Back, Button, Card, Choice, Row, Screen, Txt } from "@/lib/ui";

const marks = { light: require("../../assets/splash-icon-light.png"), dark: require("../../assets/splash-icon-dark.png") };

export default function Settings() {
  const { t, locale, setLocale, theme, setTheme, scheme } = usePrefs();
  return (
    <Screen>
      <Back />
      <Txt size="title" accessibilityRole="header">{t.app.settings}</Txt>
      <Card>
        <Txt style={styles.label}>{t.app.language}</Txt>
        <Row>
          {locales.map((l) => (
            <Choice key={l} label={languageNames[l]} selected={l === locale} onPress={() => setLocale(l)} />
          ))}
        </Row>
      </Card>
      <Card>
        <Txt style={styles.label}>{t.app.theme}</Txt>
        <Row>
          {themeChoices.map((c) => (
            <Choice key={c} label={t.app.themes[c]} selected={c === theme} onPress={() => setTheme(c)} />
          ))}
        </Row>
      </Card>
      <Button label={t.app.alerts.open} icon="bell" onPress={() => router.push("/alerts")} />
      <View style={styles.about}>
        <Image source={marks[scheme]} style={styles.mark} accessibilityIgnoresInvertColors />
        <Txt size="large" style={styles.center}>{t.app.name}</Txt>
        <Txt tone="secondary" style={styles.center}>{t.app.tagline}</Txt>
        <Txt tone="secondary" size="small" style={styles.center}>{fill(t.app.version, { v: Constants.expoConfig?.version ?? "" })}</Txt>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontWeight: "600" },
  about: { alignItems: "center", gap: 4, marginTop: 16 },
  mark: { width: 64, height: 64 },
  center: { textAlign: "center" },
});
