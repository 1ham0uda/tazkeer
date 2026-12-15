"use client";

import { useId, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { api } from "./client";
import { PasswordInput } from "./PasswordInput";

type T = Dictionary["account"];
type Msg = { ok: boolean; text: string } | null;

/** Change the display name and the password (other devices are signed out on a password change). */
export function AccountSettings({ t, name, onName, reminders }: { t: T; name: string; onName: (n: string) => void; reminders: boolean }) {
  const id = useId();
  const [remind, setRemind] = useState(reminders);
  const [remindMsg, setRemindMsg] = useState<Msg>(null);
  const [nameMsg, setNameMsg] = useState<Msg>(null);
  const [pwMsg, setPwMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const err = (code: string) => (code === "invalid_credentials" ? t.wrongCurrent : (t.errors[code as keyof typeof t.errors] ?? t.errors.server));

  async function saveName(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const r = await api<{ displayName: string }>("/api/account", { method: "PATCH", body: { name: new FormData(e.currentTarget).get("name") } });
    setBusy(false);
    if (r.ok) {
      onName(r.data.displayName);
      setNameMsg({ ok: true, text: t.nameSaved });
    } else setNameMsg({ ok: false, text: err(r.error) });
  }

  async function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get("next") !== f.get("confirm")) return setPwMsg({ ok: false, text: t.errors.mismatch });
    setBusy(true);
    const r = await api("/api/account/password", { method: "POST", body: { current: f.get("current"), next: f.get("next") } });
    setBusy(false);
    if (r.ok) {
      form.reset();
      setPwMsg({ ok: true, text: t.passwordChanged });
    } else setPwMsg({ ok: false, text: err(r.error) });
  }

  async function toggleReminders(on: boolean) {
    setRemind(on);
    const r = await api<{ reminders: boolean }>("/api/account/reminders", { method: "PUT", body: { on } });
    if (r.ok) setRemindMsg({ ok: true, text: r.data.reminders ? t.remindersOn : t.remindersOff });
    else {
      setRemind(!on);
      setRemindMsg({ ok: false, text: err(r.error) });
    }
  }

  const message = (m: Msg) =>
    m && (
      <p className={m.ok ? "form-ok" : "field-error"} role={m.ok ? "status" : "alert"}>
        {m.text}
      </p>
    );

  return (
    <div className="settings-forms">
      <form onSubmit={saveName}>
        <h3>{t.nameTitle}</h3>
        <div className="field">
          <label htmlFor={`${id}-name`}>{t.name}</label>
          <input id={`${id}-name`} name="name" defaultValue={name} maxLength={80} required autoComplete="name" />
        </div>
        {message(nameMsg)}
        <div className="form-actions">
          <button type="submit" className="button" disabled={busy}>
            {t.saveName}
          </button>
        </div>
      </form>
      <form onSubmit={changePassword}>
        <h3>{t.passwordTitle}</h3>
        <div className="field">
          <label htmlFor={`${id}-cur`}>{t.currentPassword}</label>
          <PasswordInput t={t} id={`${id}-cur`} name="current" autoComplete="current-password" required />
        </div>
        <div className="field">
          <label htmlFor={`${id}-new`}>{t.newPassword}</label>
          <PasswordInput t={t} id={`${id}-new`} name="next" autoComplete="new-password" minLength={8} required />
        </div>
        <div className="field">
          <label htmlFor={`${id}-conf`}>{t.confirmPassword}</label>
          <PasswordInput t={t} id={`${id}-conf`} name="confirm" autoComplete="new-password" minLength={8} required />
        </div>
        <p className="fine-print">{t.passwordHint}</p>
        {message(pwMsg)}
        <div className="form-actions">
          <button type="submit" className="button" disabled={busy}>
            {t.changePassword}
          </button>
        </div>
      </form>
      <div>
        <h3>{t.remindersTitle}</h3>
        <label className="check-row">
          <input type="checkbox" checked={remind} onChange={(e) => toggleReminders(e.target.checked)} />
          <span>{t.remindersLabel}</span>
        </label>
        <p className="fine-print">{t.remindersHint}</p>
        {message(remindMsg)}
      </div>
    </div>
  );
}
