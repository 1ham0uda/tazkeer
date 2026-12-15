"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Shown = { id: string; text: string; href: string | null };
const CLOSED_KEY = "tazkeer-announcement-closed";

/**
 * The administrator's message above the site (ADR 0026). Fetched after the
 * page has loaded, because the pages themselves are built ahead of time.
 * Closing it is remembered in this browser until a new message is published.
 */
export function AnnouncementBar({ locale, t }: { locale: string; t: { label: string; more: string; close: string } }) {
  const [shown, setShown] = useState<Shown | null>(null);

  useEffect(() => {
    let left = false;
    fetch(`/api/announcement?locale=${locale}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ announcement: Shown | null }>) : null))
      .then((r) => {
        let closed: string | null = null;
        try {
          closed = window.localStorage.getItem(CLOSED_KEY);
        } catch {}
        if (!left && r?.announcement && r.announcement.id !== closed) setShown(r.announcement);
      })
      .catch(() => {});
    return () => {
      left = true;
    };
  }, [locale]);

  if (!shown) return null;
  const close = () => {
    try {
      window.localStorage.setItem(CLOSED_KEY, shown.id);
    } catch {}
    setShown(null);
  };
  return (
    <aside className="announcement" aria-label={t.label}>
      <p>
        {shown.text}
        {shown.href && (
          <>
            {" "}
            <Link href={shown.href}>{t.more}</Link>
          </>
        )}
      </p>
      <button type="button" className="announcement-close" onClick={close} aria-label={t.close} title={t.close}>
        ×
      </button>
    </aside>
  );
}
