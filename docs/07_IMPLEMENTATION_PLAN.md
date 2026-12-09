# Web-First Implementation Plan

**Status:** Web-first direction and target feature scope approved by project owner; technical stack and detailed release gates remain Proposed. No production scaffold or religious content is created by this plan.
**Derived from:** `AGENTS.md`, docs 01–06, `docs/08_PUBLIC_WEB_PLAN.md`, and decisions D-001..D-028.
**Scope rule:** The complete P0–P2 catalogue in `docs/02_PRODUCT_VISION.md` is the target MVP across web and mobile. Delivery is sequenced; features are not silently removed. Every feature and content asset still needs its relevant technical, regional, rights, scholarly, privacy and accessibility checks before release.

## Approval legend
- **PO** = project owner (scope/technology). **RR** = rights reviewer (licences). **SR** = scholarly reviewer (religious content).
- An engineer or AI agent cannot grant PO, RR or SR approvals.

## Phase 0 — Readiness and architecture decisions (no production feature code)

| # | Task | Output | Exit condition |
|---|---|---|---|
| 0.1 | Complete local development environment audit and VPS audit without exposing secrets. | `docs/10_ENVIRONMENT_AND_VPS_AUDIT.md` | Tooling, capacity, access gaps and risks recorded |
| 0.2 | Decide stack and repository layout; compare suitable web framework/rendering options and confirm backend/admin/database direction. | ADRs | PO approves implementation choices |
| 0.3 | Build dependency/source/terms review plan for web, backend, mobile and admin candidates. | `docs/DEPENDENCY_REVIEW.md` | Licence, maintenance, terms and review date recorded per candidate |
| 0.4 | Define shared feature catalogue, stable IDs, localization keys, content/release manifest, API contracts, error states and compatibility policy. | Shared contracts specification | Web/mobile owners can implement without divergent models |
| 0.5 | Confirm `tazkeer.app` registrar/DNS/TLS/hosting/support ownership and safe deployment procedure. | Operations record | Owners and recovery path are known; no credentials in docs |
| 0.6 | Finalize public page inventory, user journeys and staged web release acceptance criteria. | Web decision/ADR | PO accepts the first increment and full target catalogue |
| 0.7 | Review Warm Archive identity, logo/icon direction, type candidates and accessible Arabic/English light/dark prototypes. | Updated identity guide/ADR | Production UI approval recorded |
| 0.8 | Name RR and SR; agree correction, takedown and release workflow. | Governance record | Named reviewers and responsibilities |

## Phase 1 — Rights, content governance and regional evidence

1. Create an asset registry with exact work/edition/version, source URL, provenance, licence text, checksum, attribution, intended use, rights state, review state and reviewer/date.
2. Record separate permissions for mobile bundle, VPS hosting, public web display, search indexing/snippets, caching/CDNs, browser downloads/offline use, audio streaming and redistribution.
3. Treat “open source” as a candidate signal, not clearance. Verify the exact licence and edition. Exclude an asset from a use when rights are unclear; do not scrape or substitute a convenient mirror.
4. Keep rights approval separate from scholarly approval. Preserve all canonical text verbatim; use integrity checks that do not normalize or rewrite stored source text.
5. Define content lifecycle: candidate → rights-cleared → scholar-approved → released → withdrawn, with immutable release history, correction and rollback.
6. Define prayer calculation and Hijri regional profiles with validation state. Use permitted references; do not bulk scrape official Egyptian schedules.

**Exit:** named reviewers and workflows exist; each planned first-release content item has a verified source and exact use rights or is visibly blocked from release.

## Phase 2 — Shared technical proof of feasibility

### 2A. Web shell and localization
- Prototype Arabic RTL and English LTR, independent locale/region settings, Warm Archive light/dark themes, responsive layouts and accessibility.
- Compare static rendering, server rendering and hybrid options for product pages and versioned feature content.
- Verify stable locale URLs, canonical/hreflang behavior, metadata, sitemap/robots controls and safe error states.

### 2B. Shared contracts and backend/VPS proof
- Prototype content manifests and APIs with synthetic records only; stable IDs, versions, checksums, deprecation and rollback behavior.
- Deploy a minimal self-hosted VPS proof of concept after stack approval; HTTPS, private database/admin boundary, backups and a tested restore.
- No Firebase, hosted database, third-party content API or SaaS storage by default.

### 2C. Local domain logic
- Prayer calculation adapter, versioned country profiles, named methods, daylight-saving/high-latitude cases and benchmark format.
- Qibla bearing computed locally with a numeric/manual fallback; test browser sensor support separately from native sensors.
- Browser geolocation is optional, permission-gated and local to the calculation path by default; manual city/coordinate entry remains available.

### 2D. Offline content and reader feasibility
- Use synthetic fixtures to prove versioned install, checksum verification, offline read, corruption handling, update and rollback flows.
- Test exact text rendering and font licensing with approved sample material only; do not put real religious datasets in proof-of-concept fixtures.

### 2E. Capability matrix
- Document each feature across browser, iOS and Android: permissions, hardware, offline behavior, notification support, degraded mode and support burden.
- Browser compass heading and notifications vary with browser/OS/hardware and permissions. Do not promise delivery; design manual/numeric fallbacks. Native mobile is the stronger surface for OS integrations.

**Exit:** contracts are approved, local calculations work without backend access, capability fallbacks are defined, and no critical security or data-integrity issue remains.

## Phase 3 — Public website and first usable browser increments

Build in vertical slices, each with UI, domain behavior, privacy, accessibility, content provenance and acceptance criteria:

1. Public identity, product/features, support/contact, privacy, applicable terms, sources/credits and download pages. No fake links, placeholder legal claims or unsupported feature promises.
2. Prayer times with manual location first, optional browser geolocation, locally computed results, named/unvalidated regional profiles and transparent calculation settings.
3. Qibla bearing with a numeric/manual fallback; compass only where the browser/device supports it and permission is granted.
4. Quran reader with licensed/reviewed exact text, source notice, integrity verification, navigation and local reading position/bookmarks.
5. Adhkar and counter with per-item source/reference/repeat-count review and clear separation of canonical source text and explanatory UI.
6. Search, audio, translations/tafsir, hadith, Hijri/calendar, reading plans, Ramadan/fasting/qada, zakat, names, learning, mosque discovery, accessibility and other catalogue modules in dependency order. Each is included in target scope, but cannot ship before its exact content/method/data source and review gates pass.

SEO pages are useful and source-backed, not generated at scale. Index only assets with explicit web/index/snippet rights and scholarly approval. Search visibility never substitutes for source or review.

**Exit:** first web increment is usable in Arabic/English, privacy/capability disclosures match behavior, and each released asset has provenance, attribution, integrity and approval records.

## Phase 4 — Mobile client against the shared contracts

Start once the contract and first web foundation are stable; parallel work may begin earlier on contract tests, design tokens and non-conflicting modules.

- Superseded by ADR 0018 and `docs/16_MOBILE_APP_PLAN.md`: Expo (React Native) with TypeScript and shared `packages/core`; local SQLite through `expo-sqlite` for installed content, bookmarks and reading progress; no account required for core use.
- Add native local notifications and sensor integrations with explicit permissions and honest delivery limits.
- Reuse feature definitions, content IDs, manifests, localization resources and domain test vectors, while using platform-appropriate UI.
- Never transmit precise coordinates or worship activity by default. Web/server services are not required to open previously installed mobile content.

**Exit:** shared contract conformance passes; Arabic/English, offline, privacy and device capability checks pass on representative iOS and Android devices.

## Phase 5 — Feature completion, review and launch readiness

- Complete the approved catalogue in both clients in dependency-aware releases; maintain a visible parity/capability matrix.
- Add admin content import/review/release/rollback only after the governance workflow and roles are approved.
- Run formatter, static analysis, unit/integration/device checks required by the repository workflow; record exactly what ran and the platforms covered.
- Complete privacy/terms/support, incident response, backups/restore, monitoring, content correction/takedown and store listing checks.
- Archive exact rights and scholarly approvals for each released content version. Confirm site, app and store descriptions reflect actual capability.
- Consider external promotional campaigns only under separate budget/privacy/financial review; no ads, sponsorships, subscriptions, paywalls or ad-tech inside the product.

## Current blockers and owner/reviewer decisions

1. Technical stack and monorepo/repository layout remain Proposed.
2. VPS access is confirmed. Before deployment, assess resource headroom, reverse-proxy ownership, isolated storage, backup/restore and operational responsibility.
3. Rights and scholarly reviewers need to be named; “open source” datasets still require exact asset/edition/use review.
4. Exact Quran, adhkar, hadith, translation, tafsir, audio, font and other source editions need per-use clearance and review.
5. Prayer/Hijri profiles require country-by-country validation and explicit uncertainty labels.
6. Web/mobile API contracts, first web increment, accessibility bar and feature acceptance criteria need design before implementation.
7. Warm Archive base palette is selected; logo/icon, typography and production tokens still need review.

## Immediate next step

Complete Phase 0 decisions and environment/VPS/dependency audits, then approve the contracts and web proof of concept. Do not import real religious data or create the production application scaffold before the applicable stack, rights and review gates are satisfied.
