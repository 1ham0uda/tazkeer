// "I read this page" for the current khatma, under each Mushaf page (as the website).
import { localDate } from "@tazkeer/core/tracker/definitions";
import { khatma } from "@tazkeer/core/tracker/stats";
import { View } from "react-native";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Txt } from "@/lib/ui";
import { useTrackerList } from "./store";
import { TrackCheck } from "./TrackCheck";

export function PageReadToggle({ page, compact }: { page: number; compact?: boolean }) {
  const { t, locale } = usePrefs();
  const { list } = useTrackerList();
  const k = khatma(list);
  const nf = new Intl.NumberFormat(locale);
  return (
    <View style={{ alignItems: "center", gap: compact ? 2 : 6, paddingTop: compact ? 8 : 20 }}>
      <TrackCheck entry={{ kind: "quran_page", ref: String(page), period: `k${k.current}`, on: localDate() }} label={t.tracker.pageRead} />
      <Txt tone="secondary" size="small">
        {fill(t.tracker.pageReadProgress, { percent: nf.format(k.percent), n: nf.format(k.pagesRead) })}
      </Txt>
    </View>
  );
}
