# Tazkeer public website

Next.js 16 (App Router, TypeScript), self-hosted on the project VPS (ADR 0004). Pre-launch preview: every page is `noindex` and `robots.txt` blocks all crawling until the web gates in `docs/08_PUBLIC_WEB_PLAN.md` pass.

## Commands

```sh
pnpm install
pnpm dev            # http://localhost:3000 → redirects to /ar or /en
pnpm test           # unit tests (vitest)
pnpm typecheck
pnpm lint
pnpm build && pnpm start   # production server (output: standalone)
pnpm sync-tokens    # copy design/identity/tokens/tazkeer-theme.css into src/styles/tokens.css
```

Node 24 or newer.

## Structure

- `src/app/[locale]/`: pages. `ar` is RTL, `en` is LTR. `/` redirects using the browser's Accept-Language only, never location; the default is Arabic.
- `src/proxy.ts`: locale redirect (Next 16 "proxy", formerly middleware).
- `src/i18n/`: locale config and UI dictionaries. UI text only; religious text never goes here.
- `src/styles/tokens.css`: a copy of the Warm Archive tokens. A test fails if it drifts from `design/identity/tokens/`.
- `src/lib/theme.ts`: Auto/Light/Dark, chosen independently of language and location, applied before first paint.
- `src/assets/images/`: photos plus `credits.json`. A test fails if a photo lacks a licence record or its checksum changes.

## Rules

- No religious content is shown yet. Before any Quran, hadith, adhkar or tafsir is shown, it must come from the content export with its source, version and checksum, following AGENTS.md and `docs/08_PUBLIC_WEB_PLAN.md`.
- No analytics, ad pixels or third-party scripts.
- Fonts: system stacks for now. Noto Sans Arabic and Inter are proposed but not yet licence-checked or bundled.
- Content-Security-Policy is still to be added (it needs a nonce for the theme boot script).

## Publishing

`scripts/deploy-web.sh` (from the repo root) publishes `web/` to the VPS. Details, rollback and removal are in `docs/10_ENVIRONMENT_AND_VPS_AUDIT.md`.
