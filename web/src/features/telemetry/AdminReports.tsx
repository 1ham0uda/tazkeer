"use client";

import { useEffect, useState } from "react";
import { api } from "@/features/account/client";
import {
  RANGES,
  type AccountsReport,
  type ApiReport,
  type ErrorsReport,
  type FeaturesReport,
  type ListeningReport,
  type MessagesReport,
  type PagesReport,
  type RangeDays,
  type ReportData,
  type ReportKind,
  type SignupsReport,
  type TrackerReport,
  type TrendReport,
} from "@/features/telemetry/reports";
import type { Dictionary } from "@/i18n/dictionaries";

type Reports = Dictionary["admin"]["reports"];
type Statuses = Dictionary["admin"]["statuses"];
type Kinds = Dictionary["contact"]["kinds"];
type RangeKey = "7" | "30" | "90";
type Ctx = { num: Intl.NumberFormat; pct: Intl.NumberFormat; t: Reports; locale: string; statuses: Statuses; kinds: Kinds };

/** One report (ADR 0025), counts only. */
export function Report({ kind, range, locale, t, statuses, kinds }: { kind: ReportKind; range: RangeDays; locale: string; t: Reports; statuses: Statuses; kinds: Kinds }) {
  // The answer keeps the question it belongs to: a report never draws another one's numbers while its own are on the way.
  const [got, setGot] = useState<{ key: string; data: ReportData | null } | null>(null);
  const key = `${kind}:${range}`;

  useEffect(() => {
    let stale = false;
    void api<{ data: ReportData }>(`/api/admin/reports?kind=${kind}&range=${range}`).then((r) => {
      if (!stale) setGot({ key, data: r.ok ? r.data.data : null });
    });
    return () => {
      stale = true;
    };
  }, [kind, range, key]);

  const about = (t.about as Partial<Record<ReportKind, string>>)[kind];
  const ctx: Ctx = { num: new Intl.NumberFormat(locale), pct: new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }), t, locale, statuses, kinds };
  return (
    <section className="panel admin-report">
      <h3>{t.kinds[kind]}</h3>
      {about && <p className="muted fine">{about}</p>}
      {got?.key !== key ? <p className="hint">{t.loading}</p> : got.data ? <div className="table-scroll">{renderReport(kind, got.data, ctx)}</div> : <p className="field-error">{t.error}</p>}
    </section>
  );
}

/** Seven, thirty or ninety days, for every report under it. */
export function RangePicker({ range, setRange, t }: { range: RangeDays; setRange: (r: RangeDays) => void; t: Reports }) {
  return (
    <div className="inbox-filters" role="group" aria-label={t.rangeLabel}>
      {RANGES.map((r) => (
        <button key={r} type="button" className="chip-button" aria-pressed={range === r} onClick={() => setRange(r)}>
          {t.ranges[String(r) as RangeKey]}
        </button>
      ))}
    </div>
  );
}

/** One thin bar per day; hover or focus a day for its number, and the table below has them all. */
function DayBars({ rows, ctx, label }: { rows: { day: string; n: number }[]; ctx: Ctx; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  const date = new Intl.DateTimeFormat(ctx.locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const on = (day: string) => date.format(new Date(`${day}T00:00:00Z`));
  const first = rows[0];
  const end = rows[rows.length - 1];
  return (
    <figure className="day-bars">
      <div className="day-bars-plot" role="img" aria-label={label}>
        {rows.map((r) => (
          <span key={r.day} className="day-bar" data-tip={`${on(r.day)}: ${ctx.num.format(r.n)}`}>
            <span style={{ blockSize: `${(r.n / max) * 100}%` }} />
          </span>
        ))}
      </div>
      <figcaption>
        <span>{first && on(first.day)}</span>
        <span>{ctx.t.peak.replace("{n}", ctx.num.format(Math.max(0, ...rows.map((r) => r.n))))}</span>
        <span>{end && on(end.day)}</span>
      </figcaption>
    </figure>
  );
}

function renderReport(kind: ReportKind, data: ReportData, ctx: Ctx) {
  const { num, pct, t, locale, statuses, kinds } = ctx;

  if (kind === "pages") {
    const r = data as PagesReport;
    if (r.rows.length === 0) return <p className="hint">{t.empty}</p>;
    return (
      <>
        <table className="stats-table">
          <thead>
            <tr>
              <th>{t.cols.page}</th>
              <th>{t.cols.ar}</th>
              <th>{t.cols.en}</th>
              <th>{t.cols.total}</th>
            </tr>
          </thead>
          <tbody>
            {r.rows.map((row) => (
              <tr key={row.path}>
                <th scope="row" dir="ltr">
                  {row.path}
                </th>
                <td>{num.format(row.ar)}</td>
                <td>{num.format(row.en)}</td>
                <td>{num.format(row.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="fine-print">{t.totalViews.replace("{n}", num.format(r.total))}</p>
      </>
    );
  }

  if (kind === "trend") {
    const r = data as TrendReport;
    const change = r.previous ? (r.total - r.previous) / r.previous : null;
    return (
      <>
        <p className="admin-big">
          <strong>{num.format(r.total)}</strong> {t.cols.views}
          {r.app > 0 && <span className="muted"> · {t.split.replace("{web}", num.format(r.total - r.app)).replace("{app}", num.format(r.app))}</span>}
          {change !== null && <span className="muted"> · {t.change.replace("{p}", new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0, signDisplay: "exceptZero" }).format(change))}</span>}
        </p>
        <DayBars rows={r.rows.map((d) => ({ day: d.day, n: d.views }))} ctx={ctx} label={t.kinds.trend} />
        <details>
          <summary>{t.asTable}</summary>
          <table className="stats-table">
            <thead>
              <tr>
                <th>{t.cols.day}</th>
                <th>{t.cols.views}</th>
              </tr>
            </thead>
            <tbody>
              {[...r.rows].reverse().map((row) => (
                <tr key={row.day}>
                  <th scope="row">{row.day}</th>
                  <td>{num.format(row.views)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </>
    );
  }

  if (kind === "api") {
    const r = data as ApiReport;
    if (r.rows.length === 0) return <p className="hint">{t.empty}</p>;
    return (
      <table className="stats-table">
        <thead>
          <tr>
            <th>{t.cols.route}</th>
            <th>{t.cols.calls}</th>
            <th>{t.cols.avgMs}</th>
            <th>{t.cols.errorRate}</th>
          </tr>
        </thead>
        <tbody>
          {r.rows.map((row) => (
            <tr key={row.route}>
              <th scope="row">{row.route}</th>
              <td>{num.format(row.calls)}</td>
              <td>{num.format(row.avgMs)}</td>
              <td>{pct.format(row.errorRate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (kind === "errors") {
    const r = data as ErrorsReport;
    if (r.rows.length === 0) return <p className="hint">{t.empty}</p>;
    return (
      <table className="stats-table">
        <thead>
          <tr>
            <th>{t.cols.kind}</th>
            <th>{t.cols.path}</th>
            <th>{t.cols.message}</th>
            <th>{t.cols.count}</th>
            <th>{t.cols.lastDay}</th>
          </tr>
        </thead>
        <tbody>
          {r.rows.map((row) => (
            <tr key={`${row.kind}|${row.path}|${row.message}`}>
              <td>{row.kind === "server" ? t.cols.server : t.cols.client}</td>
              <th scope="row">{row.path}</th>
              <td className="report-message">{row.message}</td>
              <td>{num.format(row.count)}</td>
              <td>{row.lastDay}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (kind === "features") {
    const r = data as FeaturesReport;
    if (r.rows.length === 0) return <p className="hint">{t.empty}</p>;
    return (
      <table className="stats-table">
        <thead>
          <tr>
            <th>{t.cols.feature}</th>
            <th>{t.cols.web}</th>
            <th>{t.cols.app}</th>
            <th>{t.cols.share}</th>
          </tr>
        </thead>
        <tbody>
          {r.rows.map((row) => (
            <tr key={row.feature}>
              <th scope="row">{t.featureNames[row.feature as keyof typeof t.featureNames] ?? row.feature}</th>
              <td>{num.format(row.views - row.app)}</td>
              <td>{num.format(row.app)}</td>
              <td>{pct.format(row.share)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (kind === "signups") {
    const r = data as SignupsReport;
    if (r.rows.length === 0) return <p className="hint">{t.empty}</p>;
    return (
      <>
        <DayBars rows={r.rows.map((d) => ({ day: d.day, n: d.signups }))} ctx={ctx} label={t.kinds.signups} />
        <details>
        <summary>{t.asTable}</summary>
        <table className="stats-table">
          <thead>
            <tr>
              <th>{t.cols.day}</th>
              <th>{t.cols.signups}</th>
              <th>{t.cols.sessions}</th>
            </tr>
          </thead>
          <tbody>
            {[...r.rows].reverse().map((row) => (
              <tr key={row.day}>
                <th scope="row">{row.day}</th>
                <td>{num.format(row.signups)}</td>
                <td>{num.format(row.sessions)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </details>
        <p className="fine-print">
          {t.accounts.users}: {num.format(r.totals.users)}
          {" · "}
          {t.cols.verified}: {num.format(r.totals.verified)}
          {" · "}
          {t.cols.resets}: {num.format(r.totals.resets)}
        </p>
      </>
    );
  }

  if (kind === "accounts") {
    const r = data as AccountsReport;
    const tiles = [
      { label: t.accounts.users, value: num.format(r.users) },
      { label: t.accounts.verified, value: pct.format(r.users > 0 ? r.verified / r.users : 0) },
      { label: t.accounts.active, value: num.format(r.active30d) },
      { label: t.accounts.live, value: num.format(r.liveSessions) },
      { label: t.accounts.remindersOn, value: num.format(r.remindersOn) },
      { label: t.accounts.remindersOff, value: num.format(r.remindersOff) },
      { label: t.accounts.ar, value: num.format(r.ar) },
      { label: t.accounts.en, value: num.format(r.en) },
    ];
    return (
      <ul className="stats-strip">
        {tiles.map((tile) => (
          <li key={tile.label}>
            <strong>{tile.value}</strong>
            <span>{tile.label}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (kind === "tracker") {
    const r = data as TrackerReport;
    if (r.rows.length === 0) return <p className="hint">{t.empty}</p>;
    return (
      <table className="stats-table">
        <thead>
          <tr>
            <th>{t.cols.feature}</th>
            <th>{t.cols.entries}</th>
            <th>{t.cols.accounts}</th>
          </tr>
        </thead>
        <tbody>
          {r.rows.map((row) => (
            <tr key={row.kind}>
              <th scope="row">{t.trackerKinds[row.kind as keyof typeof t.trackerKinds] ?? row.kind}</th>
              <td>{num.format(row.entries)}</td>
              <td>{num.format(row.accounts)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (kind === "messages") {
    const r = data as MessagesReport;
    const statusTiles = (["new", "open", "closed"] as const).map((s) => ({ label: statuses[s], value: num.format(r.totals[s]) }));
    return (
      <>
        <ul className="stats-strip">
          {statusTiles.map((tile) => (
            <li key={tile.label}>
              <strong>{tile.value}</strong>
              <span>{tile.label}</span>
            </li>
          ))}
        </ul>
        <table className="stats-table">
          <thead>
            <tr>
              <th>{t.cols.kind}</th>
              <th>{t.cols.count}</th>
            </tr>
          </thead>
          <tbody>
            {r.byKind.map((row) => (
              <tr key={row.kind}>
                <th scope="row">{kinds[row.kind as keyof typeof kinds] ?? row.kind}</th>
                <td>{num.format(row.n)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="fine-print">
          {r.avgCloseHours === null
            ? t.noClose
            : t.cols.avgClose.replace("{n}", new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(r.avgCloseHours))}
        </p>
      </>
    );
  }

  const r = data as ListeningReport;
  return (
    <>
      <ul className="stats-strip">
        <li>
          <strong>{num.format(r.minutes)}</strong>
          <span>{t.listeningMinutes}</span>
        </li>
        <li>
          <strong>{num.format(r.listeners)}</strong>
          <span>{t.cols.listeners}</span>
        </li>
      </ul>
      <h4>{t.topPlays}</h4>
      <p className="muted fine">{t.playsNote}</p>
      {r.plays.length === 0 ? (
        <p className="hint">{t.empty}</p>
      ) : (
        <table className="stats-table">
          <thead>
            <tr>
              <th>{t.cols.reciter}</th>
              <th>{t.cols.plays}</th>
            </tr>
          </thead>
          <tbody>
            {r.plays.map((row) => (
              <tr key={row.id}>
                <th scope="row">{locale === "ar" ? row.nameAr : row.nameEn}</th>
                <td>{num.format(row.n)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <h4>{t.topReciters}</h4>
      {r.reciters.length === 0 ? (
        <p className="hint">{t.empty}</p>
      ) : (
        <table className="stats-table">
          <thead>
            <tr>
              <th>{t.cols.reciter}</th>
              <th>{t.cols.minutes}</th>
            </tr>
          </thead>
          <tbody>
            {r.reciters.map((row) => (
              <tr key={row.id}>
                <th scope="row">{locale === "ar" ? row.nameAr : row.nameEn}</th>
                <td>{num.format(row.minutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <h4>{t.topSurahs}</h4>
      {r.surahs.length === 0 ? (
        <p className="hint">{t.empty}</p>
      ) : (
        <table className="stats-table">
          <thead>
            <tr>
              <th>{t.cols.surah}</th>
              <th>{t.cols.minutes}</th>
            </tr>
          </thead>
          <tbody>
            {r.surahs.map((row) => (
              <tr key={row.surah}>
                <th scope="row">
                  {num.format(row.surah)}. {locale === "ar" ? row.ar || t.cols.surah : row.tr || t.cols.surah}
                </th>
                <td>{num.format(row.minutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
