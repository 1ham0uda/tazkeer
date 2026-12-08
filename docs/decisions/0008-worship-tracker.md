# ADR 0008 — Personal tracker for prayers, Quran reading, adhkar and hadith

**Status:** Proposed (requested by the owner on 8 December 2026). The implementation follows this proposal; the owner can change it.

## Requirement from the owner

A "Tracker" section where the user:

- ticks each prayer after praying it, per day;
- sees where they are in the Quran and what percentage they have completed;
- ticks hadith they have read and adhkar they completed each day (morning, evening);
- sees their records per week and per month, and compares them with the previous period.

The tracker should be the base for the hadith and adhkar content added later.

## Constraints that apply

- AGENTS.md §5, docs/01 §"Privacy by default", docs/05: prayer history, reading history and adhkar completion are **not sent to the server by default**. They may be uploaded only with explicit user opt-in.
- AGENTS.md §8, docs/01 §"No dark patterns", docs/02: **no guilt, shame, fear or manipulative streaks**.
- Accounts stay optional (ADR 0007).

## Decision proposed

1. **Local first.** Tracker records live in the browser's `localStorage` (`tazkeer-tracker-v1`) and work without an account.
2. **Sync is opt-in, per browser.** A signed-in user can choose "Sync with my account". That uploads that browser's records, and from then on the account copy is the source of truth for that browser. Changes made offline are queued and sent later. Turning sync off gives two choices: delete the account copy, or keep it. Account deletion removes it too.
3. **One contract for web and mobile** (`web/src/features/tracker/definitions.ts`). An entry is `{kind, ref, period, on}`, and its key is `kind|ref|period`. Entries hold IDs and dates only, never religious text.

   | kind | ref | period |
   |---|---|---|
   | `prayer` | fajr, dhuhr, asr, maghrib, isha | the day (YYYY-MM-DD) |
   | `adhkar` | morning, evening (more IDs when the adhkar section is added) | the day |
   | `quran_page` | Madani page 1–604 | `k<n>`, the n-th complete reading (khatma) |
   | `khatma` | `start` | `k<n>`, when reading n was started |
   | `hadith` | stable content ID of the future hadith release | empty: read once |

4. **Server:** table `tracker_entries` (migration `002_tracker`), API `GET/POST/DELETE /api/tracker`. Writes are batched (at most 1,000 operations) and capped at 50,000 entries per user. Every entry is validated against the same contract.
5. **Presentation without pressure:**
   - Counts show what the user recorded, next to the previous period, with no red marks, no streak counters and no "missed" wording.
   - A line states that the numbers are a reminder for the user, not a judgement of their worship.
   - Prayers can be ticked only once their time has begun (on the prayer times page). They can also be ticked for past days, to fill in what was not recorded.
6. **Quran progress** counts pages ticked with "I read this page" under each Mushaf page in the current reading. Starting a new reading keeps the old pages in the history. The last reading place is also kept in the browser, so it works without an account.

## Not decided here

- Which adhkar and hadith IDs exist. They come with the content releases, after rights and scholarly review.
- Mobile reminders (native app) and any web notifications.
- Export or download of tracker data (proposed for later).

## Update, 8 December 2026: the record follows the account (owner decision)

The project owner decided that the tracker belongs to the account, with no sync switch and no backup file:

- **Signed out:** entries stay in this browser only. Every change is queued.
- **Signed in:** on every page load (`TrackerSync` in the layout), the queue is sent to the account, then the account copy replaces the browser's. Records made before logging in are therefore added to the account, and the same record appears on every web browser and later in the mobile app.
- **A different account signs in on the same browser:** the browser stores which account its copy came from (`owner`). If a different account signs in, that copy is discarded, not merged.
- **Log out:** pending changes are saved first, then the browser copy is cleared. Deleting the account also clears it.
- **Removed:** the "sync with my account" and "stop syncing" controls, and the backup download/restore. `DELETE /api/tracker` stays for the mobile app and support.
- **Default rule:** AGENTS.md §5 says worship activity is not sent to the server by default. That still holds for visitors without an account. Logging in is now the user's choice to keep the record on the server, and the privacy page says so.

Content sections:

- **Adhkar refs:** `morning`, `evening`, `waking`, `sleep`, and `after_<prayer>` for each obligatory prayer. Finishing every item on a chapter page records that ref for the day: the morning and evening pages, chapter 1 (waking), 28 (sleep), and 25 (after the prayer, with the prayer chosen on the page). Per-item tap counts are not tracker entries. They stay in the browser (`tazkeer-adhkar-progress-v1`) and reset daily.
- **Hadith:** the "read" toggle records `hadith|<book>:<number>|`, where the number is the edition's own (ADR 0009).

## Update, 8 December 2026: khatma plans and fasting

- **Khatma plans:** `khatma|plan-<days>|k<n>`, with 1 to 365 days. The latest plan for the current khatma counts. Today's portion is the pages left at the start of today, divided by the days left. A missed day just spreads the rest again, with no penalty wording.
- **Fasting:** a new kind, `fast`, with ref `ramadan`, `qada` or `voluntary`, recorded per day. Migration `004_fasting` widens the database check. The Ramadan mark is offered only on Umm al-Qura Ramadan days.
- **Qada count:** the number of days the user enters is the per-user document `fasting` (ADR 0010). Qada fasts marked on or after the day it was set count towards it.

