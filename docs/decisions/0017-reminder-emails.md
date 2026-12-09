# 0017 — Reminder emails

- Status: Approved by the project owner (9 December 2026: "اعمل ايميلات التذكير دي بشكل ذكي … لو الشخص فضل فترة ما يسجلش اي حالات صلاة جديدة … لو هو عامل ختمة جديدة ومحدد عدد ورد في اليوم وضيع يوم").
- Date: 2026-12-09
- Builds on: ADR 0008 (tracker), ADR 0014 (account email through Brevo), ADR 0015 (everything follows the account).

## Context

The owner asked for occasional reminder emails based on the tracker: when someone who used to record prayers stops for a while, and when a day of a khatma reading plan is missed. AGENTS.md §5 says religious activity must not be profiled, and §8 rules out guilt, fear, shame and streak pressure. The tracker record is already stored in the account (ADR 0008), so the server can check it without collecting anything new.

## Decision

- Two rules, in `web/src/features/reminders/rules.ts` (pure, tested):
  - **Khatma plan day missed:** a plan is running, nothing was read yesterday and nothing yet today. The email gives today's new portion (the rest spread over the days left), never a backlog. At most one every 3 days.
  - **Prayer recording paused:** prayers were recorded on at least 5 days in the 30 days before the last record, and the last record was 3–14 days ago. One email per gap; after 14 days the person is left alone.
- Pacing: only between 10:00 and 21:00 in the time zone of the account's prayer location (UTC if none), and no reminder of any kind within 2 days of the previous one.
- Only to confirmed addresses. On by default; turned off in account settings, from the link in every email (`/{locale}/account/reminders#t=…`, token after `#`), or by the mail app's one-click unsubscribe (`List-Unsubscribe`, `List-Unsubscribe-Post`, RFC 8058).
- The language is the one used at the last sign-in (`users.locale`).
- `reminder_log` keeps only the kind, a short reference (`k<n>:<date>` or the last prayer date) and the send date, so the same reminder is never sent twice. The row is written before sending. Deleted with the account.
- An hourly pass runs inside the web server (`src/instrumentation.ts` calls `/api/reminders/run` in the same process with a key that exists only in memory; a Postgres advisory lock prevents overlap). `TAZKEER_REMINDERS=off` stops it.
- Wording is gentle and quotes no religious text. Emails use the same designed layout as the account emails (`features/email/layout.ts`).

## Consequences

- Brevo receives the reminder text, which includes the person's name and the number of days or pages mentioned. The tracker record itself is not sent. The privacy page says so.
- More rules (for example adhkar) can be added in `rules.ts` with the same pacing; each needs owner approval.
