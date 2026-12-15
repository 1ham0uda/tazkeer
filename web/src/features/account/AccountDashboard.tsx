"use client";

import { AccountSettings } from "./AccountSettings";
import { markAdminBrowser } from "@/features/telemetry/own";
import { VerifyNotice } from "./EmailForms";
import { clearProgress } from "@/features/adhkar/progress";
import { clearTasbih } from "@/features/tasbih/store";
import { clearFasting } from "@/features/fasting/store";
import { forgetListening, sendUnsent } from "@/features/audio/listening";
import { forgetPrayerPrefs } from "@/features/location/usePrayerPrefs";
import { forgetPrivateSettings } from "@/features/sync/settingsStore";
import { clearLocal, flush } from "@/features/tracker/store";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { api, hasAuthHint, type Bookmark, type Me, type Place } from "./client";
import { Icon } from "@/components/Icon";
import { PasswordInput } from "./PasswordInput";

type State =
  | { kind: "loading" }
  | { kind: "signed-out" }
  | { kind: "error" }
  | { kind: "ready"; me: Me; position: (Place & { updatedAt: string }) | null; bookmarks: Bookmark[] };

export function AccountDashboard({ locale, t, surahNames }: { locale: string; t: Dictionary["account"]; surahNames: string[] }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const id = useId();
  const [deleteMessage, setDeleteMessage] = useState("");
  const num = new Intl.NumberFormat(locale);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

  useEffect(() => {
    if (!hasAuthHint()) {
      window.location.replace(`/${locale}/account/login`);
      return;
    }
    (async () => {
      const [me, pos, marks] = await Promise.all([
        api<Me>("/api/auth/me"),
        api<{ position: (Place & { updatedAt: string }) | null }>("/api/quran/position"),
        api<{ bookmarks: Bookmark[] }>("/api/quran/bookmarks"),
      ]);
      if (!me.ok && me.status === 401) {
        window.location.replace(`/${locale}/account/login`);
        setState({ kind: "signed-out" });
        return;
      }
      if (!me.ok || !pos.ok || !marks.ok) return setState({ kind: "error" });
      markAdminBrowser(me.data.admin);
      setState({ kind: "ready", me: me.data, position: pos.data.position, bookmarks: marks.data.bookmarks });
    })();
  }, [locale]);

  const placeText = (p: Place) =>
    t.place
      .replace("{surah}", surahNames[p.surah - 1] ?? num.format(p.surah))
      .replace("{ayah}", num.format(p.ayah))
      .replace("{page}", num.format(p.page));
  const href = (p: Place) => `/${locale}/quran/page/${p.page}#a${p.surah}-${p.ayah}`;

  async function remove(b: Bookmark) {
    if (state.kind !== "ready") return;
    const r = await api("/api/quran/bookmarks", { method: "DELETE", body: { surah: b.surah, ayah: b.ayah } });
    if (r.ok) setState({ ...state, bookmarks: state.bookmarks.filter((x) => x !== b) });
  }

  async function logout() {
    // Save any queued tracker changes to the account, then remove this browser's copy (ADR 0008).
    await flush();
    await sendUnsent();
    await api("/api/auth/logout", { method: "POST", body: {} });
    clearLocal();
    clearProgress();
    clearTasbih();
    clearFasting();
    forgetListening();
    forgetPrayerPrefs();
    forgetPrivateSettings();
    // Full reload so the header drops the signed-in state.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/${locale}`);
  }

  async function deleteAccount(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = new FormData(e.currentTarget).get("password");
    const r = await api("/api/account", { method: "DELETE", body: { password } });
    if (r.ok) {
      clearLocal();
      clearProgress();
      clearTasbih();
      clearFasting();
      forgetListening();
      forgetPrayerPrefs();
      forgetPrivateSettings();
    }
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload resets the header
    if (r.ok) window.location.assign(`/${locale}`);
    else setDeleteMessage(t.errors[r.error as keyof typeof t.errors] ?? t.errors.server);
  }

  if (state.kind === "loading" || state.kind === "signed-out") return <p className="muted">{t.loading}</p>;
  if (state.kind === "error") return <p className="field-error">{t.errors.server}</p>;

  const { me, position, bookmarks } = state;
  return (
    <div className="account-grid">
      <p className="lead">{t.greeting.replace("{name}", me.displayName)}</p>
      {!me.verified && <VerifyNotice locale={locale} t={t} />}

      {me.admin && (
        <section className="panel admin-entry" aria-labelledby={`${id}-admin`}>
          <span className="admin-entry-icon">
            <Icon name="dashboard" size={28} />
          </span>
          <div>
            <h2 id={`${id}-admin`}>{t.adminTitle}</h2>
            <p>{t.adminBody}</p>
          </div>
          <Link className="button" href={`/${locale}/admin`}>
            {t.adminLink} <Icon name="arrow-end" size={18} />
          </Link>
        </section>
      )}

      <section className="panel" aria-labelledby={`${id}-continue`}>
        <h2 id={`${id}-continue`}>{t.continueTitle}</h2>
        {position ? (
          <>
            <p>{placeText(position)}</p>
            <p className="fine-print">{t.savedOn.replace("{date}", date.format(new Date(position.updatedAt)))}</p>
            <Link className="button button-primary" href={href(position)}>
              {t.continueReading}
            </Link>
          </>
        ) : (
          <>
            <p className="muted">{t.noPosition}</p>
            <Link className="button" href={`/${locale}/quran/page/1`}>
              {t.startReading}
            </Link>
          </>
        )}
      </section>

      <section className="panel" aria-labelledby={`${id}-tracker`}>
        <h2 id={`${id}-tracker`}>{t.trackerTitle}</h2>
        <p className="muted">{t.trackerBody}</p>
        <Link className="button" href={`/${locale}/tracker`}>
          {t.trackerLink}
        </Link>
      </section>

      <section className="panel" aria-labelledby={`${id}-messages`}>
        <h2 id={`${id}-messages`}>{t.messagesTitle}</h2>
        <p className="muted">{t.messagesBody}</p>
        {me.unreadReplies > 0 && <p className="badge">{t.unreadReplies.replace("{n}", num.format(me.unreadReplies))}</p>}
        <Link className="button" href={`/${locale}/account/messages`}>
          {t.messagesLink}
        </Link>
      </section>

      <section className="panel" aria-labelledby={`${id}-marks`}>
        <h2 id={`${id}-marks`}>{t.bookmarksTitle}</h2>
        {bookmarks.length === 0 ? (
          <p className="muted">{t.noBookmarks}</p>
        ) : (
          <ul className="bookmark-list">
            {bookmarks.map((b) => (
              <li key={`${b.surah}:${b.ayah}`}>
                <Link href={href(b)}>{placeText(b)}</Link>
                <button type="button" className="link-button" onClick={() => remove(b)}>
                  {t.remove}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel" aria-labelledby={`${id}-me`}>
        <h2 id={`${id}-me`}>{t.accountTitle}</h2>
        <p>
          {me.displayName} · <span dir="ltr">{me.email}</span>
        </p>
        <button type="button" className="button" onClick={logout}>
          {t.logOut}
        </button>
        <details className="settings-zone">
          <summary>{t.settingsTitle}</summary>
          <AccountSettings t={t} name={me.displayName} reminders={me.reminders} onName={(displayName) => setState({ ...state, me: { ...me, displayName } })} />
        </details>
        <details className="danger-zone">
          <summary>{t.deleteTitle}</summary>
          <p className="fine-print">{t.deleteExplain}</p>
          <form onSubmit={deleteAccount}>
            <div className="field">
              <label htmlFor={`${id}-pw`}>{t.password}</label>
              <PasswordInput t={t} id={`${id}-pw`} name="password" autoComplete="current-password" required />
            </div>
            {deleteMessage && (
              <p className="field-error" role="alert">
                {deleteMessage}
              </p>
            )}
            <div className="form-actions">
              <button type="submit" className="button button-danger">
                {t.deleteButton}
              </button>
            </div>
          </form>
        </details>
      </section>
    </div>
  );
}
