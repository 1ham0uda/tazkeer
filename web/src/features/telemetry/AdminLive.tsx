"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/features/account/client";
import type { Dictionary } from "@/i18n/dictionaries";

type Stats = {
  now: number;
  live: { active5m: number; requests5m: number; errors15m: number };
  process: { uptimeSec: number; rssMb: number; heapMb: number };
  pool: { total: number; idle: number; waiting: number } | null;
  today: { pageViews: number; apiCalls: number; errors: number; signups: number; listeningSeconds: number };
  totals: { users: number; sessions: number; newMessages: number };
};

type Live = Dictionary["admin"]["live"];

/** The live half of the admin page: system status, polled every 15 seconds (ADR 0025). */
export function AdminLive({ locale, t }: { locale: string; t: Live }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    const r = await api<Stats>("/api/admin/stats");
    if (r.ok) {
      setStats(r.data);
      setFailed(false);
    } else {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the status after hydration and on each poll
    void load();
    const id = setInterval(() => void load(), 15_000);
    return () => clearInterval(id);
  }, [load]);

  if (!stats) {
    return <p className={failed ? "field-error" : "hint"}>{failed ? t.error : t.loading}</p>;
  }

  const num = new Intl.NumberFormat(locale);
  const tiles: { label: string; value: string }[] = [
    { label: t.active, value: num.format(stats.live.active5m) },
    { label: t.requests, value: num.format(stats.live.requests5m) },
    { label: t.errors, value: num.format(stats.live.errors15m) },
    { label: t.uptime, value: clock(stats.process.uptimeSec) },
    { label: t.memory, value: `${num.format(stats.process.rssMb)} MB` },
    { label: t.pool, value: stats.pool ? `${stats.pool.total}/${stats.pool.idle}/${stats.pool.waiting}` : "—" },
    { label: t.viewsToday, value: num.format(stats.today.pageViews) },
    { label: t.apiToday, value: num.format(stats.today.apiCalls) },
    { label: t.errorsToday, value: num.format(stats.today.errors) },
    { label: t.signupsToday, value: num.format(stats.today.signups) },
    { label: t.listeningToday, value: num.format(Math.round(stats.today.listeningSeconds / 60)) },
    { label: t.usersTotal, value: num.format(stats.totals.users) },
    { label: t.sessions, value: num.format(stats.totals.sessions) },
    { label: t.newMessages, value: num.format(stats.totals.newMessages) },
  ];

  return (
    <>
      <ul className="stats-strip">
        {tiles.map((tile) => (
          <li key={tile.label}>
            <strong>{tile.value}</strong>
            <span>{tile.label}</span>
          </li>
        ))}
      </ul>
      <p className="fine-print">
        {t.updated.replace("{time}", new Date(stats.now).toLocaleTimeString(locale))}
        {" · "}
        <button type="button" className="link-button" onClick={() => void load()}>
          {t.refresh}
        </button>
        {failed && <span className="field-error"> {t.error}</span>}
      </p>
    </>
  );
}

/** Uptime as HH:MM:SS, locale-neutral. */
function clock(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}
