# 0025 — Usage measurement for the admin dashboard, and its privacy limits

- **Status:** Approved by the project owner (14 December 2026, instruction: «ابدأ» — start). The privacy-page wording added with it stays a draft until the owner reviews it before the site is promoted.
- **Date:** 14 December 2026

## Requirement from the owner

A comprehensive admin page, not only the message inbox: how many users are active right now, how many accounts exist, what the server is doing (operations and resource use), which pages carry the most traffic, what is currently broken (for example the reading or listening pages), what people listen to, and reports and analytics overall, so the product can be improved with evidence. Full management controls for the system.

## Decision

### What is measured (all first-party, inside this app — no third-party analytics)

1. **Page views**, counted per hour, per normalised path, per locale. The path is normalised before storage: locale prefix moved to its own column, numeric segments become `:n`. No query strings are stored (search queries are never stored as text).
2. **API calls**, counted per hour, per normalised route, per HTTP status, with total and max duration in milliseconds.
3. **Errors**, counted per UTC day, per path, per kind (`server` from `onRequestError` and caught route handlers, `client` from a browser beacon), with the message truncated to 300 characters and de-duplicated into a running count.
4. **People online now**: each open page makes up a random number in its own memory and sends it with its path on each page view and every 45 seconds while visible. The server keeps it in memory only, forgets it 100 seconds after the last signal, and never writes it to the database, a log, a cookie or device storage. It counts open tabs, so one person with two tabs counts twice. (The first version counted requests and labelled them "active now"; corrected 15 December 2026.)
5. **Operational numbers** read on demand for the admin page: process uptime, processor share and memory, the whole server's load, memory and disk, database size, sums for today (page views, API calls, errors, signups, listening seconds), totals (registered users, live sessions, unread messages).

### How it is collected

- A small client `Beacon` in the locale layout POSTs `{ path, locale }` (and browser error messages) to `POST /api/telemetry`. Only the path and locale are sent.
- The route wrappers `withUser`, `withErrors`, `withAdmin` and `withTrack` time each API request and record route, status and duration.
- `onRequestError` in `instrumentation.ts` records server errors.
- Counters are aggregated in memory and flushed to PostgreSQL every 10 seconds with `insert … on conflict … do update set x = x + excluded.x`. Nothing is written per request.
- The counters live in the Node process: they are per-instance and reset on restart (flushed first). Good enough for one `next start` instance; revisit if the site ever runs several instances.

### What is never stored

- No IP address, no user agent, no referrer, no cookies beyond the existing session, no device identifiers. The throwaway tab number above is held in memory only and never stored.
- No raw search queries, no reading/listening history per person, no coordinates, no religious-activity profile. Per-person data stays in the account tables it already lives in and is never joined to these counters (AGENTS.md §5 and §8).
- The beacon carries no authentication; the counters cannot be tied to an account.

### Retention

- Hourly page/API rows and error rows: **90 days**, then the hourly page rows are rolled up into `page_views_daily` (kept **2 years**) in the same transaction and deleted; API and error rows are deleted (operations questions are recent-window questions).
- The purge runs inside the app process, hourly-to-6-hourly, same pattern as the reminder pass.

### Where it is shown

- `/admin` gains a "live status" section (polled every 15 seconds) above the inbox, behind the existing `TAZKEER_ADMIN_EMAILS` check and `noindex`. Reports and controls follow in later phases of the admin plan.

### Toggles

- `TAZKEER_TELEMETRY=off` disables everything; `=on` forces it outside production. Default: on in production, off in development (same convention as `TAZKEER_REMINDERS`).

## Privacy consequences

- This is website-analytics-shaped data collection, so `AGENTS.md` §5 requires a documented purpose, minimisation, retention and privacy review: purpose = find broken pages and understand which features are used; minimisation = counts only, no identifiers; retention = as above; review = this ADR plus the owner's review of the privacy page.
- The privacy page sentence "لا نستخدم أدوات تحليلات ولا إعلانات ولا ملفات تتبّع" is now imprecise: no external analytics tool and no tracking file is used, but internal counting exists. A new "قياس الاستخدام" section was added (ar/en) stating exactly what is counted and what is not. **The owner must review this wording before the site is promoted.**
- The admin dashboard itself becomes a place where aggregated usage is visible; access stays limited to the admin e-mail list, and every admin route already returns 404 to everyone else.

## Alternatives considered

- **Third-party analytics (GA, Plausible, etc.):** rejected by AGENTS.md §5 (project controls its own backend; no third-party default dependencies) and by the privacy claim.
- **Raw request log table with IP/UA:** rejected — it is exactly the data AGENTS.md forbids keeping.
- **OpenTelemetry + Prometheus + Grafana:** powerful but three new services on a VPS already ~80% full; revisit only with a concrete requirement and owner approval (AGENTS.md §5).

## Addendum, 14 December 2026 — the report set and the 404 mark

The owner approved continuing with the reports phase («تابع») for the same admin page, under the rules above:

1. **Reports served by `GET /api/admin/reports`** (admins only, 404 otherwise): `pages` (top paths with the ar/en split), `trend` (views per UTC day), `api` (calls, average duration, error share per route), `errors` (top de-duplicated server/client messages), `features` (views rolled up per feature section), `listening` (below). Ranges: 7, 30 or 90 days. Admin pages and our own `/api/admin/*` and `/api/telemetry` endpoints are excluded so the reports describe visitors, not administrators.
2. **Broken pages are marked as errors:** the 404 page sends `page not found (404)` with the path through the same beacon, so dead links appear in the errors report instead of silently counting as page views.
3. **Listening reports aggregate `listening_time`** (total minutes, number of listening accounts, top reciters, top surahs). This is the first report derived from per-account worship data: it returns sums and counts only — never a user id, a day-by-day series per person, or any join with the usage counters — and it exists only on the admin page. The owner asked for it explicitly in the admin-dashboard plan; it stays within AGENTS.md §8 (no profiling of individuals, no guilt-driven mechanics).
4. **Growth and account reports** (`signups`, `accounts`, `tracker`, `messages`, owner instruction «ابدأ», 14 December 2026): signups and new sessions per UTC day with totals (registered, verified, password-reset requests); an account snapshot (totals, verified share, signed-in within 30 days, live sessions, reminder on/off, Arabic/English split); tracker entries by kind with the number of accounts behind each count; and contact-message totals by status and kind with the average time to close. Every number is an aggregate count or a share — no e-mail address, no user id and no per-person series leaves these queries, and they are served only by `/api/admin/reports` to the admin e-mail list.

## Addendum, 14 December 2026 — controls (owner instruction «كمل»)

The owner approved the controls phase for the same admin page: feature switches, a maintenance gate, account actions and an audit log.

1. **Switches live in `site_flags`** (migration `010_controls`), one row per changed value, merged over the defaults in `features/admin/flags.ts` (pure and unit-tested): `maintenance` plus eleven feature flags (`prayer`, `qibla`, `quran`, `listen`, `adhkar`, `hadith`, `names`, `tasbih`, `tracker`, `search`, `reminders`). Readers go through a 10-second in-process cache; if the database does not answer within 2 seconds the flags **fail open** to the defaults, because a broken connection must not take the site down. Each process (the page/API server and the proxy) holds its own cache, so a change is visible everywhere within at most one cache window — verified end to end on a local database: a switched-off feature returned 404 on its page and its API, the link left the navigation, maintenance returned 503 everywhere except the admin page, and all of it reversed within the same window. Switching a feature off also removes its card from the home page and the audio dock from the layout, through the same `widgetEnabled` rule (pure and unit-tested).
2. **Enforcement points:** the Next.js Proxy (Node runtime) checks every *page* request and answers 503 for maintenance or 404 for a switched-off feature — the same status a missing path gets, so nothing reveals internal state; `withErrors`/`withUser` do the same for *API* paths, because the proxy matcher does not cover `/api/`. Maintenance keeps only `/admin`, `/api/admin/*`, `/api/auth/logout` and `/api/telemetry` reachable. The navigation drops links to switched-off features on dynamically rendered pages; a pre-rendered page keeps its link until the next build, but the destination is blocked from the first second. The home widgets follow the same rule, because that page is pre-rendered: building against a live database with `quran` off left the card and both of its links out of the pre-rendered `/ar`, and both returned after the flag was cleared. The audio dock is gated by the same rule in the layout; that absence is not observable in static HTML, because the dock only renders during playback.
3. **Accounts:** `users.disabled_at` disables an account — every session is deleted immediately, new sign-ins are refused with `account_disabled` (only after the password checks, so the response never confirms that an address exists), and `currentUser` returns null. Disabling yourself or an address in `TAZKEER_ADMIN_EMAILS` is refused, so the site can always be reopened. `logout` ends the sessions without disabling the account.
4. **Audit log:** `audit_log` records actor, action, target and detail for every switch change and account action (last 50 shown on the admin page). Free text is length-capped and a failed insert never fails the action.
5. **E-mail addresses in the admin page:** the reports never return one; the account table does, because managing an account without seeing its address is impossible. Both are reachable only by `TAZKEER_ADMIN_EMAILS`, and the page stays `noindex`.


## Correction, 15 December 2026 (owner request to review and repair the admin page)

The first release was published with faults the owner reported. Found and repaired, then exercised on a production build with a real database:

- Changing report drew the new report with the previous one's data, which crashed the page. Each answer now carries the question it belongs to.
- The daily-trend and signups reports never ran: `day` was used as a column alias without `as`, a syntax error in PostgreSQL.
- The switches panel misread the API answer, so every section looked switched off, and one press on "maintenance" would have closed the site. The state is now written in words, and closing the site, switching a section off, disabling an account or signing it out needs a second press.
- "Active now" counted requests, not people (see point 4).
- The beacon's limit of 120 signals a minute for the whole site would have lost counts; it is now 3,000.
- Counters live on `globalThis`, so every server bundle reads the same ones.

Added because the original request asked for them: server consumption, a "what is working" check that opens one real page of each section plus a recitation file and the database (`GET /api/admin/health`), sections nobody opened (shown with zero), plays per reciter for all visitors (from the API counters), and tabs instead of one long page.

The city and country prayer-time pages published the same day were not wanted by the owner and answered 404 in production; they were reverted. Only the sitemap fix for `/adhkar/27` was kept.

The privacy page now describes the throwaway number and the plays count.

## Addition, 15 December 2026 — who is left out of the visits (owner approved)

- **Administrators:** a browser that has opened the admin page, or the account page of an administrator, remembers it in its own storage and sends no visits while signed in. The server does not look at any account to decide.
- **Search engines and automated browsers:** recognised by the request's browser name, which is read and discarded, never stored.
- Their errors still count, because a fault is a fault whoever meets it. Visits recorded before this change were not removed: they cannot be told apart.
- Recitation plays are counted from server requests and still include administrators.
