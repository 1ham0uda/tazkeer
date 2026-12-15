"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/features/account/client";
import { FEATURE_FLAGS, type FlagId } from "@/features/admin/flags";
import type { Dictionary } from "@/i18n/dictionaries";

type Controls = Dictionary["admin"]["controls"];
type Flags = Record<FlagId, boolean>;
type AdminUser = { id: string; email: string; displayName: string; createdAt: string; verified: boolean; disabled: boolean; sessions: number };
type AuditRow = { at: string; action: string; target: string | null; detail: string | null; actor: string | null };

/** A button that acts on the second press, so nothing that closes a door happens by accident. */
export function ConfirmButton({ label, confirm, onConfirm, className = "link-button", skip = false }: { label: string; confirm: string; onConfirm: () => Promise<void>; className?: string; skip?: boolean }) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const id = setTimeout(() => setArmed(false), 5_000);
    return () => clearTimeout(id);
  }, [armed]);
  return (
    <button
      type="button"
      className={armed ? `${className} is-armed` : className}
      disabled={busy}
      onClick={async () => {
        if (!skip && !armed) return setArmed(true);
        setArmed(false);
        setBusy(true);
        await onConfirm();
        setBusy(false);
      }}
    >
      {armed ? confirm : label}
    </button>
  );
}

/* ------------------------------------------------------------------ Flags */

/** Maintenance and the feature switches: the state in words, and a confirmed action to change it. */
export function FlagsPanel({ t }: { t: Controls }) {
  const [flags, setFlags] = useState<Flags | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void api<{ flags: Flags }>("/api/admin/flags").then((r) => {
      if (r.ok) setFlags(r.data.flags);
      else setMessage(t.flagsLoadError);
    });
  }, [t.flagsLoadError]);

  async function set(flag: FlagId, value: boolean) {
    setMessage("");
    const r = await api<{ flags: Flags }>("/api/admin/flags", { method: "PATCH", body: { flag, value } });
    if (r.ok) setFlags(r.data.flags);
    else setMessage(t.flagsError);
  }

  if (!flags) return <p className={message ? "field-error" : "hint"}>{message || t.flagsLoading}</p>;

  return (
    <>
      {message && (
        <p className="field-error" role="alert">
          {message}
        </p>
      )}
      <div className={flags.maintenance ? "panel admin-maintenance is-on" : "panel admin-maintenance"}>
        <h3>{t.flags.maintenance}</h3>
        <p className="muted">{t.maintenanceHint}</p>
        <p>
          <strong>{flags.maintenance ? t.siteClosed : t.siteOpen}</strong>
        </p>
        <ConfirmButton
          className={flags.maintenance ? "button button-primary" : "button button-danger"}
          label={flags.maintenance ? t.openSite : t.closeSite}
          confirm={t.confirmClose}
          skip={flags.maintenance}
          onConfirm={() => set("maintenance", !flags.maintenance)}
        />
      </div>
      <div className="panel">
        <h3>{t.featuresTitle}</h3>
        <p className="muted">{t.featuresHint}</p>
        <ul className="admin-switches">
          {FEATURE_FLAGS.map((flag) => (
            <li key={flag}>
              <span>{t.flags[flag]}</span>
              <span className={flags[flag] ? "state-tag is-ok" : "state-tag is-off"}>{flags[flag] ? t.on : t.off}</span>
              <ConfirmButton label={flags[flag] ? t.turnOff : t.turnOn} confirm={t.confirm} skip={!flags[flag]} onConfirm={() => set(flag, !flags[flag])} />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

/* ----------------------------------------------------------------- Users */

export function UsersPanel({ locale, t }: { locale: string; t: Controls }) {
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
        <p className="hint">{t.loading}</p>
      ) : users.length === 0 ? (
        <p className="hint">{t.usersEmpty}</p>
      ) : (
        <div className="table-scroll">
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
                  <ConfirmButton label={u.disabled ? t.enable : t.disable} confirm={t.confirm} skip={u.disabled} onConfirm={() => act(u.id, u.disabled ? "enable" : "disable")} />
                  {!u.disabled && (
                    <>
                      {" · "}
                      <ConfirmButton label={t.logout} confirm={t.confirm} onConfirm={() => act(u.id, "logout")} />
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- Audit */

export function AuditPanel({ locale, t }: { locale: string; t: Controls }) {
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    void api<{ rows: AuditRow[] }>("/api/admin/audit").then((r) => {
      if (r.ok) setRows(r.data.rows);
      else setFailed(true);
    });
  }, []);

  if (failed) return <p className="field-error">{t.auditError}</p>;
  if (rows === null) return <p className="hint">{t.loading}</p>;
  if (rows.length === 0) return <p className="hint">{t.auditEmpty}</p>;

  const when = (iso: string) => new Date(iso).toLocaleString(locale);
  return (
    <div className="panel table-scroll">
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
    </div>
  );
}
