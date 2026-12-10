# 0020 — App sessions with bearer tokens

- Status: Approved by the project owner (10 December 2026: "ماشي، انا موافق، ما عنديش مشكلة"). Implements stage M4 of `docs/16_MOBILE_APP_PLAN.md`, ADR 0018.
- Date: 2026-12-10

## Context

The app uses the same accounts and documents as the website (ADR 0008, 0010, 0015). The website signs in with an HttpOnly cookie and rejects writes whose Origin is not the site. A native app has no Origin and should not depend on a cookie jar.

## Decision

- Login, sign-up and password reset return a session token instead of setting cookies when the request comes from the app. The app keeps the token in the phone's secure storage (Keychain on iOS, Keystore-backed storage on Android, `expo-secure-store`) and sends it as `Authorization: Bearer <token>`.
- A request counts as the app only if it carries `x-tazkeer-client: app` and **no Origin header**. Browsers always send Origin on cross-site writes, and a custom header from another site needs a CORS preflight the API never grants, so a web page cannot pass for the app. A bearer token is ignored on any request that has an Origin.
- App tokens use the existing `sessions` table (only the sha256 of the token is stored). They last 90 days and are renewed while used, once half the time has passed. Browser sessions are unchanged (30 days, cookie).
- Logging out on the phone deletes that session on the server; changing the password ends every other session (phones included); deleting the account ends all of them.
- Logging out also removes the private data from the phone, as on the website: today's counts, tasbih, prayer location and choices, bookmarks, reading place and unsent changes. Display choices and downloaded content stay.

## Consequences

- No database change. The guard (`web/src/server/guard.ts`) and session code (`web/src/server/session.ts`) accept either kind of session.
- The privacy page and the app's store privacy labels must describe the same data as the website, plus the token kept on the phone. This needs the privacy review already listed in AGENTS.md section 5.
