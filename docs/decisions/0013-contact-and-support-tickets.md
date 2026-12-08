# 0013 — Contact form and support tickets

- Status: Approved by the project owner for the web client (9 December 2026, "اه" to the proposal in chat). Privacy wording still needs the privacy review listed in AGENTS.md §5.
- Date: 2026-12-09

## Context

Review notes on adhkar, hadith, names and the translation say "if you find a mistake, write to us", but the site had no way to do that. Email sending is deferred by the owner, so replies cannot be mailed automatically yet.

## Decision

- `/[locale]/contact`: one form — type (content mistake, site problem, suggestion, question, other), message (≤ 5,000 characters), the page it is about (same-site path only), and optional name and email. Signed-in visitors are linked to their account instead of giving an email.
- Every review note gets a "Report a mistake" link that opens the form with the type and page filled in.
- Tickets live in the account database (`contact_messages`, `contact_replies`, migration `005_contact`). Status: new → open → closed. A closed ticket is deleted 365 days after closing; tickets of a deleted account are deleted with it.
- Signed-in senders read replies and answer under `/[locale]/account/messages`; the account page shows a count of new replies. Senders without an account are answered by hand by email (a `mailto:` button on the admin page) until an email service exists.
- `/[locale]/admin` is the inbox. Administrators are named by email in the server secret `TAZKEER_ADMIN_EMAILS` (comma-separated), not in the repository. Everyone else gets the normal 404 page and API 404s.
- Not stored: IP address, user agent, referrer. The IP is used only for the in-memory rate limit (5 messages an hour per IP or account, swept within about an hour). A hidden honeypot field drops simple bots; new messages are refused past 2,000 unanswered ones.
- Messages are shown as plain text (`white-space: pre-wrap`), never as HTML.

## Consequences

- The privacy page lists what a message stores and how long.
- The mobile app can use the same API later; the admin page stays web-only.
- When an email service is approved, team replies to email-only senders can be sent from the admin page instead of by hand.
