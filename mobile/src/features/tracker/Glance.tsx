// Today at a glance, opening the tracker: a strip at the top of the prayer
// times, and a small ring beside the title of the other main pages. Counts
// only (packages/core dayGlance), in neutral words.
import { localDate } from "@tazkeer/core/tracker/definitions";
import { dayGlance } from "@tazkeer/core/tracker/stats";
import { router } from "expo-router";
import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { fill } from "@/lib/i18n";
import { Icon } from "@/lib/icons";
import { usePrefs } from "@/lib/prefs";
import { Txt } from "@/lib/ui";
import { useTrackerList } from "./store";
import { Ring } from "./TrackCheck";

function useGlance() {
  const { list } = useTrackerList();
  const today = localDate();
  return useMemo(() => dayGlance(list, today), [list, today]);
}

/** The strip on the prayer times screen. */
export function DayStrip() {
  const { t, locale, colors } = usePrefs();
  const g = useGlance();
  const tr = t.tracker.glance;
  const nf = new Intl.NumberFormat(locale);
  const parts = [
    fill(tr.prayers, { n: nf.format(g.prayers), total: nf.format(g.prayersTotal) }),
    fill(tr.adhkar, { n: nf.format(g.adhkar), total: nf.format(g.adhkarTotal) }),
    g.plan ? fill(tr.portion, { n: nf.format(g.plan.read), total: nf.format(g.plan.target) }) : fill(tr.pages, { n: nf.format(g.pages) }),
  ];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${tr.title}: ${parts.join("، ")}. ${tr.open}`}
      onPress={() => router.push("/tracker")}
      style={({ pressed }) => StyleSheet.flatten([styles.strip, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle, opacity: pressed ? 0.8 : 1 }])}
    >
      <Ring value={g.prayers} max={g.prayersTotal} size={52} label="">
        <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: "700" }}>{`${nf.format(g.prayers)}/${nf.format(g.prayersTotal)}`}</Text>
      </Ring>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt style={{ fontWeight: "700" }}>{tr.title}</Txt>
        <Txt tone="secondary" size="small">
          {parts.join(" · ")}
        </Txt>
      </View>
      <Icon name="chevron-end" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

/** The small ring beside a page title. */
export function GlanceRing() {
  const { t, locale, colors } = usePrefs();
  const g = useGlance();
  const nf = new Intl.NumberFormat(locale);
  const label = `${fill(t.tracker.glance.ring, { n: nf.format(g.prayers), total: nf.format(g.prayersTotal) })}. ${t.tracker.glance.open}`;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPress={() => router.push("/tracker")} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      <Ring value={g.prayers} max={g.prayersTotal} size={40} label="">
        <Text style={{ color: colors.textPrimary, fontSize: 12, fontWeight: "700" }}>{nf.format(g.prayers)}</Text>
      </Ring>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12 },
});
