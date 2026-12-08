"use client";

import Link from "next/link";
import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Entry } from "./definitions";
import type { Khatma } from "./stats";
import { khatmaPlan } from "./stats";
import { mark } from "./store";

type T = Dictionary["tracker"];
const CHOICES = [7, 10, 15, 20, 30, 60] as const;

/** Set, follow and change a reading plan for the current khatma. */
export function KhatmaPlanBox({ t, locale, list, k, today }: { t: T; locale: string; list: Entry[]; k: Khatma; today: string }) {
  const [editing, setEditing] = useState(false);
  const [days, setDays] = useState<number>(30);
  const [custom, setCustom] = useState("");
  const plan = khatmaPlan(list, k, today);
  const nf = new Intl.NumberFormat(locale);
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" });
  const period = `k${k.current}`;
  const planEntries = list.filter((e) => e.kind === "khatma" && e.ref.startsWith("plan-") && e.period === period);

  function setPlan(n: number) {
    for (const e of planEntries) mark(e, false);
    mark({ kind: "khatma", ref: `plan-${n}`, period, on: today }, true);
    setEditing(false);
  }

  if (plan && !editing) {
    const ended = plan.daysLeft === 0 && !plan.done;
    return (
      <div className="plan-box">
        <h4>{t.planTitle}</h4>
        <p className="muted">{t.planSummary.replace("{n}", nf.format(plan.days)).replace("{date}", date.format(new Date(plan.endOn + "T00:00:00Z")))}</p>
        {plan.done ? (
          <p className="plan-done">{t.planDone}</p>
        ) : ended ? (
          <p>{t.planEnded}</p>
        ) : (
          <>
            <p className="plan-today">
              <strong>{t.planToday.replace("{n}", nf.format(plan.todayTarget))}</strong>
              {plan.nextPage && (
                <Link className="button button-primary" href={`/${locale}/quran/page/${plan.nextPage}`}>
                  {t.planFrom.replace("{p}", nf.format(plan.nextPage))}
                </Link>
              )}
            </p>
            <span className="meter" aria-hidden="true">
              <span style={{ inlineSize: `${Math.min(100, (plan.readToday / Math.max(1, plan.todayTarget)) * 100)}%` }} />
            </span>
            <p className="fine-print">
              {t.planReadToday.replace("{n}", nf.format(plan.readToday)).replace("{total}", nf.format(plan.todayTarget))} · {t.planDaysLeft.replace("{n}", nf.format(plan.daysLeft))}
            </p>
            <p className="fine-print">{t.planNote}</p>
          </>
        )}
        <div className="form-actions">
          <button type="button" className="link-button" onClick={() => setEditing(true)}>
            {t.planChange}
          </button>
          <button type="button" className="link-button" onClick={() => planEntries.forEach((e) => mark(e, false))}>
            {t.planRemove}
          </button>
        </div>
      </div>
    );
  }

  const customN = Number(custom.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)));
  const chosen = custom ? (Number.isInteger(customN) && customN >= 1 && customN <= 365 ? customN : null) : days;
  return (
    <div className="plan-box">
      <h4>{t.planTitle}</h4>
      <p className="muted">{t.planNone}</p>
      <div className="plan-choices" role="group" aria-label={t.planChoose}>
        {CHOICES.map((n) => (
          <button key={n} type="button" aria-pressed={!custom && days === n} onClick={() => (setDays(n), setCustom(""))}>
            {t.planDays.replace("{n}", nf.format(n))}
          </button>
        ))}
      </div>
      <label className="plan-custom">
        <span>{t.planCustom}</span>
        <input inputMode="numeric" value={custom} onChange={(e) => setCustom(e.target.value)} size={4} placeholder="1–365" />
      </label>
      <div className="form-actions">
        <button type="button" className="button button-primary" disabled={!chosen} onClick={() => chosen && setPlan(chosen)}>
          {t.planSet}
        </button>
        {editing && (
          <button type="button" className="button" onClick={() => setEditing(false)}>
            {t.cancel}
          </button>
        )}
      </div>
    </div>
  );
}
