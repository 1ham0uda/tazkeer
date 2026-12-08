"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { hasAuthHint } from "./client";

/** Header link: "My account" when a session hint is present, otherwise "Log in". */
export function AccountLink({ locale, account, login }: { locale: string; account: string; login: string }) {
  const [signedIn, setSignedIn] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the cookie is only readable after hydration
  useEffect(() => setSignedIn(hasAuthHint()), []);
  return (
    <Link className="account-link" href={`/${locale}/account${signedIn ? "" : "/login"}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
      </svg>
      <span>{signedIn ? account : login}</span>
    </Link>
  );
}
