// Source, rights and review notice for the recitations (ADR 0012), as on the website.
import { Linking, Text, View } from "react-native";
import { usePrefs } from "@/lib/prefs";
import { Txt } from "@/lib/ui";
import { useReciters } from "./reciters";

export function AudioSourceNote() {
  const { t, colors } = usePrefs();
  const { source } = useReciters();
  const a = t.audio;
  return (
    <View style={{ gap: 6, marginTop: 8 }}>
      <Txt size="small" style={{ fontWeight: "700" }}>{a.sourceTitle}</Txt>
      <Txt tone="secondary" size="small">{a.sourceText}</Txt>
      <Txt tone="secondary" size="small">{a.riwayaNote}</Txt>
      <Txt tone="secondary" size="small">{t.app.audio.privacy}</Txt>
      {source && (
        <Text accessibilityRole="link" onPress={() => void Linking.openURL(source.terms)} style={{ color: colors.link, textDecorationLine: "underline", fontSize: 14 }}>
          {a.terms}
        </Text>
      )}
    </View>
  );
}

/** "850 MB" / "١٫٢ غيغابايت". */
export function formatBytes(n: number, locale: string): string {
  const gb = n >= 1e9;
  const v = gb ? n / 1e9 : Math.max(1, Math.round(n / 1e6));
  const num = new Intl.NumberFormat(locale, { maximumFractionDigits: gb ? 1 : 0 }).format(v);
  if (locale === "ar") return `${num} ${gb ? "غيغابايت" : "ميغابايت"}`;
  return `${num} ${gb ? "GB" : "MB"}`;
}
