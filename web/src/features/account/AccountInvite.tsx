"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { hasAuthHint } from "./client";

type Labels = { title: string; body: string; create: string; login: string; later: string };
const HIDDEN_UNTIL_KEY = "tazkeer-invite-hidden-until";
const HIDE_MS = 30 * 24 * 60 * 60_000;

/**
 * An invitation to create an account, under the prayer list, for signed-out
 * visitors only. Everything works without an account; this only says what it
 * adds. "Not now" hides it for a month, so it never nags.
 */
export function AccountInvite({ v, locale }: { v: Labels; locale: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let hiddenUntil = 0;
    try {
      hiddenUntil = Number(window.localStorage.getItem(HIDDEN_UNTIL_KEY)) || 0;
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only state after hydration
    setShow(!hasAuthHint() && Date.now() >= hiddenUntil);
  }, []);
  if (!show) return null;
  const later = () => {
    try {
      window.localStorage.setItem(HIDDEN_UNTIL_KEY, String(Date.now() + HIDE_MS));
    } catch {}
    setShow(false);
  };
  return (
    <aside className="account-invite" aria-labelledby="account-invite-title">
      <h2 id="account-invite-title">{v.title}</h2>
      <p>{v.body}</p>
      <div className="account-invite-actions">
        <Link className="button button-primary" href={`/${locale}/account/signup`}>
          {v.create}
        </Link>
        <Link className="button" href={`/${locale}/account/login`}>
          {v.login}
        </Link>
        <button type="button" className="link-button" onClick={later}>
          {v.later}
        </button>
      </div>
    </aside>
  );
}
