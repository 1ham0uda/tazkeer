"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type Payload = { path?: string; locale?: string; error?: { message: string } };

/**
 * Counts the page and reports browser errors (ADR 0025): the path and locale
 * only — no cookie, no identifier, nothing about the visitor. The server keeps
 * hourly totals and never sees who sent it.
 */
export function Beacon({ locale }: { locale: "ar" | "en" }) {
  const pathname = usePathname();
  const lastPath = useRef("");
  const lastErrorAt = useRef(0);

  useEffect(() => {
    if (!pathname || pathname === lastPath.current) return;
    lastPath.current = pathname;
    void send({ path: pathname, locale });
  }, [pathname, locale]);

  useEffect(() => {
    // One error report every 10 seconds at most; the server also rate-limits.
    const report = (message: string) => {
      const now = Date.now();
      if (now - lastErrorAt.current < 10_000 || !message) return;
      lastErrorAt.current = now;
      void send({ error: { message }, path: pathname, locale });
    };
    const onError = (e: ErrorEvent) => report(e.message);
    const onRejection = (e: PromiseRejectionEvent) => report(String((e.reason as Error | undefined)?.message ?? e.reason ?? ""));
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, [pathname, locale]);

  return null;
}

function send(payload: Payload): void {
  void fetch("/api/telemetry", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    credentials: "same-origin",
    keepalive: true,
  }).catch(() => {});
}

/** Marks the current path as not found (ADR 0025), so broken links show up in the admin errors report. */
export function NotFoundBeacon() {
  useEffect(() => {
    void send({ path: window.location.pathname, error: { message: "page not found (404)" } });
  }, []);
  return null;
}
