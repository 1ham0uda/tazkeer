"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { api } from "./client";
import { PasswordInput } from "./PasswordInput";

type Mode = "login" | "signup";

/** Only same-site paths inside this locale are allowed as a return address. */
function safeNext(locale: string): string {
  const next = new URLSearchParams(window.location.search).get("next") ?? "";
  return next.startsWith(`/${locale}/`) && !next.startsWith("//") && !next.includes("\\") ? next : `/${locale}/account`;
}

export function AuthForm({ mode, locale, t }: { mode: Mode; locale: string; t: Dictionary["account"] }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = Object.fromEntries(form.entries());
    if (mode === "signup" && body.password !== body.confirm) {
      setMessage(t.errors.mismatch);
      return;
    }
    setBusy(true);
    setMessage("");
    const r = await api(`/api/auth/${mode}`, { method: "POST", body: { email: body.email, password: body.password, name: body.name, locale } });
    if (r.ok) {
      // Full navigation so every part of the page picks up the new session.
      window.location.assign(safeNext(locale));
      return;
    }
    setBusy(false);
    setMessage(t.errors[r.error as keyof typeof t.errors] ?? t.errors.server);
  }

  return (
    <form className="panel auth-form" onSubmit={submit} noValidate={false}>
      {mode === "signup" && (
        <div className="field">
          <label htmlFor={`${id}-name`}>{t.name}</label>
          <input id={`${id}-name`} name="name" autoComplete="name" required maxLength={80} />
        </div>
      )}
      <div className="field">
        <label htmlFor={`${id}-email`}>{t.email}</label>
        <input id={`${id}-email`} name="email" type="email" autoComplete="email" required maxLength={254} dir="ltr" />
      </div>
      <div className="field">
        <label htmlFor={`${id}-password`}>{t.password}</label>
        <PasswordInput t={t}
          id={`${id}-password`}
          name="password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          required
          minLength={mode === "signup" ? 8 : undefined}
          maxLength={200}
          aria-describedby={mode === "signup" ? `${id}-hint` : undefined}
        />
        {mode === "signup" ? (
          <p id={`${id}-hint`} className="fine-print">
            {t.passwordHint}
          </p>
        ) : (
          <p className="fine-print">
            <Link href={`/${locale}/account/forgot`}>{t.forgotLink}</Link>
          </p>
        )}
      </div>
      {mode === "signup" && (
        <div className="field">
          <label htmlFor={`${id}-confirm`}>{t.confirmPassword}</label>
          <PasswordInput t={t} id={`${id}-confirm`} name="confirm" autoComplete="new-password" required maxLength={200} />
        </div>
      )}
      {message && (
        <p className="field-error" role="alert">
          {message}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="button button-primary" disabled={busy}>
          {mode === "signup" ? t.createAccount : t.logIn}
        </button>
      </div>
      <p className="fine-print">
        {mode === "signup" ? t.haveAccount : t.noAccount}{" "}
        <Link href={`/${locale}/account/${mode === "signup" ? "login" : "signup"}`}>{mode === "signup" ? t.logIn : t.createAccount}</Link>
      </p>
      {mode === "signup" && (
        <p className="fine-print">
          {t.privacyNote} <Link href={`/${locale}/privacy`}>{t.privacyLink}</Link>
        </p>
      )}
    </form>
  );
}
