"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { api, hasAuthHint } from "@/features/account/client";
import { CONTACT_KINDS, MAX_BODY, isKind, safePagePath, type ContactKind } from "./definitions";

type Sent = { account: boolean };

export function ContactForm({ locale, t }: { locale: string; t: Dictionary["contact"] }) {
  const id = useId();
  const [kind, setKind] = useState<ContactKind | "">("");
  const [page, setPage] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState<Sent | null>(null);

  useEffect(() => {
    // Read once after mount: the page itself is the same for every visitor.
    const q = new URLSearchParams(window.location.search);
    const about = q.get("about");
    /* eslint-disable react-hooks/set-state-in-effect */
    if (isKind(about)) setKind(about);
    setPage(safePagePath(q.get("from")));
    setSignedIn(hasAuthHint());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setBusy(true);
    setMessage("");
    const r = await api<{ ok: true; account: boolean }>("/api/contact", {
      method: "POST",
      body: { ...data, page, locale },
    });
    setBusy(false);
    if (r.ok) {
      form.reset();
      setSent({ account: r.data.account });
      return;
    }
    setMessage(t.errors[r.error as keyof typeof t.errors] ?? t.errors.server);
  }

  if (sent) {
    return (
      <div className="panel contact-sent" role="status">
        <p className="lead">{t.sent}</p>
        <p>
          {sent.account ? (
            <Link href={`/${locale}/account/messages`}>{t.sentAccount}</Link>
          ) : (
            t.sentEmail
          )}
        </p>
        <button
          type="button"
          className="button"
          onClick={() => {
            setSent(null);
            setKind("");
            setPage(null);
          }}
        >
          {t.another}
        </button>
      </div>
    );
  }

  return (
    <form className="panel contact-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={`${id}-kind`}>{t.kind}</label>
        <select id={`${id}-kind`} name="kind" required value={kind} onChange={(e) => setKind(e.target.value as ContactKind)}>
          <option value="" disabled>
            —
          </option>
          {CONTACT_KINDS.map((k) => (
            <option key={k} value={k}>
              {t.kinds[k]}
            </option>
          ))}
        </select>
      </div>
      {page && (
        <div className="field">
          <span className="field-label">{t.page}</span>
          <p className="contact-page">
            <a href={page} dir="ltr">
              {decodeURI(page)}
            </a>{" "}
            <button type="button" className="link-button" onClick={() => setPage(null)}>
              {t.removePage}
            </button>
          </p>
        </div>
      )}
      <div className="field">
        <label htmlFor={`${id}-body`}>{t.body}</label>
        <textarea id={`${id}-body`} name="body" required maxLength={MAX_BODY} rows={7} aria-describedby={`${id}-body-hint`} />
        <p id={`${id}-body-hint`} className="fine-print">
          {t.bodyHint}
        </p>
      </div>
      {signedIn ? (
        <p className="fine-print">{t.signedIn}</p>
      ) : (
        <>
          <div className="field">
            <label htmlFor={`${id}-name`}>{t.name}</label>
            <input id={`${id}-name`} name="name" autoComplete="name" maxLength={80} />
          </div>
          <div className="field">
            <label htmlFor={`${id}-email`}>{t.email}</label>
            <input id={`${id}-email`} name="email" type="email" autoComplete="email" maxLength={254} dir="ltr" aria-describedby={`${id}-email-hint`} />
            <p id={`${id}-email-hint`} className="fine-print">
              {t.emailHint}
            </p>
          </div>
        </>
      )}
      {/* Honeypot: hidden from people and screen readers; bots tend to fill it. */}
      <div className="hp" aria-hidden="true">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {message && (
        <p className="field-error" role="alert">
          {message}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="button button-primary" disabled={busy}>
          {busy ? t.sending : t.send}
        </button>
      </div>
      <p className="fine-print">
        {t.privacyNote} <Link href={`/${locale}/privacy`}>{t.privacyLink}</Link>
      </p>
    </form>
  );
}
