"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { api, hasAuthHint } from "@/features/account/client";
import { MAX_BODY, type MyMessage } from "./definitions";
import { Thread } from "./Thread";

type State = { kind: "loading" } | { kind: "error" } | { kind: "ready"; messages: MyMessage[] };

export function MyMessages({ locale, t }: { locale: string; t: Dictionary["contact"] }) {
  const [state, setState] = useState<State>({ kind: "loading" });

  const load = useCallback(async () => {
    const r = await api<{ messages: MyMessage[] }>("/api/account/messages");
    if (!r.ok && r.status === 401) {
      window.location.replace(`/${locale}/account/login?next=${encodeURIComponent(`/${locale}/account/messages`)}`);
      return;
    }
    setState(r.ok ? { kind: "ready", messages: r.data.messages } : { kind: "error" });
  }, [locale]);

  useEffect(() => {
    if (!hasAuthHint()) {
      window.location.replace(`/${locale}/account/login?next=${encodeURIComponent(`/${locale}/account/messages`)}`);
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the signed-in data after hydration
    void load();
  }, [locale, load]);

  if (state.kind === "loading") return <p className="hint">{t.mine.loading}</p>;
  if (state.kind === "error") return <p className="field-error">{t.mine.error}</p>;

  return (
    <>
      <p>
        <Link className="button" href={`/${locale}/contact`}>
          {t.mine.newMessage}
        </Link>
      </p>
      {state.messages.length === 0 ? (
        <p className="hint">{t.mine.empty}</p>
      ) : (
        <ul className="ticket-list">
          {state.messages.map((m) => (
            <li key={m.id} className="panel ticket">
              <header className="ticket-head">
                <span className={`ticket-status is-${m.status}`}>{t.mine.statuses[m.status]}</span>
                <span>{t.kinds[m.kind]}</span>
                {m.unread && <span className="badge">{t.mine.newReply}</span>}
              </header>
              <Thread
                locale={locale}
                first={{ author: "user", body: m.body, createdAt: m.createdAt }}
                replies={m.replies}
                labels={{ team: t.mine.team, user: t.mine.you }}
              />
              {m.page && (
                <p className="fine-print">
                  {t.mine.aboutPage}{" "}
                  <a href={m.page} dir="ltr">
                    {decodeURI(m.page)}
                  </a>
                </p>
              )}
              <ReplyForm t={t} id={m.id} closed={m.status === "closed"} onSent={load} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ReplyForm({ t, id, closed, onSent }: { t: Dictionary["contact"]; id: string; closed: boolean; onSent: () => Promise<void> }) {
  const fid = useId();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = new FormData(form).get("body");
    setBusy(true);
    setMessage("");
    const r = await api("/api/account/messages", { method: "POST", body: { id, body } });
    setBusy(false);
    if (r.ok) {
      form.reset();
      await onSent();
    } else setMessage(t.errors[r.error as keyof typeof t.errors] ?? t.errors.server);
  }

  return (
    <form className="ticket-reply" onSubmit={submit}>
      <label htmlFor={`${fid}-body`}>{t.mine.reply}</label>
      <textarea id={`${fid}-body`} name="body" required maxLength={MAX_BODY} rows={3} />
      {closed && <p className="fine-print">{t.mine.reopenNote}</p>}
      {message && (
        <p className="field-error" role="alert">
          {message}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="button" disabled={busy}>
          {t.mine.sendReply}
        </button>
      </div>
    </form>
  );
}
