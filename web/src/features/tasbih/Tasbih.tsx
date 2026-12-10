"use client";

import { counterLabel } from "@tazkeer/core/tasbih/label";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { hasAuthHint } from "@/features/account/client";
import { resetKeys, tap, useAdhkarProgress } from "@/features/adhkar/progress";
import type { Dictionary } from "@/i18n/dictionaries";
import { addCounter, addToTotal, editCounter, ensureDefault, removeCounter, syncTasbih, useTasbihList } from "./store";

type T = Dictionary["tasbih"];
const TARGETS = [33, 100, 1000] as const;

export function Tasbih({ t, locale }: { t: T; locale: string }) {
  const { items, ready } = useTasbihList();
  const { counts } = useAdhkarProgress();
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<"new" | string | null>(null);
  const [pulse, setPulse] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const nf = new Intl.NumberFormat(locale);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only cookie after hydration
    setSignedIn(hasAuthHint());
  }, []);
  useEffect(() => {
    // Only after the account's list has arrived, so a new device never overwrites it with an empty default.
    if (ready) void syncTasbih().then(() => ensureDefault(t.defaultLabel));
  }, [ready, t.defaultLabel]);

  const current = items.find((x) => x.id === selected) ?? items[0];
  const today = current ? (counts[`t:${current.id}`] ?? 0) : 0;
  const target = current?.target ?? null;
  const inRound = target ? today % target : today;
  const rounds = target ? Math.floor(today / target) : 0;
  const roundJustDone = target !== null && today > 0 && inRound === 0;

  function count() {
    if (!current) return;
    const next = tap(`t:${current.id}`)[`t:${current.id}`];
    addToTotal(current.id, 1);
    if (target && next % target === 0) {
      navigator.vibrate?.([60, 40, 60]);
      setPulse(true);
      setTimeout(() => setPulse(false), 700);
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || editing) return;
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, button, a")) return;
      e.preventDefault();
      count();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!ready || !current) return <p className="muted">…</p>;

  const size = 260;
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const frac = target ? (roundJustDone ? 1 : inRound / target) : 0;

  return (
    <div className="tasbih">
      <ul className="tasbih-tabs" aria-label={t.counters}>
        {items.map((x) => (
          <li key={x.id}>
            <button type="button" aria-pressed={x.id === current.id} onClick={() => setSelected(x.id)}>
              {counterLabel(x, t.defaultLabel)}
            </button>
          </li>
        ))}
        <li>
          <button type="button" className="tasbih-add" onClick={() => setEditing("new")}>
            + {t.add}
          </button>
        </li>
      </ul>

      {editing && (
        <CounterForm
          t={t}
          initial={(() => {
            const it = editing === "new" ? null : items.find((x) => x.id === editing);
            return it ? { ...it, label: counterLabel(it, t.defaultLabel) } : null;
          })()}
          canDelete={editing !== "new" && items.length > 1}
          onCancel={() => setEditing(null)}
          onSave={(label, tgt) => {
            if (editing === "new") setSelected(addCounter(label, tgt));
            else editCounter(editing, label, tgt);
            setEditing(null);
          }}
          onDelete={() => {
            removeCounter(editing);
            resetKeys([`t:${editing}`]);
            setSelected(null);
            setEditing(null);
          }}
        />
      )}

      <div className="tasbih-stage">
        <button type="button" className={`tasbih-button${pulse ? " is-pulse" : ""}`} onClick={count} aria-label={t.tapLabel.replace("{n}", nf.format(today))}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
            <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" strokeWidth={stroke} fill="none" />
            {frac > 0 && (
              <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                className="ring-value"
                strokeWidth={stroke}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${frac * c} ${c}`}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            )}
          </svg>
          <span className="tasbih-count">
            <strong>{nf.format(target ? (roundJustDone ? target : inRound) : today)}</strong>
            {target && <small>/ {nf.format(target)}</small>}
            <span className="tasbih-label">{counterLabel(current, t.defaultLabel)}</span>
          </span>
        </button>
        <p className="tasbih-status" aria-live="polite">
          {roundJustDone ? t.roundDone : t.tap}
        </p>
      </div>

      <dl className="tasbih-stats">
        <div>
          <dt>{t.today}</dt>
          <dd>{nf.format(today)}</dd>
        </div>
        {target && (
          <div>
            <dt>{t.roundsLabel}</dt>
            <dd>{nf.format(rounds)}</dd>
          </div>
        )}
        <div>
          <dt>{t.total}</dt>
          <dd>{nf.format(current.total)}</dd>
        </div>
      </dl>

      <div className="form-actions tasbih-actions">
        <button type="button" className="button button-quiet" disabled={today === 0} onClick={() => resetKeys([`t:${current.id}`])}>
          <Icon name="reset" size={16} />
          {t.resetToday}
        </button>
        <button type="button" className="button button-quiet" onClick={() => setEditing(current.id)}>
          {t.edit}
        </button>
      </div>
      <p className="fine-print">{signedIn ? t.savedAccount : t.savedLocal}</p>
      <p className="fine-print">{t.keyboard}</p>
    </div>
  );
}

function CounterForm({
  t,
  initial,
  canDelete,
  onSave,
  onCancel,
  onDelete,
}: {
  t: T;
  initial: { label: string; target: number | null } | null;
  canDelete: boolean;
  onSave: (label: string, target: number | null) => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const [label, setLabel] = useState(initial?.label ?? "");
  const [target, setTarget] = useState<number | null>(initial ? initial.target : 33);
  const [confirmDelete, setConfirmDelete] = useState(false);
  return (
    <form
      className="panel tasbih-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (label.trim()) onSave(label, target);
      }}
    >
      <label className="field">
        <span>{t.label}</span>
        <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60} required autoFocus placeholder={t.labelHint} />
      </label>
      <fieldset className="tasbih-targets">
        <legend>{t.target}</legend>
        {[...TARGETS, null].map((v) => (
          <button key={String(v)} type="button" aria-pressed={target === v} onClick={() => setTarget(v)}>
            {v ?? t.noTarget}
          </button>
        ))}
      </fieldset>
      <div className="form-actions">
        <button type="submit" className="button button-primary">
          {t.save}
        </button>
        <button type="button" className="button" onClick={onCancel}>
          {t.cancel}
        </button>
        {canDelete &&
          (confirmDelete ? (
            <button type="button" className="button button-danger" onClick={onDelete}>
              {t.deleteConfirm} {t.delete}
            </button>
          ) : (
            <button type="button" className="link-button" onClick={() => setConfirmDelete(true)}>
              {t.delete}
            </button>
          ))}
      </div>
    </form>
  );
}
