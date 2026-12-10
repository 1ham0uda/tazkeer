// A month calendar to pick a day for the prayer times: Gregorian dates with
// the Hijri day under each (Umm al-Qura, with the user's adjustment).
import { addDays, type YMD } from "@tazkeer/core/prayer/calc";
import { formatHijri, toHijri } from "@tazkeer/core/hijri/hijri";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePrefs } from "@/lib/prefs";
import { Button, IconButton, Txt } from "@/lib/ui";

const epoch = (d: YMD) => Math.floor(Date.UTC(d.year, d.month - 1, d.day) / 86_400_000);

export function DayPicker({ visible, today, selected, onPick, onClose }: { visible: boolean; today: YMD; selected: YMD; onPick: (d: YMD) => void; onClose: () => void }) {
  const { t, locale, colors, hijriOffset } = usePrefs();
  const insets = useSafeAreaInsets();
  const [month, setMonth] = useState({ year: selected.year, month: selected.month });
  const nf = new Intl.NumberFormat(locale, { useGrouping: false });
  // Week starts on Saturday in Arabic, Sunday in English.
  const weekStart = locale === "ar" ? 6 : 0;
  const first: YMD = { year: month.year, month: month.month, day: 1 };
  const lead = (new Date(Date.UTC(first.year, first.month - 1, 1)).getUTCDay() - weekStart + 7) % 7;
  const length = new Date(Date.UTC(month.year, month.month, 0)).getUTCDate();
  const cells: (YMD | null)[] = [...Array(lead).fill(null), ...Array.from({ length }, (_, i) => ({ year: month.year, month: month.month, day: i + 1 }))];
  while (cells.length % 7) cells.push(null);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const days = Array.from({ length: 7 }, (_, i) => weekday.format(new Date(Date.UTC(2024, 0, 7 + ((weekStart + i) % 7)))));
  const title = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(month.year, month.month - 1, 15)));
  const h1 = toHijri(first, hijriOffset);
  const hEnd = toHijri({ ...first, day: length }, hijriOffset);
  const hijriTitle = h1 && hEnd ? (h1.month === hEnd.month ? formatHijri(h1, t.hijri.months, "{month} {year}", locale) : `${t.hijri.months[h1.month - 1]} – ${formatHijri(hEnd, t.hijri.months, "{month} {year}", locale)}`) : "";
  const shift = (by: number) => {
    const d = new Date(Date.UTC(month.year, month.month - 1 + by, 1));
    setMonth({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 });
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bgPage, padding: 20, paddingBottom: insets.bottom + 20, gap: 16 }}>
        <View style={styles.head}>
          <IconButton icon="chevron-start" label={t.hijri.page.prev} onPress={() => shift(-1)} />
          <View style={{ flex: 1, alignItems: "center" }}>
            <Txt size="large">{title}</Txt>
            {hijriTitle ? (
              <Txt tone="secondary" size="small">
                {hijriTitle}
              </Txt>
            ) : null}
          </View>
          <IconButton icon="chevron-end" label={t.hijri.page.next} onPress={() => shift(1)} />
        </View>
        <View style={styles.grid}>
          {days.map((d) => (
            <Text key={d} style={[styles.cell, styles.weekday, { color: colors.textSecondary }]}>
              {d}
            </Text>
          ))}
          {cells.map((c, i) => {
            if (!c) return <View key={`e${i}`} style={styles.cell} />;
            const isSel = epoch(c) === epoch(selected);
            const isToday = epoch(c) === epoch(today);
            const h = toHijri(c, hijriOffset);
            return (
              <Pressable
                key={c.day}
                accessibilityRole="button"
                accessibilityState={{ selected: isSel }}
                accessibilityLabel={new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(c.year, c.month - 1, c.day)))}
                onPress={() => onPick(c)}
                style={({ pressed }) => [
                  styles.cell,
                  styles.day,
                  { backgroundColor: isSel ? colors.brandPrimary : "transparent", borderColor: isToday ? colors.brandAccent : "transparent", opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Text style={{ fontSize: 17, fontWeight: "600", color: isSel ? colors.onPrimary : colors.textPrimary }}>{nf.format(c.day)}</Text>
                {h && <Text style={{ fontSize: 11, color: isSel ? colors.onPrimary : colors.textSecondary }}>{nf.format(h.day)}</Text>}
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
          <Button kind="primary" label={t.prayer.today} onPress={() => onPick(today)} />
          <Button label={t.tracker.cancel} onPress={onClose} />
        </View>
        <Txt tone="secondary" size="small">
          {t.hijri.note}
        </Txt>
      </View>
    </Modal>
  );
}

export const dayDiff = (a: YMD, b: YMD) => epoch(b) - epoch(a);
export { addDays };

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, alignItems: "center", justifyContent: "center", minHeight: 52 },
  weekday: { fontSize: 13, fontWeight: "600", textAlign: "center", minHeight: 28 },
  day: { borderRadius: 14, borderWidth: 1.5 },
});
