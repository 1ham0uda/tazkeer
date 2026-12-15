"use client";

import { useEffect, useState } from "react";
import { AdminInbox } from "@/features/contact/AdminInbox";
import { RangePicker, Report } from "@/features/telemetry/AdminReports";
import { markAdminBrowser } from "@/features/telemetry/own";
import type { RangeDays, ReportKind } from "@/features/telemetry/reports";
import type { Dictionary } from "@/i18n/dictionaries";
import { AuditPanel, FlagsPanel, UsersPanel } from "./AdminControls";
import { OwnerPanels } from "./AdminMessages";
import { AdminHealth, AdminLive } from "./AdminOverview";

const TABS = ["overview", "usage", "listening", "accounts", "performance", "controls", "messages"] as const;
type Tab = (typeof TABS)[number];
const REPORTS: Partial<Record<Tab, ReportKind[]>> = {
  usage: ["trend", "features", "pages"],
  listening: ["listening"],
  accounts: ["signups", "accounts", "tracker"],
  performance: ["errors", "api"],
  messages: ["messages"],
};

/** The admin page: one tab at a time, remembered in the address (#usage) so a reload stays put. */
export function AdminDashboard({ locale, t, kinds }: { locale: string; t: Dictionary["admin"]; kinds: Dictionary["contact"]["kinds"] }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [range, setRange] = useState<RangeDays>(7);

  useEffect(() => markAdminBrowser(true), []);

  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1) as Tab;
      if (TABS.includes(h)) setTab(h);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const choose = (next: Tab) => {
    setTab(next);
    window.history.replaceState(null, "", `#${next}`);
  };
  const reports = REPORTS[tab];

  return (
    <>
      <nav className="admin-tabs" aria-label={t.title}>
        {TABS.map((k) => (
          <button key={k} type="button" className="chip-button" aria-current={tab === k ? "page" : undefined} onClick={() => choose(k)}>
            {t.tabs[k]}
          </button>
        ))}
      </nav>
      <div className="admin-body" key={tab}>
        {tab === "overview" && (
          <>
            <AdminLive locale={locale} t={t} />
            <AdminHealth locale={locale} t={t.health} />
          </>
        )}
        {tab === "performance" && <AdminHealth locale={locale} t={t.health} />}
        {tab === "messages" && <AdminInbox locale={locale} t={t} kinds={kinds} />}
        {tab === "controls" && (
          <>
            <OwnerPanels t={t.owner} />
            <FlagsPanel t={t.controls} />
            <h2>{t.controls.auditTitle}</h2>
            <AuditPanel locale={locale} t={t.controls} />
          </>
        )}
        {reports && (
          <>
            <RangePicker range={range} setRange={setRange} t={t.reports} />
            {reports.map((k) => (
              <Report key={k} kind={k} range={range} locale={locale} t={t.reports} statuses={t.statuses} kinds={kinds} />
            ))}
            <p className="fine-print">{t.reports.note}</p>
          </>
        )}
        {tab === "accounts" && (
          <>
            <h2>{t.controls.usersTitle}</h2>
            <UsersPanel locale={locale} t={t.controls} />
          </>
        )}
      </div>
    </>
  );
}
