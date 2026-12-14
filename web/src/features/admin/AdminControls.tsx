"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/features/account/client";
import { FEATURE_FLAGS, type FlagId } from "@/features/admin/flags";
import type { Dictionary } from "@/i18n/dictionaries";

type Controls = Dictionary["admin"]["controls"];
type Flags = Record<FlagId, boolean>;
type AdminUser = { id: string; email: string; displayName: string; createdAt: string; verified: boolean; disabled: boolean; sessions: number };
type AuditRow = { at: string; action: string; target: string | null; detail: string | null; actor: string | null };

/**
 * The controls half of the admin page: feature switches and the maintenance
 * gate, account actions and the audit log. Every call is admin-only and every
 * change is recorded (ADR 0025 addendum).
 */
export function AdminControls({ locale, t }: { locale: string; t: Controls }) {
  return (
    <>
      <FlagsPanel t={t} />
      <UsersPanel locale={locale} t={t} />
      <AuditPanel locale={locale} t={t} />
    </>
  );
}

/* ------------------------------------------------------------------ Flags */

function FlagsPanel({ t }: { t: Controls }) {
  const [flags, setFlags] = useState<Flags | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void api<Flags>("/api/admin/flags").then((r) => {
      if (r.ok) setFlags(r.data);
      else setMessage(t.flagsError);
    });
  }, [t.flagsError]);

  async function toggle(flag: FlagId, value: boolean) {
    setMessage("");
    const r = await api<{ flags: Flags }>("/api/admin/flags", { method: "PATCH", body: { flag, value } });
    if (r.ok) setFlags(r.data.flags);
    else setMessage(t.flagsError);
  }

  if (!flags) return <p className="hint">{message || t.flagsLoading}</p>;

  return (
    <div className="panel admin-flags">
      <div className="inbox-filters" role="group">
        <button
          type="button"
          className="chip-button"
          aria-pressed={flags.maintenance}
          onClick={() => void toggle("maintenance", !flags.maintenance)}
        >
          {t.flags.maintenance}
        </button>
        {FEATURE_FLAGS.map((flag) => (
          <button key={flag} type="button" className="chip-button" aria-pressed={flags[flag]} onClick={() => void toggle(flag, !flags[flag])}>
            {t.flags[flag]}
          </button>
        ))}
      </div>
      <p className="fine-print">{t.maintenanceHint}</p>
      {message && (
        <p className="field-error" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- Users */

function UsersPanel({ locale, t }: { locale: string; t: Controls }) {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async (q: string) => {
    const r = await api<{ users: AdminUser[] }>(`/api/admin/users?q=${encodeURIComponent(q)}`);
    if (r.ok) setUsers(r.data.users);
    else setMessage(t.usersError);
  }, [t.usersError]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the account list after hydration and on each search
    void load("");
  }, [load]);

  async function act(id: string, action: "disable" | "enable" | "logout") {
    setMessage("");
    const r = await api(`/api/admin/users`, { method: "PATCH", body: { id, action } });
    if (r.ok) await load(query);
    else setMessage(r.error === "forbidden" ? t.forbidden : t.usersError);
  }

  const date = (iso: string) => new Date(iso).toLocaleDateString(locale);

  return (
    <div className="panel admin-users">
      <form
        className="inbox-filters"
        onSubmit={(e) => {
          e.preventDefault();
          void load(query);
        }}
      >
        <input
          id="admin-user-search"
          type="search"
          aria-label={t.search}
          value={query}
          placeholder={t.search}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={100}
        />
        <button type="submit" className="chip-button">
          {t.searchBtn}
        </button>
      </form>
      {message && (
        <p className="field-error" role="alert">
          {message}
        </p>
      )}
      {users === null ? (
        <p className="hint">{t.flagsLoading}</p>
      ) : users.length === 0 ? (
        <p className="hint">{t.usersEmpty}</p>
      ) : (
        <table className="stats-table">
          <thead>
            <tr>
              <th>{t.cols.email}</th>
              <th>{t.cols.name}</th>
              <th>{t.cols.joined}</th>
              <th>{t.cols.sessions}</th>
              <th>{t.cols.status}</th>
              <th>{t.cols.actions}</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <th scope="row" dir="ltr">
                  {u.email}
                </th>
                <td>{u.displayName}</td>
                <td>{date(u.createdAt)}</td>
                <td>{u.sessions}</td>
                <td>
                  {u.disabled ? t.disabled : t.active}
                  {u.verified ? "" : ` · ${t.cols.unverified}`}
                </td>
                <td>
                  <button type="button" className="link-button" onClick={() => void act(u.id, u.disabled ? "enable" : "disable")}>
                    {u.disabled ? t.enable : t.disable}
                  </button>
                  {!u.disabled && (
                    <>
                      {" · "}
                      <button type="button" className="link-button" onClick={() => void act(u.id, "logout")}>
                        {t.logout}
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- Audit */

function AuditPanel({ locale, t }: { locale: string; t: Controls }) {
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    void api<{ rows: AuditRow[] }>("/api/admin/audit").then((r) => {
      if (r.ok) setRows(r.data.rows);
      else setFailed(true);
    });
  }, []);

  if (failed) return <p className="field-error">{t.auditError}</p>;
  if (rows === null) return <p className="hint">{t.flagsLoading}</p>;
  if (rows.length === 0) return <p className="hint">{t.auditEmpty}</p>;

  const when = (iso: string) => new Date(iso).toLocaleString(locale);
  return (
    <table className="stats-table">
      <thead>
        <tr>
          <th>{t.cols.time}</th>
          <th>{t.cols.actor}</th>
          <th>{t.cols.action}</th>
          <th>{t.cols.target}</th>
          <th>{t.cols.detail}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={`${r.at}-${r.action}-${r.target ?? ""}`}>
            <td>{when(r.at)}</td>
            <th scope="row" dir="ltr">
              {r.actor ?? "—"}
            </th>
            <td>{t.actions[r.action as keyof typeof t.actions] ?? r.action}</td>
            <td dir="ltr">{r.target ?? "—"}</td>
            <td dir="ltr">{r.detail ?? "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
