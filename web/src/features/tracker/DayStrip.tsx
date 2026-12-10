"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Icon } from "@/components/Icon";
import { localDate } from "./definitions";
import { dayGlance, toList } from "./stats";
import { useTracker } from "./store";
import { Ring } from "./TrackerDashboard";

type Labels = { title: string; prayers: string; adhkar: string; portion: string; pages: string; open: string };

/** Today at a glance above the prayer times (as in the app), opening the tracker. Counts only. */
export function DayStrip({ locale, labels }: { locale: string; labels: Labels }) {
  const { entries, ready } = useTracker();
  const g = useMemo(() => dayGlance(toList(entries), localDate()), [entries]);
  if (!ready) return null;
  const nf = new Intl.NumberFormat(locale);
  const fill = (s: string, v: Record<string, number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => nf.format(v[k] ?? 0));
  const parts = [
    fill(labels.prayers, { n: g.prayers, total: g.prayersTotal }),
    fill(labels.adhkar, { n: g.adhkar, total: g.adhkarTotal }),
    g.plan ? fill(labels.portion, { n: g.plan.read, total: g.plan.target }) : fill(labels.pages, { n: g.pages }),
  ];
  return (
    <Link className="day-strip" href={`/${locale}/tracker`} aria-label={`${labels.title}: ${parts.join("، ")}. ${labels.open}`}>
      <Ring value={g.prayers} max={g.prayersTotal} size={52} label="">
        <strong>{`${nf.format(g.prayers)}/${nf.format(g.prayersTotal)}`}</strong>
      </Ring>
      <span className="day-strip-text">
        <strong>{labels.title}</strong>
        <span className="muted">{parts.join(" · ")}</span>
      </span>
      <Icon name="chevron-end" size={18} />
    </Link>
  );
}
