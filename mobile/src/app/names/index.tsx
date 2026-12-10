// The ninety-nine names (al-Qahtani, Sharh Asma' Allah al-Husna; Arabic only).
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { loadNames } from "@/content/names";
import { ARABIC_FONT } from "@/features/quran/font";
import { usePrefs } from "@/lib/prefs";
import { Back, Card, ListRow, Screen, Txt, useArabicStyle } from "@/lib/ui";

export default function Names() {
  const { t, locale, colors } = usePrefs();
  const ar = useArabicStyle();
  const nf = new Intl.NumberFormat(locale);
  return (
    <Screen>
      <Back />
      <Txt size="title" accessibilityRole="header">{t.names.title}</Txt>
      <Txt tone="secondary">{t.names.lead}</Txt>
      {locale === "en" && <Txt tone="secondary" size="small">{t.names.arabicOnly}</Txt>}
      <Card>
        {loadNames().map((n, i) => (
          <ListRow
            key={n.id}
            first={i === 0}
            onPress={() => router.push({ pathname: "/names/[id]", params: { id: String(n.id) } })}
            title={
              <View style={styles.row}>
                <Txt tone="secondary" size="small" style={{ minWidth: 28 }}>{nf.format(n.id)}</Txt>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={StyleSheet.flatten([ar, { fontFamily: ARABIC_FONT, fontSize: 24, lineHeight: 40, color: colors.textPrimary }])}>{n.ar}</Text>
                  <Text numberOfLines={2} style={StyleSheet.flatten([ar, { fontSize: 15, lineHeight: 24, color: colors.textSecondary }])}>{n.meaning}</Text>
                </View>
              </View>
            }
          />
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", alignItems: "center", gap: 10 } });
