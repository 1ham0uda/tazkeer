# ADR 0004 — Public website / browser client framework

**Status:** Approved by the project owner on 8 December 2026 (option A: Next.js with TypeScript, self-hosted).
**Date:** 8 December 2026
**Context documents:** `docs/05_TECHNICAL_ARCHITECTURE.md` (public web framework “not selected”; Next.js is proposed only for the admin dashboard), `docs/08_PUBLIC_WEB_PLAN.md`, ADR 0001

## Requirements the choice must meet

1. Arabic RTL and English LTR, each with separate URLs (`/ar/…`, `/en/…`) and correct `lang`/`dir`, chosen independently of location.
2. Fast, indexable public pages: product, privacy, sources, and only content cleared for indexing.
3. Rich client-side tools: prayer times computed in the browser with adhan-js, Qibla with the device compass where permitted, a Quran reader, and adhkar counters.
4. Offline use after first visit (PWA/service worker), with no server dependency for already-cached content or calculations.
5. Self-hosted on the project VPS, with no dependency on a vendor platform.
6. Few languages across the team, and shared contracts with the admin dashboard and the content API.

## Options

| Option | Strengths | Weaknesses |
|---|---|---|
| **A. Next.js (React, TypeScript), self-hosted** | Same stack as the proposed admin dashboard, so one language and shared types. Supports static generation for public pages and client components for tools. Mature i18n routing patterns. Large ecosystem and hiring pool. Runs as a Node server or static export on the VPS. | Heavier runtime than a static-first framework. Features need care so nothing depends on a vendor-specific hosting platform. |
| B. Astro (static-first, interactive “islands”) | Very fast static pages and minimal JavaScript by default. Well suited to content pages. | The tool-heavy parts (reader, prayer, Qibla, offline) become islands, likely in React anyway. Different stack from the admin dashboard. |
| C. SvelteKit | Small bundles and good static/server flexibility. | Smaller ecosystem. A different stack from the admin dashboard and from most Arabic/RTL component libraries. |

## Recommendation

**Option A: Next.js with TypeScript, self-hosted on the VPS.**

- Public pages are statically generated per language.
- Tools run fully client-side, with adhan-js and the staged reference data.
- A service worker caches the app shell and installed content for offline use.
- No vendor-platform-only features are used.
- The exact major version is pinned at scaffold time after checking current release notes.

## Consequences

- One TypeScript stack covers the website and the admin dashboard.
- The adhan-js reference implementation runs natively in the client.
- RTL/LTR, accessibility and offline behaviour need explicit tests in both languages from the first screen.
- This does not approve the backend (NestJS), hosting layout or deployment. Those are separate decisions.
