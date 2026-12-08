# ADR 0007 — User accounts, sync of reading places, and where they run

**Status:** Proposed (requested by the owner on 8 December 2026: “a user account for everyone, email and password, sign-up, login and logout”). The implementation follows this proposal; the owner can change it.

## Requirement from the owner

Every user can create an account with email and password, log in and out, and keep their own reading position, Quran bookmarks, and later hadith progress and a prayer tracker.

## Decision proposed

1. **Accounts are optional.** Prayer times, Qibla and reading work without an account. Without an account nothing about the user is sent to the server.
2. **Runs inside the Next.js app** (route handlers under `/api/...`) as a modular monolith, with its own PostgreSQL 17 container (`tazkeer-db`) on the project VPS, not exposed to the network. The proposed NestJS backend (docs/05) is not created yet; these handlers can move there later behind the same JSON contract, which the mobile app can also use.
3. **No third-party auth or email service.** Passwords are hashed with scrypt (Node.js built-in, per-user salt). Sessions are random 256-bit tokens in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie; only the token's SHA-256 is stored. Mutating requests must come from the site's own origin.
4. **Data kept (minimal):** email, display name, password hash, account dates; Quran bookmarks and last reading place. No IP addresses or user agents are stored (the login and sign-up rate limiter keeps IP addresses in memory for at most one hour), and no analytics or reading history beyond what the user saves. The user can delete the account and all its data from the account page.
5. **Not yet available:** email verification and password reset (they need an email-sending service, which needs a separate decision); login rate limits are per server process.

## Privacy and operations

- Reading places and bookmarks are religious-activity data. They are stored only for logged-in users, only to show them back to that user, and never used for analytics or shared.
- The privacy page describes exactly this. It needs owner review before the site is promoted.
- Database backups: daily `pg_dump` kept 14 days on the VPS, with a tested restore (see docs/10). Off-server backup copies are still open.
