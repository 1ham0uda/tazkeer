// Ayahs of one surah, verbatim, with display additions kept outside the text:
// the ayah number marker and a "Juz n" label where a juz begins (as on the website).
import { Text } from "react-native";
import type { Ayah } from "@/content/quran";
import { QURAN_FONT, ayahMarker } from "@/features/quran/font";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";

export function AyahRun({ surah, ayahs, size, highlight, onAyah, skipJuzOn }: { surah: number; ayahs: Ayah[]; size: number; highlight: { s: number; a: number } | null; onAyah: (a: Ayah) => void; skipJuzOn?: number }) {
  const { colors, t, locale } = usePrefs();
  const nf = new Intl.NumberFormat(locale);
  return (
    <Text style={{ fontFamily: QURAN_FONT, fontSize: size, lineHeight: size * 2, color: colors.textPrimary, textAlign: "justify", writingDirection: "rtl" }}>
      {ayahs.map((a) => {
        const on = highlight?.s === surah && highlight.a === a.n;
        return (
          <Text key={a.n}>
            {a.juzStart && a.n !== skipJuzOn ? (
              <Text style={{ fontFamily: undefined, fontSize: Math.round(size * 0.5), color: colors.brandAccent, fontWeight: "600" }}>{` ${fill(t.quran.juz, { n: nf.format(a.juzStart) })} `}</Text>
            ) : null}
            <Text onPress={() => onAyah(a)} accessibilityRole="button" accessibilityHint={fill(t.quran.ayahLabel, { n: String(a.n) })} style={on ? { backgroundColor: colors.bgSubtle } : undefined}>
              {a.text}
              <Text style={{ color: colors.brandAccent }}>{` ${ayahMarker(a.n)} `}</Text>
            </Text>
          </Text>
        );
      })}
    </Text>
  );
}
