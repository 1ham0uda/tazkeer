"use client";

import { useEffect } from "react";
import { setSetting, useSetting } from "@/features/sync/settingsStore";

type Show = { tafsir: boolean; translation: boolean };

/** Shows or hides the tafsir and translation (both are in the page HTML); the choice follows the account (ADR 0015). */
export function NotesToggles({ locale, labels }: { locale: string; labels: { show: string; showTafsir: string; showTranslation: string } }) {
  const fallback: Show = locale === "ar" ? { tafsir: true, translation: false } : { tafsir: false, translation: true };
  const show: Show = useSetting("notes", fallback);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".notes-page");
    if (!root) return;
    root.dataset.tafsir = String(show.tafsir);
    root.dataset.translation = String(show.translation);
  }, [show]);

  const toggle = (k: keyof Show) => setSetting("notes", { ...show, [k]: !show[k] });

  return (
    <div className="notes-toggles" role="group" aria-label={labels.show}>
      <button type="button" aria-pressed={show.tafsir} onClick={() => toggle("tafsir")}>
        {labels.showTafsir}
      </button>
      <button type="button" aria-pressed={show.translation} onClick={() => toggle("translation")}>
        {labels.showTranslation}
      </button>
    </div>
  );
}
