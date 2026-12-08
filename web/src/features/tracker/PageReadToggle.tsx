"use client";

import { localDate } from "./definitions";
import { khatma, toList } from "./stats";
import { TrackCheck } from "./TrackCheck";
import { useTracker } from "./store";

/** "I read this page" for the current khatma, shown under a Mushaf page. */
export function PageReadToggle({ page, label, progress }: { page: number; label: string; progress: string }) {
  const { entries } = useTracker();
  const k = khatma(toList(entries));
  return (
    <div className="page-read">
      <TrackCheck entry={{ kind: "quran_page", ref: String(page), period: `k${k.current}`, on: localDate() }} label={label} showLabel />
      <span className="fine-print">{progress.replace("{percent}", String(k.percent)).replace("{n}", String(k.pagesRead))}</span>
    </div>
  );
}
