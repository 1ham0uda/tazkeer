"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { api, hasAuthHint, type Me } from "./client";

type T = Dictionary["account"];
const errorText = (t: T, code: string) => t.errors[code as keyof T["errors"]] ?? t.errors.server;

function CodeField({ id, t }: { id: string; t: T }) {
  return (
    <div className="field">
      <label htmlFor={`${id}-code`}>{t.code}</label>
      <input
        id={`${id}-code`}
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        required
        maxLength={12}
        dir="ltr"
        className="code-input"
        aria-describedby={`${id}-code-hint`}
      />
      <p id={`${id}-code-hint`} className="fine-print">
        {t.codeHint}
      </p>
    </div>
  );
}

function EmailField({ id, t, value }: { id: string; t: T; value?: string }) {
  return (
    <div className="field">
      <label htmlFor={`${id}-email`}>{t.email}</label>
      <input id={`${id}-email`} name="email" type="email" autoComplete="email" required maxLength={254} dir="ltr" defaultValue={value} />
    </div>
  );
}

/** Fills the email field for a signed-in visitor (the verify page can be opened from the email on any device). */
function useMyEmail(): string | undefined {
  const [email, setEmail] = useState<string>();
  useEffect(() => {
    if (hasAuthHint()) api<Me>("/api/auth/me").then((r) => r.ok && setEmail(r.data.email));
  }, []);
  return email;
}

export function ForgotForm({ locale, t }: { locale: string; t: T }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "");
    setBusy(true);
    setMessage("");
    const r = await api("/api/auth/forgot", { method: "POST", body: { email, locale } });
    setBusy(false);
    if (r.ok) setSentTo(email);
    else setMessage(errorText(t, r.error));
  }

  if (sentTo)
    return (
      <>
        <p className="panel" role="status">
          {t.forgotSent}
        </p>
        <ResetForm locale={locale} t={t} email={sentTo} />
      </>
    );
  return (
    <form className="panel auth-form" onSubmit={submit}>
      <EmailField id={id} t={t} />
      {message && (
        <p className="field-error" role="alert">
          {message}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="button button-primary" disabled={busy}>
          {t.sendCode}
        </button>
      </div>
    </form>
  );
}

export function ResetForm({ locale, t, email }: { locale: string; t: T; email?: string }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (form.get("password") !== form.get("confirm")) return setMessage(t.errors.mismatch);
    setBusy(true);
    setMessage("");
    const r = await api("/api/auth/reset", { method: "POST", body: { email: form.get("email"), code: form.get("code"), password: form.get("password") } });
    if (r.ok) {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload so the header picks up the new session
      window.location.assign(`/${locale}/account`);
      return;
    }
    setBusy(false);
    setMessage(errorText(t, r.error));
  }

  return (
    <form className="panel auth-form" onSubmit={submit}>
      <EmailField id={id} t={t} value={email} />
      <CodeField id={id} t={t} />
      <div className="field">
        <label htmlFor={`${id}-password`}>{t.newPassword}</label>
        <input
          id={`${id}-password`}
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={200}
          dir="ltr"
          aria-describedby={`${id}-hint`}
        />
        <p id={`${id}-hint`} className="fine-print">
          {t.passwordRule}
        </p>
      </div>
      <div className="field">
        <label htmlFor={`${id}-confirm`}>{t.confirmPassword}</label>
        <input id={`${id}-confirm`} name="confirm" type="password" autoComplete="new-password" required maxLength={200} dir="ltr" />
      </div>
      {message && (
        <p className="field-error" role="alert">
          {message}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="button button-primary" disabled={busy}>
          {t.resetButton}
        </button>
      </div>
      <p className="fine-print">
        <Link href={`/${locale}/account/forgot`}>{t.forgotAgain}</Link>
      </p>
    </form>
  );
}

/** Email + code form; used on the verify page and inside the account-page notice. */
function VerifyForm({ t, email, onDone }: { t: T; email?: string; onDone: () => void }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setMessage("");
    const r = await api("/api/auth/verify", { method: "POST", body: { email: form.get("email") ?? email, code: form.get("code") } });
    setBusy(false);
    if (r.ok) onDone();
    else setMessage(errorText(t, r.error));
  }

  return (
    <form className="auth-form" onSubmit={submit}>
      {email === undefined ? <EmailField id={id} t={t} /> : null}
      <CodeField id={id} t={t} />
      {message && (
        <p className="field-error" role="alert">
          {message}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="button button-primary" disabled={busy}>
          {t.verifyButton}
        </button>
      </div>
    </form>
  );
}

export function VerifyEmail({ locale, t }: { locale: string; t: T }) {
  const mine = useMyEmail();
  const [done, setDone] = useState(false);
  if (done)
    return (
      <div className="panel" role="status">
        <p>{t.verifyDone}</p>
        <Link href={`/${locale}/account`}>{t.title}</Link>
      </div>
    );
  return (
    <div className="panel">
      {/* key: re-mount with the address once it is known */}
      <VerifyForm key={mine ?? "anon"} t={t} email={mine} onDone={() => setDone(true)} />
    </div>
  );
}

/** Shown on the account page until the email is confirmed. */
export function VerifyNotice({ locale, t, email }: { locale: string; t: T; email: string }) {
  const id = useId();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function resend() {
    setBusy(true);
    const r = await api("/api/account/verify", { method: "POST", body: { locale } });
    setBusy(false);
    setNote(r.ok ? t.verifySent : errorText(t, r.error));
  }

  return (
    <section className="panel" aria-labelledby={`${id}-verify`}>
      <h2 id={`${id}-verify`}>{t.verifyTitle}</h2>
      {done ? (
        <p role="status">{t.verifyDone}</p>
      ) : (
        <>
          <p className="muted">{t.verifyNotice}</p>
          <VerifyForm t={t} email={email} onDone={() => setDone(true)} />
          <p>
            <button type="button" className="button" onClick={resend} disabled={busy}>
              {t.verifyResend}
            </button>
          </p>
          {note && <p role="status">{note}</p>}
        </>
      )}
    </section>
  );
}
