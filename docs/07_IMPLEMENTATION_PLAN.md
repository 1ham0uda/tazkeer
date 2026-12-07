# Detailed Implementation Plan (Proposed)

**Status:** Proposed — not approved by the project owner. No scaffold or religious content is created by this plan.
**Derived from:** `AGENTS.md`, docs 01–06 (gates 0–5, section 16 of the architecture, open decisions D-001..D-023), and `docs/08_PUBLIC_WEB_PLAN.md`.
**Rule:** Every phase ends at a gate. Work does not cross a gate without the named approvals.

## Approval legend
- **PO** = project owner (scope/technology). **RR** = rights reviewer (licences). **SR** = scholarly reviewer (religious content).
- An engineer or AI agent cannot grant PO, RR or SR approvals.

---

## Phase 0 — Environment audit and repository foundation (no feature code)
**Gate:** precondition to Gate 2. **Approval:** PO approves the stack (D-005 and related) and repo layout.

| # | Task | Output | Done when |
|---|---|---|---|
| 0.1 | Audit local machine: Flutter/Dart, Android Studio/Xcode, Node, Docker, devices/simulators. No secrets printed. | `docs/ENVIRONMENT_AUDIT.md` | Versions and gaps listed |
| 0.2 | Audit VPS: CPU/RAM/disk, OS, firewall, backup capacity (owner supplies access). | Audit section | Capacity vs. needs stated |
| 0.3 | Dependency/licence check plan: for each package record licence, last release, maintenance, terms, date. | `docs/DEPENDENCY_REVIEW.md` | Template + first candidates (adhan_dart, drift, riverpod, go_router, notifications, sensors) |
| 0.4 | Decide monorepo vs multi-repo (ADR). | `docs/decisions/ADR-001` | Status Proposed → PO decides |
| 0.5 | Create an ADR template + decision register mirroring D-001..D-026. | `docs/decisions/` and `docs/OPEN_DECISIONS.md` | Templates/register created and consistent with roadmap (not present yet) |
| 0.6 | Initialise git, `.gitignore`, secret-scanning rule, no restricted data in repo. | Repo | GitHub repo is private; local `main` tracks `origin/main` and the foundation docs were pushed in the initial commit. Automated secret scanning is still pending. |
| 0.7 | Confirm operational ownership of `tazkeer.app`: registrar control, DNS, TLS, renewals, contact and hosting responsibilities. Do not print or commit credentials. | `docs/DOMAIN_OPERATIONS.md` (proposed) | Owner confirms control and records safe operational procedure |
| 0.8 | Decide whether the initial public website is product/support pages only or includes a browser reader/tools; define page inventory and support owner. | Web scope decision / ADR | PO approves scope and acceptance criteria |
| 0.9 | Define website privacy and measurement approach, including logs, search terms and any future campaign attribution. No ad pixels by default. | Privacy decision | PO/privacy owner approves before analytics or campaign integrations |
| 0.10 | Refine the owner-selected Warm Archive direction, validate derived light/dark tokens, and prototype representative flows. Do not replace the four selected base colors without owner approval. | `docs/09_VISUAL_IDENTITY_BRIEF.md` and `design/identity/` | Owner reviews draft logo/icon, supporting tokens, Arabic/English layouts and accessibility before production screens |

## Phase 1 — Governance skeleton (before any sacred content)
**Gate 1 prerequisites.** **Approval:** RR + SR named by PO.

1. Source registry schema (doc 03 §5): asset id, source URL, licence text copy, version/hash, attribution, rights status, review status, reviewer, dates.
2. Content lifecycle states (draft → rights-cleared → scholar-approved → released → withdrawn) with audit trail.
3. Integrity tooling design: checksum manifest, verbatim-compare tests, no normalisation steps.
4. Synthetic fixtures only (`TEST_TEXT_DO_NOT_SHIP`).
5. Rights outreach list: Tanzil terms check, adhkar upstream books/editions, font candidates, Egypt Survey permission request.
6. Release checklist and correction/takedown process (doc 04 §10, §13).
7. Add distinct per-asset web permissions for public display, hosting/CDN caching, indexing/snippets and browser downloads; do not inherit app bundle permission.

**Exit:** registry + workflow exist; MVP content list has no unclear licences (or the item is excluded).

## Phase 2 — Gate 2 proof of concept (small, throwaway-quality but tested)

### 2A. Flutter shell + localisation
- Arabic RTL and English LTR, independent language switch, device-language suggestion.
- Separate region/profile selector (language ≠ country ≠ GPS).
- Apply only the owner-approved design tokens and light/dark themes; support manual theme choice and proposed System/Automatic behavior if approved.
- Tests: golden/layout tests in both directions for every screen; pseudo-localisation; missing-string check.

### 2B. Local database (Drift/SQLite)
- Migrations from day one; schema for `QuranEdition/Surah/Ayah/Bookmark/ReadingProgress`, settings, content manifest.
- Idempotent, checksum-verified import using **synthetic** data.
- Tests: migration up, corrupt-file detection, import twice = same state.

### 2C. Prayer-time calculator + benchmark harness
- Project-owned adapter interface over candidate Adhan Dart; pinned version; source/test audit.
- Country/region profile registry (method, Asr, high-latitude rule, timezone, Hijri policy, validation status, version).
- Fixture format: source URL, city, coordinates, date, timezone, method, profile version, result.
- Egypt benchmark: small manually captured sample or written permission — **no bulk scraping**.
- Include high-latitude and DST edge cases. Label unvalidated profiles in the UI.
- Tests: deterministic fixtures, tolerance per profile agreed with reviewers.

### 2D. Qibla
- Versioned Kaaba constants with source; great-circle bearing function with unit tests against known reference points.
- Compass prototype on real Android + iOS devices; numeric bearing fallback; manual city/coordinates.

### 2E. Offline manifest prototype
- Manifest schema (id, version, checksum, size, licence ref), download/verify/rollback logic using synthetic content.
- App opens installed content with the backend unreachable.

### 2F. VPS proof of concept
- Docker Compose: NestJS + PostgreSQL behind Caddy with HTTPS; health endpoint; backup + **tested restore**.

### 2G. Public web technical spike (no public religious content)
- Compare static generation, server rendering and hybrid delivery for Arabic/English, content update cadence, accessibility, deployment and team ownership.
- Prototype locale routing, metadata/canonical handling, sitemap/robots controls and a synthetic non-religious page.
- Keep public site credentials/deployment boundary separate from the internal admin dashboard.
- Do not connect a public page to production religious assets until web-specific rights and scholarly gates are satisfied.

**Gate 2 exit:** calculation differences accepted by reviewers; core flows work offline; no critical security/integrity issues.

## Phase 3 — MVP build (Gate 3), only after Gates 1 and 2
Order (arch. §16, steps 7–11):

| Step | Module | Dependencies / approvals |
|---|---|---|
| 3.1 | Quran reader, verse-by-verse (D-007) with approved Tanzil text, notice and link, integrity tests | RR clears Tanzil use; SR approves; font cleared separately |
| 3.2 | First adhkar collection (small, item-by-item reviewed, counts included) | RR on upstream text; SR per item |
| 3.3 | Prayer home + settings + manual location | Phase 2C profiles |
| 3.4 | Local notifications (reschedule on date/timezone/location/settings change, reboot, app upgrade, permission change) | Device matrix tests; no delivery guarantees in copy |
| 3.5 | Sources/attribution screens | Registry data |
| 3.6 | Backend: content catalogue, manifests, admin auth/roles, audit log, release + rollback | Doc 05 §9–10 |
| 3.7 | Admin dashboard (Next.js): import, review, approve, release | Doc 04 §11 |
| 3.8 | Privacy: no mandatory account, no coordinates/history to server, privacy policy draft | Legal review |
| 3.9 | Full offline end-to-end tests | — |
| 3.10 | Public product/support website: product pages, store links when live, privacy, support/contact and sources/credits; Arabic/English core pages | Web Gates A–C in doc 08; owner-approved copy and policy review |
| 3.11 | Optional browser reader/content pages | Separate PO scope decision; per-asset web rights and scholarly approval, indexing/caching/correction plan, integrity and accessibility tests |
| 3.12 | External campaign readiness | Only if separately approved; campaign budget/platform, privacy-safe attribution and non-profit financial review. No in-product advertising |

**Not in MVP without PO approval:** hadith, tafsir, translations, audio, accounts, cloud sync, remote push, analytics, and any browser religious-content catalogue beyond the approved website scope.

## Phase 4 — Closed beta (Gate 4)
TestFlight + internal Android; device/offline/notification matrix; reviewer sign-off on the exact released content; bug triage.

## Phase 5 — Launch readiness (Gate 5)
Store materials, privacy policy, monitoring, backups with restore drill, correction workflow, rollback/incident process, archived rights and scholarly sign-offs, named operational owner.

---

## Cross-cutting rules per task (AGENTS §6)
Plan → check religious/rights/location/notification/auth/data impact → implement smallest change → tests → formatter + static analysis + tests → report exactly what ran → update docs/ADRs. Never claim iOS/Android works from one-platform compilation.

## Unresolved blockers and required human decisions
1. PO approval of stack and monorepo decision.
2. Named RR and SR.
3. Exact Tanzil version/terms confirmation; adhkar book edition; Quran font licence.
4. Egypt benchmark: permitted sample or written permission.
5. Initial additional country profiles and Hijri policy per region.
6. Name/domain are selected/reported by the owner; verify name/legal status and registrar/DNS/deployment control before launch (D-001/D-002/D-023).
7. Warm Archive and its base palette are selected; review the framed-page logo/icon drafts, derived theme tokens and typography before production screen work (D-024/D-025/D-026).
8. Website browser-reader scope and exact publishable/indexable assets remain open (D-019/D-020).
9. Funding/legal set-up before any contributions are collected; external campaign budget and platforms need separate governance (D-016/D-021).
10. VPS access for the audit.

## Proposed immediate next step
Phase 0 tasks include environment/repository/dependency planning, domain operations review, public-site scope and visual identity planning. No Flutter production scaffold or religious data until the relevant owner, rights and scholarly gates pass.
