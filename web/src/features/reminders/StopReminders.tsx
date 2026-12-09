"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";

type T = Dictionary["account"];

/** Reads the token after "#" (never sent to the server with the page) and stops reminders after one press. */
export function StopReminders({ locale, t }: { locale: string; t: T }) {
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- result of reading the address bar
    setToken(new URLSearchParams(window.location.hash.slice(1)).get("t") ?? "");
  }, []);

  async function stop() {
    setState("busy");
    const r = await fetch("/api/reminders/unsubscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t: token }) }).catch(() => null);
    setState(r?.ok ? "done" : "failed");
  }

  if (token === "" || state === "failed")
    return (
      <div className="panel" role="status">
        <p className="field-error">{t.reminderStopFailed}</p>
        <Link href={`/${locale}/account`}>{t.title}</Link>
      </div>
    );
  if (state === "done")
    return (
      <div className="panel" role="status">
        <p>{t.reminderStopDone}</p>
        <Link href={`/${locale}/account`}>{t.title}</Link>
      </div>
    );
  return (
    <div className="panel">
      <button type="button" className="button button-primary" onClick={stop} disabled={!token || state === "busy"}>
        {t.reminderStopButton}
      </button>
    </div>
  );
}
