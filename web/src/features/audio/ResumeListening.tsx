"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { lastListened, loadReciters, play } from "./player";

type Last = { reciter: string; surah: number; ayah: number; name: string };

/** Offers to carry on from the last ayah heard in this browser. */
export function ResumeListening({ locale, label, template, surahNames }: { locale: string; label: string; template: string; surahNames: string[] }) {
  const [last, setLast] = useState<Last | null>(null);

  useEffect(() => {
    const l = lastListened();
    if (!l) return;
    void loadReciters().then((list) => {
      const r = list.find((x) => x.id === l.reciter);
      if (r) setLast({ ...l, name: locale === "ar" ? r.nameAr : r.nameEn });
    });
  }, [locale]);

  if (!last) return null;
  const num = new Intl.NumberFormat(locale, { useGrouping: false });
  return (
    <div className="resume-card">
      <p>
        <strong>{label}</strong>
        <br />
        <span className="muted">
          {template.replace("{surah}", surahNames[last.surah - 1] ?? "").replace("{n}", num.format(last.ayah)).replace("{reciter}", last.name)}
        </span>
      </p>
      <button type="button" className="button button-primary" onClick={() => void play({ surah: last.surah, ayah: last.ayah, reciter: last.reciter })}>
        <Icon name="play" /> {label}
      </button>
    </div>
  );
}
