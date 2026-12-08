"use client";

import { useEffect, useState } from "react";

const KEY = "tazkeer-quran-notes-v1";
type Show = { tafsir: boolean; translation: boolean };

/** Shows or hides the tafsir and translation (both are in the page HTML); the choice is remembered in this browser. */
export function NotesToggles({ locale, labels }: { locale: string; labels: { show: string; showTafsir: string; showTranslation: string } }) {
  const fallback: Show = locale === "ar" ? { tafsir: true, translation: false } : { tafsir: false, translation: true };
  const [show, setShow] = useState<Show>(fallback);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- saved preference after hydration
      if (saved && typeof saved.tafsir === "boolean" && typeof saved.translation === "boolean") setShow(saved);
    } catch {
      // keep the default
    }
  }, []);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".notes-page");
    if (!root) return;
    root.dataset.tafsir = String(show.tafsir);
    root.dataset.translation = String(show.translation);
  }, [show]);

  function toggle(k: keyof Show) {
    const next = { ...show, [k]: !show[k] };
    setShow(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // not saved
    }
  }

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
