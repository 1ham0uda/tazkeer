import { router } from "expo-router";
import { Pressable, StyleSheet } from "react-native";
import { themeChoices } from "@tazkeer/core/theme/theme";
import { languageNames, locales } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Card, Choice, Row, Screen, Txt } from "@/lib/ui";

export default function Settings() {
  const { t, locale, setLocale, theme, setTheme, colors } = usePrefs();
  return (
    <Screen>
      <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={12} style={styles.back}>
        <Txt style={{ color: colors.link, fontWeight: "600" }}>{t.back}</Txt>
      </Pressable>
      <Txt style={styles.title} accessibilityRole="header">{t.settings}</Txt>
      <Card>
        <Txt style={styles.label}>{t.language}</Txt>
        <Row>
          {locales.map((l) => (
            <Choice key={l} label={languageNames[l]} selected={l === locale} onPress={() => setLocale(l)} />
          ))}
        </Row>
      </Card>
      <Card>
        <Txt style={styles.label}>{t.theme}</Txt>
        <Row>
          {themeChoices.map((c) => (
            <Choice key={c} label={t.themes[c]} selected={c === theme} onPress={() => setTheme(c)} />
          ))}
        </Row>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" },
  title: { fontSize: 28, lineHeight: 38, fontWeight: "700" },
  label: { fontWeight: "600" },
});
