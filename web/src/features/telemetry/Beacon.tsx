"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { isAdminBrowser } from "./own";
import { BEAT_MS } from "./presence";

type Payload = { path?: string; locale?: string; tab?: string; beat?: true; error?: { message: string } };

/** A throwaway number for this open tab: only in memory, gone on reload or close, never in a cookie or storage. */
let tab = "";
const tabId = () => (tab ||= Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join(""));

/**
 * Counts the page, says the tab is still open and reports browser errors
 * (ADR 0025): the path, the locale and the throwaway tab number above. The server keeps
 * hourly totals and never sees who sent it.
 */
export function Beacon({ locale }: { locale: "ar" | "en" }) {
  const pathname = usePathname();
  const lastPath = useRef("");
  const lastErrorAt = useRef(0);

  useEffect(() => {
    if (!pathname || pathname === lastPath.current) return;
    lastPath.current = pathname;
    void send({ path: pathname, locale, tab: tabId() });
  }, [pathname, locale]);

  useEffect(() => {
    const beat = () => {
      if (pathname && document.visibilityState === "visible") void send({ path: pathname, locale, tab: tabId(), beat: true });
    };
    const id = setInterval(beat, BEAT_MS);
    document.addEventListener("visibilitychange", beat);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", beat);
    };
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
  // Administrators and automated browsers are not visits; their errors still count.
  if (!payload.error && (isAdminBrowser() || navigator.webdriver)) return;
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
