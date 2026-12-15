"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { api } from "./client";
import { PasswordInput } from "./PasswordInput";

type T = Dictionary["account"];
const errorText = (t: T, code: string) => t.errors[code as keyof T["errors"]] ?? t.errors.server;

/**
 * Reads the token from "#token=…" and removes it from the address bar and history.
 * Remembered for the page's life, since an effect can run twice.
 */
let taken: string | null = null;
function takeToken(): string {
  if (taken === null) {
    taken = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
    if (window.location.hash) history.replaceState(null, "", window.location.pathname + window.location.search);
  }
  return taken;
}

export function ForgotForm({ locale, t }: { locale: string; t: T }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const r = await api("/api/auth/forgot", { method: "POST", body: { email: new FormData(e.currentTarget).get("email"), locale } });
    setBusy(false);
    if (r.ok) setSent(true);
    else setMessage(errorText(t, r.error));
  }

  if (sent)
    return (
      <div className="panel" role="status">
        <p>{t.forgotSent}</p>
        <Link href={`/${locale}/account/login`}>{t.logIn}</Link>
      </div>
    );
  return (
    <form className="panel auth-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={`${id}-email`}>{t.email}</label>
        <input id={`${id}-email`} name="email" type="email" autoComplete="email" required maxLength={254} dir="ltr" />
      </div>
      {message && (
        <p className="field-error" role="alert">
          {message}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="button button-primary" disabled={busy}>
          {t.sendLink}
        </button>
      </div>
    </form>
  );
}

export function ResetForm({ locale, t }: { locale: string; t: T }) {
  const id = useId();
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  // eslint-disable-next-line react-hooks/set-state-in-effect -- the token is only readable in the browser
  useEffect(() => setToken(takeToken()), []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (form.get("password") !== form.get("confirm")) return setMessage(t.errors.mismatch);
    setBusy(true);
    setMessage("");
    const r = await api("/api/auth/reset", { method: "POST", body: { token, password: form.get("password") } });
    if (r.ok) {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload so the header picks up the new session
      window.location.assign(`/${locale}/account`);
      return;
    }
    setBusy(false);
    setMessage(errorText(t, r.error));
  }

  if (token === null) return <p className="muted">{t.loading}</p>;
  if (!token) return <LinkProblem locale={locale} t={t} />;
  return (
    <form className="panel auth-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={`${id}-password`}>{t.newPassword}</label>
        <PasswordInput t={t}
          id={`${id}-password`}
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={200}
          aria-describedby={`${id}-hint`}
        />
        <p id={`${id}-hint`} className="fine-print">
          {t.passwordRule}
        </p>
      </div>
      <div className="field">
        <label htmlFor={`${id}-confirm`}>{t.confirmPassword}</label>
        <PasswordInput t={t} id={`${id}-confirm`} name="confirm" autoComplete="new-password" required maxLength={200} />
      </div>
      {message && (
        <p className="field-error" role="alert">
          {message}
          {message === t.errors.invalid_token && (
            <>
              {" "}
              <Link href={`/${locale}/account/forgot`}>{t.forgotAgain}</Link>
            </>
          )}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="button button-primary" disabled={busy}>
          {t.resetButton}
        </button>
      </div>
    </form>
  );
}

function LinkProblem({ locale, t }: { locale: string; t: T }) {
  return (
    <div className="panel">
      <p className="field-error">{t.errors.invalid_token}</p>
      <Link href={`/${locale}/account/forgot`}>{t.forgotAgain}</Link>
    </div>
  );
}

let verifying: ReturnType<typeof api> | null = null;

export function VerifyEmail({ locale, t }: { locale: string; t: T }) {
  const [state, setState] = useState<"working" | "done" | "failed">("working");

  useEffect(() => {
    const token = takeToken();
    if (!token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- result of reading the address bar
      setState("failed");
      return;
    }
    verifying ??= api("/api/auth/verify", { method: "POST", body: { token } });
    verifying.then((r) => setState(r.ok ? "done" : "failed"));
  }, []);

  return (
    <div className="panel" role="status">
      <p className={state === "failed" ? "field-error" : undefined}>
        {state === "working" ? t.verifying : state === "done" ? t.verifyDone : t.verifyFailed}
      </p>
      {state !== "working" && <Link href={`/${locale}/account`}>{t.title}</Link>}
    </div>
  );
}

/** Shown on the account page until the email is confirmed. */
export function VerifyNotice({ locale, t }: { locale: string; t: T }) {
  const id = useId();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function resend() {
    setBusy(true);
    const r = await api("/api/account/verify", { method: "POST", body: { locale } });
    setBusy(false);
    setNote(r.ok ? t.verifySent : errorText(t, r.error));
  }

  return (
    <section className="panel" aria-labelledby={`${id}-verify`}>
      <h2 id={`${id}-verify`}>{t.verifyTitle}</h2>
      <p className="muted">{t.verifyNotice}</p>
      <button type="button" className="button" onClick={resend} disabled={busy}>
        {t.verifyResend}
      </button>
      {note && <p role="status">{note}</p>}
    </section>
  );
}
