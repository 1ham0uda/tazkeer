# Web content phases plan: adhkar, hadith, Names of Allah, tracker

**Status:** Approved by the owner on 8 December 2026, with the step 0 choices as listed (recorded in ADR 0009). In progress.

**Scope note:** The web version does not need offline support (no PWA, service worker or offline caching). This is the owner's decision of 8 December 2026. Offline-first applies to the mobile app only.

## Progress (9 December 2026)

| Phase | State |
|---|---|
| 0. Owner decisions | Approved; recorded in ADR 0009 |
| 1. Content export | Done: `scripts/export_web_sections.py` |
| 2. Adhkar | Live. Morning and evening have separate pages; waking, sleep and after-prayer (per prayer) are tracked |
| 3. Hadith | Live: browse, "read" marks, go to number, search |
| 4. Names of Allah | Live |
| 5. Tracker | Live. Rebuilt page; the record follows the account (ADR 0008 update) |
| 6. Remaining web items | Hijri calendar and CSP live. Off-server backups and email (password reset, sign-up verification, reminders) are left for last, by owner choice |
| 7. Owner additions | Live: adhkar counts and tasbih saved to the account (ADR 0010); upcoming seasonal dates; tafsir al-Muyassar and the English translation (ADR 0011); account settings; terms page; Quran search; khatma plans; fasting and qada |
| 8. Accessibility pass | Automated check of 24 pages: every control named, every input labelled, no duplicate IDs, one h1, lang and dir set. Text contrast is at least 4.5:1, except the accent on dark surfaces (4.4:1), which is used only for large text and icons |
| 9. Recitation audio | Built (ADR 0012): six reciters, one file per ayah, copied to the server. A listening section (by reciter, by surah, surah with its text). Playback in the Mushaf: from any ayah, whole surah or page, highlighting and page turning, repeating an ayah or a passage, speed. A player bar that keeps playing across pages. Runbook for adding reciters: `docs/recitations/README.md` |
| 10. Owner requests, 9 December | Prayer times and Qibla follow a GPS location to a new city; all religious content sources on the credits page; a local Hijri date adjustment (±2 days) applied site-wide; one search across the Quran, hadith, adhkar and Names of Allah; contact form and support tickets with an admin inbox (ADR 0013), with a "report a mistake" link on every review note; listening time by reciter and surah in the tracker (kept in the browser only) |
| 11. Account email | Email confirmation and password reset through Brevo from no-reply@tazkeer.app (ADR 0014) |
| 12. Everything follows the account | Prayer location (rounded to ~1 km) and choices, display and player settings, and listening time are kept in the account for signed-in users (ADR 0015) |
| 13. Search indexing | Open to search engines with a sitemap; registered and verified in Google Search Console, sitemap submitted (ADR 0016) |
| 14. Reminder emails | Gentle emails when a khatma plan day is missed or prayer recording pauses after a habit; at most one every two days, local daytime only, off in settings or one click (ADR 0017) |
| Planned, waiting for an approved source | Prayer and wudu guides; children's mode. Each needs a source cleared for rights and scholarly review before work starts |
| Later | Off-server backups (after the mobile app); more reciters once the server has more storage; mosque locations and zakat calculator (not now, owner decision 9 December 2026); a permanent Brevo key |

## Where we were before this plan

Live on tazkeer.app (commit `3e0b9e4`):

- Prayer times, with a live countdown and prayer ticks.
- Qibla.
- The Quran by surah and by page (604 pages), with text sizes, bookmarks and last place.
- Accounts: sign-up, login, dashboard and account deletion.
- The tracker: prayers, Quran pages and khatma, and the foundation for adhkar and hadith. It works locally by default, with optional sync to the account.
- Daily database backups, with a tested restore.

Not on the site yet: adhkar, hadith and Names of Allah. Their data is imported into the local development database only (ADR 0002). ADR 0003 records the owner's override for publishing them. It is not a rights clearance, and scholarly review has not started.

## Step 0: owner decisions (before work starts)

1. **Publication decision:** a written decision (new ADR) to publish adhkar, hadith and Names of Allah on the public site, like ADR 0006 for the Quran.
2. **Review note:** a short note in each section naming the source and saying that scholarly review is pending. Recommended.
3. **English translation:** the translator of the hadith and *Hisn al-Muslim* translations is unknown. Either show the translation labelled "translator not identified", or show the Arabic only in the English UI.
4. **Hadith numbers:** the numbers are sequential within this edition, not the standard reference numbering. They will be labelled "number in this edition".
5. **No gradings:** the dataset has no grading fields, so no grade will be shown. No grade will be inferred.
6. **Search indexing** stays off.

## Phase 1: content export

- Extend `scripts/export_web_content.py` to export adhkar, hadith and Names of Allah.
- Compare every text byte for byte with the raw source. On any mismatch, nothing is written.
- Give every item a stable ID, shared by web, mobile and the tracker:
  - `hisn:<ID>` for adhkar;
  - `<book>:<id>` for hadith;
  - `name:<n>` for Names of Allah.
- The deploy script admits only the content folders the owner has approved.

## Phase 2: adhkar (*Hisn al-Muslim*, 132 chapters)

- An index of all chapters, with morning/evening, after-prayer and sleep first.
- A tap counter on each item, using the source `REPEAT` count, with a reset.
- Finishing the morning or evening adhkar marks the tracker. The user can also mark it by hand.
- After each prayer, the prayer-times page links to the after-prayer adhkar.
- Morning and evening are one chapter in the source. The user tells them apart by time of day or by choosing.
- The source `AUDIO` field is not used, because audio rights are separate.

## Phase 3: hadith (Kutub al-Sittah, 34,178 hadiths)

- Browse by book, then chapter. Large chapters are split into pages.
- Each hadith has a "read" toggle for the tracker, a stable link, and copy with source.
- Each book page shows the share of hadiths read in that book.
- Search comes after browsing, as its own step. Its index is kept separate from the canonical text, and search queries are not logged.

## Phase 4: Names of Allah (99 names)

- An index of the names, and a page per name: meaning, explanation, evidence and references.
- Quranic evidence is shown from the Tanzil edition, never from the book's JSON, and links to the ayah in the reader.

## Phase 5: tracker redesign

- **Today:** prayers, morning/evening adhkar, Quran pages, hadiths read.
- **Week and month:** drawn charts and a comparison with the previous period.
- **Progress:** khatma percentage and progress per hadith book.
- **Export and import** of the user's own data.
- No streaks or guilt messages (AGENTS.md §8).
- Any new tracker kind (for example after-prayer adhkar) is added to the shared contract and recorded in ADR 0008.

## Phase 6: remaining web items

- A Hijri calendar page.
- A Content Security Policy.
- Off-server backups. The owner must choose a destination.
- Password reset and email verification. The owner must choose an email service.

**Since done by owner decision:** tafsir and the English translation (ADR 0011), recitation audio (ADR 0012).

**Still not possible without a decision or a source:**

- a zakat calculator, which needs a methodology reviewed by the scholarly reviewer;
- prayer guides and a children's mode, which need a cleared content source;
- mosque locations (paused by the owner).

## How each phase is done

1. Implement, test, and review the pages in Arabic and English and on a phone.
2. Commit, push and deploy with `scripts/deploy-web.sh`, then check the result on tazkeer.app.
3. Report what was done and what is still open.

A phase starts only once the one before it is live.
