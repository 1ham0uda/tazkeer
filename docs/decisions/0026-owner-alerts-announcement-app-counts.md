# 0026 — Owner alerts, weekly report, announcement and app counts

- **Status:** Approved by the project owner (15 December 2026: «اعمل ال ٥ حاجات»)
- **Date:** 15 December 2026

## Decision

1. **Fault e-mails** to `TAZKEER_ADMIN_EMAILS`, through Brevo (ADR 0014).
   - Inside the site: every 15 minutes the checks of the admin page run. A section that is down, or a disk 90% full, is e-mailed after a second look 45 seconds later, again after a day if it is still there, and once when it is over. A slow page is not e-mailed, and nothing is sent in maintenance mode.
   - Outside the site: `web/deploy/watchdog.sh` runs from the server's crontab every 5 minutes and e-mails when the whole site does not answer twice in a row. If the server itself is off, nothing on it can send; only an outside monitoring service could.
2. **Weekly report**, Sunday from 9:00 Cairo time, for the seven full days before: visits, accounts, most used sections, plays, faults, unread messages, disk.
3. **Announcement**: a bar above every page of the website, in one or both languages, with an optional link and last day. Visitors can close it; the choice stays in their browser. The owner writes the text, and the rules of AGENTS.md §3 apply to it.
4. **App counts**: the app sends the name of the section opened and the throwaway number of ADR 0025, without the account. Never the page, surah, hadith or any worship record, and nothing while offline. On by default, with a switch in Settings. The server keeps only the section even if more were sent.
5. Both kinds of e-mail have a switch and a "send me a sample" button on the admin page. Every change goes to the action log.

## Consequences

- The app is no longer "no analytics": the privacy page, the store listings and the privacy answers in `docs/store/` say what is counted. App Store: *Product interaction*, not linked, analytics. Google Play: *App interactions*, optional, analytics.
- The counts come from the app version that contains this; older builds send nothing.
- Migration `011_owner_tools` adds `admin_settings`, `admin_notices` and a `client` column to the page counters.
