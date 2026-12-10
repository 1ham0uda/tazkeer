import { Fragment } from "react";
import type { Ayah } from "./content";

type Labels = { juz: string; ayahLabel: string };

// Ayah numbers and juz labels are display annotations, kept outside the text.
const arNum = new Intl.NumberFormat("ar-EG", { useGrouping: false });

/** Renders ayahs verbatim; each number is a button the reader tools attach to. */
export function AyahRun({ surah, ayahs, locale, t, skipJuzOn }: { surah: number; ayahs: Ayah[]; locale: string; t: Labels; skipJuzOn?: number }) {
  const num = new Intl.NumberFormat(locale);
  return (
    <p className="quran-text">
      {ayahs.map((a) => (
        <Fragment key={a.n}>
          {a.juzStart && a.n !== skipJuzOn && (
            <span className="juz-mark" lang={locale}>
              {t.juz.replace("{n}", num.format(a.juzStart))}
            </span>
          )}
          <span id={`a${surah}-${a.n}`} className="ayah" data-s={surah} data-a={a.n} data-p={a.p}>
            {a.text}
          </span>
          {/* A no-break space keeps the ayah number on the line where its ayah ends (display only; the text is unchanged). */}
          {"\u00A0"}
          <button type="button" className="ayah-num" data-s={surah} data-a={a.n} data-p={a.p} aria-label={t.ayahLabel.replace("{n}", String(a.n))}>
            {"﴿"}
            {arNum.format(a.n)}
            {"﴾"}
          </button>{" "}
        </Fragment>
      ))}
    </p>
  );
}
