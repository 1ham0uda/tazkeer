"use client";

import { useCallback, useEffect, useId, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { api } from "@/features/account/client";
import { CONTACT_STATUSES, MAX_BODY, type AdminMessage, type ContactStatus } from "./definitions";
import { Thread } from "./Thread";

type Filter = ContactStatus | "all";
type State = { kind: "loading" } | { kind: "error"; code: string } | { kind: "ready"; messages: AdminMessage[]; counts: Record<string, number> };

export function AdminInbox({ locale, t, kinds }: { locale: string; t: Dictionary["admin"]; kinds: Dictionary["contact"]["kinds"] }) {
  const [filter, setFilter] = useState<Filter>("new");
  const [state, setState] = useState<State>({ kind: "loading" });
  const num = new Intl.NumberFormat(locale);

  const load = useCallback(async (f: Filter) => {
    const r = await api<{ messages: AdminMessage[]; counts: Record<string, number> }>(`/api/admin/messages${f === "all" ? "" : `?status=${f}`}`);
    setState(r.ok ? { kind: "ready", ...r.data } : { kind: "error", code: r.error });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the inbox after hydration and on filter change
    void load(filter);
  }, [filter, load]);

  const counts = state.kind === "ready" ? state.counts : {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <div className="inbox-filters" role="group">
        {(["new", "open", "closed", "all"] as const).map((f) => (
          <button key={f} type="button" className="chip-button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f === "all" ? t.all : t.statuses[f]} ({num.format(f === "all" ? total : (counts[f] ?? 0))})
          </button>
        ))}
        <button type="button" className="link-button" onClick={() => load(filter)}>
          {t.refresh}
        </button>
      </div>
      {state.kind === "loading" && <p className="hint">{t.loading}</p>}
      {state.kind === "error" && <p className="field-error">{t.errors[state.code as keyof typeof t.errors] ?? t.errors.server}</p>}
      {state.kind === "ready" &&
        (state.messages.length === 0 ? (
          <p className="hint">{t.empty}</p>
        ) : (
          <ul className="ticket-list">
            {state.messages.map((m) => (
              <AdminTicket key={m.id} m={m} locale={locale} t={t} kinds={kinds} onChange={() => load(filter)} />
            ))}
          </ul>
        ))}
      <p className="fine-print">{t.retention}</p>
    </>
  );
}

function AdminTicket({ m, locale, t, kinds, onChange }: { m: AdminMessage; locale: string; t: Dictionary["admin"]; kinds: Dictionary["contact"]["kinds"]; onChange: () => Promise<void> }) {
  const fid = useId();
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  const [message, setMessage] = useState("");
  const replyTo = m.email ?? m.account?.email ?? null;

  async function act(method: string, body?: unknown) {
    setBusy(true);
    setMessage("");
    const r = await api(`/api/admin/messages/${m.id}`, { method, body });
    setBusy(false);
    if (r.ok) await onChange();
    else setMessage(t.errors[r.error as keyof typeof t.errors] ?? t.errors.server);
    return r.ok;
  }

  async function reply(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await act("POST", { body: new FormData(form).get("body") })) form.reset();
  }

  const mailto = replyTo ? `mailto:${replyTo}?subject=${encodeURIComponent(t.mailSubject)}&body=${encodeURIComponent(`\n\n> ${m.body.split("\n").join("\n> ")}`)}` : null;

  return (
    <li className="panel ticket">
      <header className="ticket-head">
        <span className={`ticket-status is-${m.status}`}>{t.statuses[m.status]}</span>
        <span>{kinds[m.kind]}</span>
        <span className="fine-print">{m.locale.toUpperCase()}</span>
      </header>
      <dl className="ticket-sender">
        {m.account && (
          <div>
            <dt>{t.account.replace("{name}", m.account.displayName)}</dt>
            <dd dir="ltr">{m.account.email}</dd>
          </div>
        )}
        {m.name && (
          <div>
            <dt>{t.name}</dt>
            <dd>{m.name}</dd>
          </div>
        )}
        {m.email && (
          <div>
            <dt>{t.email}</dt>
            <dd dir="ltr">{m.email}</dd>
          </div>
        )}
        {m.page && (
          <div>
            <dt>{t.page}</dt>
            <dd>
              <a href={m.page} dir="ltr" target="_blank" rel="noopener">
                {decodeURI(m.page)}
              </a>
            </dd>
          </div>
        )}
        {!replyTo && <p className="fine-print">{t.noContact}</p>}
      </dl>
      <Thread locale={locale} first={{ author: "user", body: m.body, createdAt: m.createdAt }} replies={m.replies} labels={{ team: t.team, user: t.sender }} />
      <form className="ticket-reply" onSubmit={reply}>
        <label htmlFor={`${fid}-body`}>{t.reply}</label>
        <textarea id={`${fid}-body`} name="body" required maxLength={MAX_BODY} rows={3} />
        <p className="fine-print">{m.account ? t.replyHintAccount : t.replyHintEmail}</p>
        <div className="form-actions ticket-actions">
          <button type="submit" className="button button-primary" disabled={busy}>
            {t.sendReply}
          </button>
          {mailto && (
            <a className="button" href={mailto}>
              {t.replyEmail}
            </a>
          )}
          {CONTACT_STATUSES.filter((s) => s !== "new" && s !== m.status).map((s) => (
            <button key={s} type="button" className="button" disabled={busy} onClick={() => act("PATCH", { status: s })}>
              {s === "closed" ? t.close : m.status === "closed" ? t.reopen : t.markOpen}
            </button>
          ))}
          <button
            type="button"
            className="button button-danger"
            disabled={busy}
            onClick={() => (armed ? act("DELETE") : setArmed(true))}
            onBlur={() => setArmed(false)}
          >
            {armed ? t.confirmDelete : t.delete}
          </button>
        </div>
        {message && (
          <p className="field-error" role="alert">
            {message}
          </p>
        )}
      </form>
    </li>
  );
}
