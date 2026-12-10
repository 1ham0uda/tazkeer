// A surah's name as the website shows it: in Arabic, the Mushaf font (Amiri
// Quran, regular weight); in English, the app's text. Names come from the
// Tanzil metadata and are shown as they are.
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from "react-native";
import { usePrefs } from "@/lib/prefs";
import { Txt } from "@/lib/ui";
import { QURAN_FONT } from "./font";

export function SurahName({ name, number, size = 20, style, header }: { name: string; number?: string; size?: number; style?: StyleProp<TextStyle>; header?: boolean }) {
  const { locale, colors } = usePrefs();
  const label = locale === "ar" ? (
    <Text accessibilityRole={header ? "header" : undefined} style={StyleSheet.flatten([{ fontFamily: QURAN_FONT, fontWeight: "400", fontSize: size, lineHeight: Math.round(size * 1.7), color: colors.textPrimary, writingDirection: "rtl", textAlign: "left" }, style])}>{name}</Text>
  ) : (
    <Txt accessibilityRole={header ? "header" : undefined} style={StyleSheet.flatten([{ fontWeight: "600" }, style])}>{name}</Txt>
  );
  if (!number) return label;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Txt tone="secondary" style={{ fontVariant: ["tabular-nums"] }}>
        {number}
      </Txt>
      {label}
    </View>
  );
}
