"use client";

import { useState } from "react";
import { setQada, useFasting } from "@/features/fasting/store";
import { hijriMonth, toHijri } from "@/features/hijri/hijri";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Entry } from "./definitions";
import { qadaDone, ramadanSummary } from "./stats";

type T = Dictionary["tracker"];

/** Ramadan fasts and the qada count the user enters. */
export function FastingCard({ t, locale, list, today }: { t: T; locale: string; list: Entry[]; today: string }) {
  const nf = new Intl.NumberFormat(locale);
  const year = new Intl.NumberFormat(locale, { useGrouping: false });
  const { fasting } = useFasting();
  const [editing, setEditing] = useState(false);
  const [owed, setOwed] = useState("");
  const r = ramadanSummary(list, today, { toHijri, month: hijriMonth });
  const done = fasting ? qadaDone(list, fasting.since) : 0;

  return (
    <section className="panel" aria-labelledby="tr-fast">
      <h3 id="tr-fast" className="panel-title">
        {t.fastTitle}
      </h3>
      {r && (
        <div className="fast-ramadan">
          <p className="khatma-line">{t.ramadanTitle.replace("{year}", year.format(r.hijriYear))}</p>
          <span className="meter" aria-hidden="true">
            <span style={{ inlineSize: `${(r.fasted / r.days) * 100}%` }} />
          </span>
          <p className="fine-print">
            {r.ongoing ? t.ramadanSoFar.replace("{n}", nf.format(r.fasted)).replace("{elapsed}", nf.format(r.elapsed)) : t.ramadanFasted.replace("{n}", nf.format(r.fasted)).replace("{total}", nf.format(r.days))}
          </p>
        </div>
      )}
      <div className="plan-box">
        <h4>{t.qadaTitle}</h4>
        {fasting && fasting.qadaOwed > 0 && !editing ? (
          <>
            {done >= fasting.qadaOwed ? (
              <p className="plan-done">{t.qadaDoneAll}</p>
            ) : (
              <p>
                <strong>{t.qadaLeft.replace("{n}", nf.format(fasting.qadaOwed - done)).replace("{total}", nf.format(fasting.qadaOwed))}</strong>
              </p>
            )}
            <span className="meter" aria-hidden="true">
              <span style={{ inlineSize: `${Math.min(100, (done / fasting.qadaOwed) * 100)}%` }} />
            </span>
            <button type="button" className="link-button" onClick={() => (setOwed(String(fasting.qadaOwed)), setEditing(true))}>
              {t.qadaChange}
            </button>
          </>
        ) : (
          <form
            className="plan-custom"
            onSubmit={(e) => {
              e.preventDefault();
              const n = Number(owed.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)));
              if (!Number.isInteger(n) || n < 0 || n > 10_000) return;
              // Keep the original start date when only the number changes, so fasts already marked still count.
              void setQada(n, fasting?.since ?? today);
              setEditing(false);
            }}
          >
            <span className="muted">{t.qadaNone}</span>
            <label>
              <span className="visually-hidden">{t.qadaOwed}</span>
              <input inputMode="numeric" value={owed} onChange={(e) => setOwed(e.target.value)} size={4} placeholder={t.qadaOwed} />
            </label>
            <button type="submit" className="button">
              {t.qadaSave}
            </button>
          </form>
        )}
      </div>
      <p className="fine-print">{t.fastHint}</p>
    </section>
  );
}
