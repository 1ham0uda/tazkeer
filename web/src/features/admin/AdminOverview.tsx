"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/features/account/client";
import type { Dictionary } from "@/i18n/dictionaries";
import type { AdminStats } from "@/server/admin-stats";
import type { Health } from "@/server/health";

type Admin = Dictionary["admin"];

const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");

function size(bytes: number, locale: string): string {
  const gb = bytes >= 1e9;
  return new Intl.NumberFormat(locale, { style: "unit", unit: gb ? "gigabyte" : "megabyte", maximumFractionDigits: gb ? 1 : 0 }).format(bytes / (gb ? 1e9 : 1e6));
}

function Tiles({ items }: { items: [label: string, value: string][] }) {
  return (
    <ul className="admin-tiles">
      {items.map(([label, value]) => (
        <li key={label}>
          <strong>{value}</strong>
          <span>{label}</span>
        </li>
      ))}
    </ul>
  );
}

/** A used share: the words say the amount, the bar shows how close it is to full. */
function Meter({ label, text, share }: { label: string; text: string; share: number | null }) {
  const p = share === null ? null : Math.min(1, Math.max(0, share));
  return (
    <li className="admin-meter">
      <span>{label}</span>
      <strong>{text}</strong>
      {p !== null && (
        <span className="meter-track" aria-hidden="true">
          <span className={p >= 0.9 ? "is-high" : undefined} style={{ inlineSize: `${p * 100}%` }} />
        </span>
      )}
    </li>
  );
}

/** Who is here now, today's counts and what the server is using; renews every 15 seconds (ADR 0025). */
export function AdminLive({ locale, t }: { locale: string; t: Admin }) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [failed, setFailed] = useState(false);
  const l = t.live;

  const load = useCallback(async () => {
    const r = await api<AdminStats>("/api/admin/stats");
    if (r.ok) setStats(r.data);
    setFailed(!r.ok);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the status after hydration and on each poll
    void load();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 15_000);
    return () => clearInterval(id);
  }, [load]);

  if (!stats) return <p className={failed ? "field-error" : "hint"}>{failed ? l.error : l.loading}</p>;

  const num = new Intl.NumberFormat(locale);
  const pct = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const { live, today, totals, server: s } = stats;
  const hours = s.uptimeSec / 3600;
  const of = (a: number, b: number) => fill(l.ofTotal, { a: size(a, locale), b: size(b, locale) });
  const names = t.reports.featureNames as Record<string, string>;

  return (
    <>
      <section className="panel">
        <h2>{l.title}</h2>
        <Tiles
          items={[
            [l.online, num.format(live.online)],
            [l.inApp, num.format(live.inApp)],
            [l.requests, num.format(live.requests5m)],
            [l.errors, num.format(live.errors15m)],
            [l.usersTotal, num.format(totals.users)],
            [l.sessions, num.format(totals.sessions)],
            [l.newMessages, num.format(totals.newMessages)],
          ]}
        />
        <h3>{l.where}</h3>
        {live.where.length === 0 ? (
          <p className="muted">{l.nobody}</p>
        ) : (
          <ul className="admin-where">
            {live.where.map((w) => (
              <li key={w.feature}>
                {names[w.feature] ?? w.feature} <strong>{num.format(w.n)}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="panel">
        <h2>{l.todayTitle}</h2>
        <Tiles
          items={[
            [l.viewsToday, num.format(today.pageViews)],
            [l.appToday, num.format(today.appViews)],
            [l.signupsToday, num.format(today.signups)],
            [l.listeningToday, num.format(Math.round(today.listeningSeconds / 60))],
            [l.apiToday, num.format(today.apiCalls)],
            [l.errorsToday, num.format(today.errors)],
          ]}
        />
      </section>
      <section className="panel">
        <h2>{l.serverTitle}</h2>
        <ul className="admin-meters">
          <Meter label={l.appCpu} text={pct.format(s.app.cpu)} share={s.app.cpu} />
          <Meter label={l.appMemory} text={s.app.memoryLimit ? of(s.app.memory, s.app.memoryLimit) : size(s.app.memory, locale)} share={s.app.memoryLimit ? s.app.memory / s.app.memoryLimit : null} />
          <Meter label={l.hostLoad} text={pct.format(s.host.load / s.host.cores)} share={s.host.load / s.host.cores} />
          <Meter label={l.hostMemory} text={of(s.host.memoryUsed, s.host.memoryTotal)} share={s.host.memoryUsed / s.host.memoryTotal} />
          {s.disk && <Meter label={l.disk} text={of(s.disk.used, s.disk.total)} share={s.disk.full} />}
          {s.database !== null && <Meter label={l.database} text={size(s.database, locale)} share={null} />}
          <Meter label={l.uptime} text={hours >= 48 ? fill(l.days, { n: num.format(Math.floor(hours / 24)) }) : fill(l.hours, { n: num.format(Math.round(hours * 10) / 10) })} share={null} />
        </ul>
        <p className="muted fine">{l.sharedNote}</p>
      </section>
      <p className="fine-print">
        {fill(l.updated, { time: new Date(stats.now).toLocaleTimeString(locale) })}
        {" · "}
        <button type="button" className="link-button" onClick={() => void load()}>
          {l.refresh}
        </button>
        {failed && <span className="field-error"> {l.error}</span>}
      </p>
    </>
  );
}

/** One line per part of the site: working, slow, down or switched off. */
export function AdminHealth({ locale, t }: { locale: string; t: Admin["health"] }) {
  const [health, setHealth] = useState<Health | null>(null);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async (fresh: boolean) => {
    setBusy(true);
    const r = await api<Health>(`/api/admin/health${fresh ? "?fresh=1" : ""}`);
    if (r.ok) setHealth(r.data);
    setFailed(!r.ok);
    setBusy(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- runs the checks once the page is open
    void load(false);
  }, [load]);

  const num = new Intl.NumberFormat(locale);
  const bad = health?.rows.filter((r) => r.state === "down" || r.state === "slow").length ?? 0;
  return (
    <section className="panel">
      <h2>{t.title}</h2>
      <p className="muted">{t.lead}</p>
      {failed && <p className="field-error">{t.error}</p>}
      {health && (
        <>
          <p>
            <strong className={bad ? "field-error" : undefined}>{bad ? fill(t.problems, { n: num.format(bad) }) : t.allOk}</strong>
          </p>
          <ul className="admin-health">
            {health.rows.map((r) => (
              <li key={r.id}>
                <span>{(t.names as Record<string, string>)[r.id] ?? r.id}</span>
                <span className={`state-tag is-${r.state}`}>{t.states[r.state]}</span>
                <span className="muted fine" dir="ltr">
                  {r.state === "off" ? "" : (r.detail ?? `${num.format(r.ms)} ms`)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <button type="button" className="button button-quiet" disabled={busy} onClick={() => void load(true)}>
        {busy ? t.checking : t.again}
      </button>
    </section>
  );
}
