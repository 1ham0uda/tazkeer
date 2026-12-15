"use client";

import { useEffect, useId, useState } from "react";
import { api } from "@/features/account/client";
import type { Dictionary } from "@/i18n/dictionaries";
import type { AdminSettings } from "@/server/admin-settings";
import { ConfirmButton } from "./AdminControls";
import { MAX_ANNOUNCEMENT, shownAnnouncement } from "./announcement";

type T = Dictionary["admin"]["owner"];

/** The announcement and the owner's e-mails (ADR 0026), both kept in one settings answer. */
export function OwnerPanels({ t }: { t: T }) {
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    void api<AdminSettings>("/api/admin/settings").then((r) => (r.ok ? setSettings(r.data) : setFailed(true)));
  }, []);

  if (!settings) return <p className={failed ? "field-error" : "hint"}>{failed ? t.loadError : t.loading}</p>;
  return (
    <>
      <AnnouncementPanel key={settings.announcement?.id ?? "none"} settings={settings} setSettings={setSettings} t={t} />
      <MailPanel settings={settings} setSettings={setSettings} t={t} />
    </>
  );
}

type Panel = { settings: AdminSettings; setSettings: (s: AdminSettings) => void; t: T };

function AnnouncementPanel({ settings, setSettings, t }: Panel) {
  const now = settings.announcement;
  const id = useId();
  const [f, setF] = useState({ ar: now?.ar ?? "", en: now?.en ?? "", href: now?.href ?? "", until: now?.until ?? "" });
  const [error, setError] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const live = now && (shownAnnouncement(now, "ar") ?? shownAnnouncement(now, "en"));

  async function send(method: "PUT" | "DELETE") {
    setError("");
    const r = await api<AdminSettings>("/api/admin/settings", { method, body: method === "PUT" ? f : undefined });
    if (r.ok) setSettings(r.data);
    else setError((t.errors as Record<string, string>)[r.error] ?? t.saveError);
  }

  return (
    <div className="panel">
      <h3>{t.announcementTitle}</h3>
      <p className="muted">{t.announcementHint}</p>
      <p>
        <strong>{live ? t.announcementOn : now ? t.announcementEnded : t.announcementOff}</strong>
      </p>
      <div className="admin-form">
        <label htmlFor={`${id}-ar`}>{t.textAr}</label>
        <textarea id={`${id}-ar`} dir="rtl" rows={2} maxLength={MAX_ANNOUNCEMENT} value={f.ar} onChange={set("ar")} />
        <label htmlFor={`${id}-en`}>{t.textEn}</label>
        <textarea id={`${id}-en`} dir="ltr" rows={2} maxLength={MAX_ANNOUNCEMENT} value={f.en} onChange={set("en")} />
        <label htmlFor={`${id}-href`}>{t.href}</label>
        <input id={`${id}-href`} type="text" dir="ltr" placeholder="/quran" value={f.href} onChange={set("href")} />
        <label htmlFor={`${id}-until`}>{t.until}</label>
        <input id={`${id}-until`} type="date" value={f.until} onChange={set("until")} />
      </div>
      {(f.ar || f.en) && (
        <>
          <p className="muted fine">{t.preview}</p>
          {f.ar && (
            <p className="announcement is-preview" dir="rtl">
              {f.ar}
            </p>
          )}
          {f.en && (
            <p className="announcement is-preview" dir="ltr">
              {f.en}
            </p>
          )}
        </>
      )}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="admin-actions">
        <ConfirmButton className="button button-primary" label={now ? t.republish : t.publish} confirm={t.confirmPublish} onConfirm={() => send("PUT")} />
        {now && <ConfirmButton className="button" label={t.takeDown} confirm={t.confirm} onConfirm={() => send("DELETE")} />}
      </div>
    </div>
  );
}

function MailPanel({ settings, setSettings, t }: Panel) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function toggle(key: "alerts" | "weekly") {
    setMessage(null);
    const r = await api<AdminSettings>("/api/admin/settings", { method: "PATCH", body: { key, value: !settings[key] } });
    if (r.ok) setSettings(r.data);
    else setMessage({ ok: false, text: t.saveError });
  }
  async function test(kind: "alerts" | "weekly") {
    setMessage(null);
    const r = await api("/api/admin/settings", { method: "POST", body: { test: kind } });
    setMessage(r.ok ? { ok: true, text: t.testSent } : { ok: false, text: t.testFailed });
  }

  return (
    <div className="panel">
      <h3>{t.mailTitle}</h3>
      <p className="muted">{t.mailHint}</p>
      <ul className="admin-mails">
        {(["alerts", "weekly"] as const).map((k) => (
          <li key={k}>
            <div>
              <strong>{t.mails[k].title}</strong> <span className={settings[k] ? "state-tag is-ok" : "state-tag is-off"}>{settings[k] ? t.on : t.off}</span>
              <p className="muted fine">{t.mails[k].about}</p>
            </div>
            <div className="admin-actions">
              <ConfirmButton label={t.test} confirm="" skip onConfirm={() => test(k)} />
              <ConfirmButton label={settings[k] ? t.turnOff : t.turnOn} confirm={t.confirm} skip={!settings[k]} onConfirm={() => toggle(k)} />
            </div>
          </li>
        ))}
      </ul>
      {message && (
        <p className={message.ok ? "hint" : "field-error"} role="status">
          {message.text}
        </p>
      )}
    </div>
  );
}
