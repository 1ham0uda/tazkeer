# Technical Architecture — Mobile-First, Self-Hosted, Offline-First

**Status:** Proposed architecture for review  
**Prepared:** 6 December 2026  
**Client:** Flutter (Android/iOS)  
**Server:** Project-controlled VPS

## 1. Architecture goals

- Deliver Android and iOS from one main mobile codebase.
- Support Arabic and English completely from the first public release, with RTL/LTR handled as first-class architecture requirements.
- Support international use through versioned country/region profiles rather than one hard-coded national configuration.
- Keep core calculations and previously installed approved content available offline.
- Keep content administration and application backend under project control.
- Minimise external runtime dependencies.
- Avoid sending precise location or worship activity to the backend by default.
- Use a modular monolith initially; do not introduce microservices without a measurable need.
- Keep religious content separate from UI code and make it versioned, traceable and testable.
- Make provider-specific data integrations replaceable and isolated.

## 2. Proposed stack

> **Update, 9 December 2026 (ADR 0018):** the mobile app is Expo (React Native) with TypeScript, sharing logic with the website through `packages/core`; the backend is the existing Next.js API; on-device storage is `expo-sqlite`. Where this document says Flutter, Drift or NestJS, read ADR 0018 and `docs/16_MOBILE_APP_PLAN.md` instead.


| Layer | Proposed technology | Role | Status |
|---|---|---|---|
| Mobile application | Flutter / Dart | Android and iOS clients | Proposed |
| State management | Riverpod | UI/application state | Proposed |
| Navigation | GoRouter | Typed/structured navigation | Proposed |
| Local database | SQLite via Drift | Quran metadata, downloaded content indexes, bookmarks, local preferences and progress | Proposed |
| Prayer calculation | Adhan Dart candidate + project-owned adapter | Local solar/prayer calculations | Candidate; benchmark before approval |
| Sensors/location | Native platform APIs through reviewed Flutter plugins | Location, compass/heading, device orientation | Proposed; hardware QA required |
| Local notifications | Flutter local-notification integration plus native permission handling | Scheduled local reminders | Proposed; platform constraints apply |
| Audio | just_audio + audio_service | Quran recitation playback and background controls | Later phase; only licensed audio |
| Backend API | NestJS / TypeScript | Content catalogue, manifests, admin APIs, optional accounts/sync later | Proposed |
| Main database | PostgreSQL | Content metadata, source register, review workflow, release manifests, admin data | Proposed |
| Admin dashboard | Next.js / TypeScript | Content operations and internal administration | Proposed |
| Public website / browser client | **Next.js / TypeScript, self-hosted on the VPS — Approved 8 Dec 2026 (ADR 0004).** Hosting layout and deployment are still to be decided; the original note follows: evaluate rendering against Arabic/English, accessibility, content freshness, security and operational capacity | Full browser client for the approved catalogue, plus product/support pages; content served only under per-asset clearance | Web-first direction and catalogue scope Approved; stack Proposed |
| Reverse proxy | Caddy | HTTPS termination and reverse proxy | Proposed |
| Deployment | Docker Compose | Initial VPS deployment | Proposed |
| Media storage | Local filesystem initially; S3-compatible abstraction later | Approved audio/images only | Defer object-store selection |
| Cache/queue | None initially; Redis only when justified | Background jobs and cache if needed | Deferred |
| Monitoring | Prometheus/Grafana or a simpler self-hosted monitoring setup | Health, metrics, alerting | Post-MVP |

Do not pin “latest” dependency versions in implementation instructions. Check current compatibility, licences, maintenance activity, and target SDK requirements when creating the actual repository lockfiles.

## 3. System overview

```text
┌──────────────────────────────────────────────────────────┐
│                    Flutter Mobile App                     │
│                                                          │
│  Prayer Calculator   Qibla/Sensors   Quran Reader          │
│  Adhkar Reader       Local Reminders User Preferences      │
│                                                          │
│         Drift / SQLite + app-private file storage         │
└──────────────────────────┬───────────────────────────────┘
                           │ HTTPS when connected
                           │ versioned manifests/content
┌──────────────────────────▼───────────────────────────────┐
│                  Project-Controlled VPS                  │
│                                                          │
│  Caddy ── NestJS Modular API ── PostgreSQL                │
│                  │                                       │
│                  ├── Content catalogue / source registry │
│                  ├── Versioned release manifests          │
│                  ├── Review and approval workflow         │
│                  └── Admin API                            │
│                                                          │
│  Next.js Admin Dashboard                                  │
│  Public Web Site / Browser Reader (separate public surface)│
│  Local media storage (licensed assets only)               │
│  Backups, logs and monitoring                              │
└──────────────────────────────────────────────────────────┘
```

The mobile app should not need the server to calculate today's prayer times, determine Qibla, open already installed Quran/adhkar content, increment a counter, or read bookmarks.

The public web client is separate from the admin dashboard. It shares approved feature definitions, stable content IDs, release manifests, design/localization resources and supported APIs with mobile, but it must not share admin routes, credentials, or authorization boundaries. The approved target is the full feature catalogue in `docs/02_PRODUCT_VISION.md`; implement it in stages and gate each content asset/method independently. A public website must not turn the private admin interface or raw source registry into public endpoints.

Web-first sequencing does not change execution boundaries: browser calculations that can run locally (prayer times and Qibla bearing) should do so; precise coordinates and worship activity are not sent to the VPS by default. The VPS hosts public web delivery, APIs, administration and permitted content releases, while installed mobile content and core calculations remain usable without a server. Build shared contracts before parallel web/mobile feature work.

## 4. Mobile application structure

Suggested feature-first structure:

```text
mobile/
  lib/
    app/
      app.dart
      router.dart
      theme/
      localization/
        l10n/
        region_profiles/
    core/
      database/
      network/
      permissions/
      notifications/
      sensors/
      storage/
      error_handling/
      logging/
    features/
      home/
      prayer_times/
      qibla/
      quran/
      adhkar/
      calendar/
      settings/
      sources_and_credits/
```

Use feature boundaries and repository interfaces. Keep calculation and validation logic out of widgets. Keep source text and content entities out of presentation components.

### Localization and region architecture

- Use Flutter's localization tooling (`flutter gen-l10n`) with maintained ARB resource files for Arabic (`ar`) and English (`en`). Do not hard-code user-facing strings in widgets, services, notification builders, or API errors.
- Arabic is a full RTL locale; English is a full LTR locale. Test layout direction, back/navigation affordances, mixed Arabic/Latin text, numerals, punctuation, accessibility labels, and font fallback in both.
- Keep `app_locale` separate from `country_region_profile`. The user can select Arabic while located in any country, or English while located in Egypt. Device language may be suggested but must not be forced.
- Localize dates, calendars, number formatting, time formatting, pluralization, accessibility text, onboarding, settings, notifications, and all user-visible error states.
- Use owner-approved semantic design tokens for light and dark themes rather than scattered raw color values. Theme choice must be independent of locale, region and GPS; support explicit Light/Dark and the approved system-following behavior.
- Validate text and control contrast for each actual foreground/background pair in both themes, including Arabic reading surfaces, disabled states, focus indicators, errors and notifications. Never encode state by color alone.
- Share approved brand/semantic tokens between mobile and public web where practical; do not force identical layouts across platforms when accessibility or platform conventions require different components.
- Keep regional prayer/calendar settings in versioned country/region profiles. A profile may include country/region code, timezone, default calculation method, parameter overrides, Asr juristic method, high-latitude rule, Hijri policy/authority, validation status, and effective date. Allow a user override where appropriate.
- Do not use an Egypt profile as a global default. A location may suggest a regional profile, but explain the selected method and permit manual selection. Unvalidated profiles must be labelled calculated/estimated, not official.
- Religious translations are content editions, not UI localization strings. Store original Arabic text separately from each licensed/reviewed translation and preserve edition, source, licence, and reviewer metadata.

### Mobile data rules

- Use SQLite as the source of truth for local bookmarks, preferences, reading progress and locally installed approved content metadata.
- Keep canonical source data immutable; if an app-specific index is needed, store it separately and retain a pointer to the canonical record.
- Store large licensed audio files in app-private storage after a user-initiated download; store metadata/checksum in SQLite.
- Do not write sensitive user activity into analytics events by default.
- Do not upload GPS coordinates, prayer history, reading history or adhkar completion data unless a future feature explicitly requires it and the user opts in.

## 5. Prayer-time calculation design

### Local calculation

Prayer times must be calculated on the device from:

- Latitude and longitude.
- Local date and timezone identifier/offset.
- Calculation method (including angle/interval parameters).
- Asr juristic method.
- High-latitude rule where required.
- User-approved minute adjustments, if any.

The initial candidate is the Adhan calculation family. The official batoulapps repository describes the astronomical calculation basis and MIT licence. The Dart package is a separate port, so audit its implementation and tests rather than assuming the package inherits all validation automatically.

### Country/region validation profiles

- Build a country/region profile registry; do not hard-code one global calculation method.
- Each profile must document timezone handling, default prayer method and parameters, Asr setting, high-latitude handling, any permitted local offsets, Hijri-calendar policy, and validation status.
- For Egypt, evaluate the Egyptian method profile and benchmark city/date samples against Egyptian General Authority of Survey schedules. Do not scrape or republish official tables in bulk without permission.
- For each additional target country, identify an appropriate recognized local reference where available and agree an acceptance tolerance with qualified reviewers.
- Store benchmark fixtures with source URL, city, coordinates, date, timezone, selected method, profile version, and captured result.
- Where no authoritative regional source is available, clearly identify the output as calculated using the user's selected method rather than representing it as an official local timetable.

### Recalculation triggers

Recalculate and re-schedule after:

- Local date change.
- Timezone change.
- Location change.
- User calculation setting change.
- Device restart or app upgrade (where the OS clears/requires restoration of scheduled alarms).
- Permission state change.

Do not assume one scheduling call at initial launch is sufficient for future days.

## 6. Qibla design

- Store Kaaba coordinates as versioned constants with source documentation.
- Calculate initial great-circle bearing from selected user coordinates to Kaaba coordinates.
- Read device heading from platform sensors; apply a sensor-fusion/heading plugin only after testing its accuracy and lifecycle behaviour.
- Display numeric bearing even when sensor confidence is poor.
- Explain magnetic interference and calibration limitations.
- Support manual coordinates/city selection.
- Do not request location in the background; foreground permission is sufficient for the proposed use case.
- Qibla must be available offline once location is known or entered manually.

## 7. Quran rendering and data model

The project must choose between:

- **Verse-by-verse reader:** lower initial rendering/licensing complexity; recommended for first MVP.
- **Madani mushaf page rendering:** requires page/word positioning, a licensed font or image asset, exact layout data and more device-level QA; schedule after rights and font review.

Keep the data model independent of the chosen presentation.

Suggested core entities:

- `QuranEdition`
- `Surah`
- `Ayah`
- `Juz`
- `Hizb`
- `PageMapping`
- `TranslationEdition`
- `TafsirEdition`
- `Bookmark`
- `ReadingProgress`

Canonical Arabic text should be stored exactly as sourced. Never use app-specific search normalization to overwrite or replace it.

## 8. Content delivery and offline sync

Use versioned content manifests:

```json
{
  "content_release_id": "release-0001",
  "schema_version": 1,
  "published_at": "2026-12-06T00:00:00Z",
  "assets": [
    {
      "asset_id": "quran-arabic-edition-id",
      "content_version": "source-version",
      "path": "content/quran/ar.json",
      "sha256": "checksum",
      "size_bytes": 0,
      "licence_record_id": "licence-record-id",
      "attribution_record_id": "attribution-record-id"
    }
  ]
}
```

The values above are illustrative placeholders, not real IDs or a real release.

Client update flow:

1. Fetch lightweight manifest when online.
2. Compare installed content version/checksum.
3. Download only permitted assets or approved deltas.
4. Verify checksum and schema before activation.
5. Stage new files separately.
6. Atomically activate the new content release.
7. Keep the last known-good release for rollback, subject to the applicable source licence.
8. Record installed version and last successful sync.

Do not build a generic offline downloader that ignores source-specific licence conditions. Each asset's rights record must determine whether it may be bundled, cached, hosted, synced, or downloaded.

## 9. Backend architecture

Start as a NestJS modular monolith:

```text
server/
  src/
    modules/
      content-catalog/
      source-registry/
      licences/
      content-ingestion/
      review-workflow/
      release-manifests/
      admin-auth/
      audit-log/
      health/
```

Do not create separate microservices for each feature at MVP scale.

### Initial API surface (proposed)

- `GET /v1/health`
- `GET /v1/app/config`
- `GET /v1/content/releases/latest`
- `GET /v1/content/releases/:releaseId/manifest`
- `GET /v1/content/assets/:assetId`
- `GET /v1/content/sources`
- `POST /v1/admin/content/imports` (admin-only)
- `GET /v1/admin/content/review-queue` (admin-only)
- `POST /v1/admin/content/:id/rights-decision` (admin-only)
- `POST /v1/admin/content/:id/scholarly-decision` (admin-only)
- `POST /v1/admin/releases` (admin-only, dual approval for protected content)

These endpoints are a starting contract only. Do not implement them before the data model and role/permission model are approved.

### Initial backend does not need

- Mandatory end-user accounts.
- Public user profiles.
- Server-side location tracking.
- Remote push notification service.
- AI/LLM provider integration.
- Microservices or Kubernetes.
- Redis unless real queue/cache needs are demonstrated.

## 10. Admin dashboard

The Next.js dashboard is an internal content-operations tool, not a public website builder.

Required areas:

- Content/source catalogue.
- Rights register and licence expiry/review reminders.
- Import and validation reports.
- Reviewer queue.
- Separate rights and scholarly decisions.
- Version history, checksums and release manifests.
- Publish/withdraw/rollback controls.
- Audit log.
- User content issue reports.

The dashboard must not allow a single administrator to change and publish canonical Quran text without source comparison and independent approval.

## 10A. Public website and browser product surface

### Responsibilities and boundaries

- Public product pages: product explanation, supported features and known limitations, app-store links, support/contact, privacy policy, terms where applicable, and project/source credits.
- Browser product experience: staged web counterparts for the approved feature catalogue, using selected, versioned, rights-cleared content. This is an approved product direction, not a default mirror of the mobile database or provider API.
- Store-review readiness: stable, publicly accessible legal/support pages, working links, accurate ownership/contact information, and no placeholder or under-construction pages at submission time.
- Discovery: make useful, accurate pages understandable to search engines. Search placement is not guaranteed; do not create doorway pages, keyword-stuffed content, auto-generated religious pages, or pages whose main purpose is to manipulate rankings.

### Content and rights boundary

Each asset needs an explicit web-use determination in addition to mobile bundle, VPS hosting, offline sync, and attribution permissions. Record whether rights cover: public web display, public caching/CDNs, search crawling and indexing, search snippets, translation editions, and user/browser downloads. If a provider does not grant the required model, exclude the asset from that web feature or keep it non-indexable only when the provider's terms permit that use; do not treat `noindex` as a substitute for permission to display or host.

“Open source” is a lead for review, not a blanket clearance. Verify the exact edition/version, provenance, licence, redistribution and attribution terms, plus permission for the intended web display, indexing/snippets, hosting/cache and offline/browser use. Rights clearance and scholarly approval remain distinct gates.

Browser capability matrix must be maintained per feature. Prayer calculations and Qibla bearing should run locally; compass heading and browser notifications depend on the browser, OS, permissions and hardware and may be unavailable or delayed. Provide manual location and numeric bearing alternatives, explain permission requests at point of need, and do not promise guaranteed web notification delivery. Native mobile may provide stronger OS integrations, while sharing feature definitions and content contracts with web.

As checked 8 December 2026, MDN documents browser notifications as HTTPS-only and not available in all widely used browsers; device-orientation permission/compass APIs also have limited availability and may require a user gesture; geolocation requires HTTPS and explicit user permission. Re-check the target browser/OS compatibility tables when implementing: [Notifications API](https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API), [DeviceOrientationEvent permission](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static), [Geolocation](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/getCurrentPosition).

Canonical religious text remains immutable. Public rendering, pagination, search indexes, and metadata must point back to the exact source version and stable verse/item ID. Search indexes must be separately generated and must never overwrite canonical text. Public feedback/reporting should identify item and content release, route to qualified review, and support timely disable/withdrawal without silently editing text.

### Localization and discoverability

- Provide Arabic and English core pages from initial public launch, using stable locale-specific URL paths (for example `/ar/` and `/en/`) and an explicit language switch. The examples are proposals, not final routes.
- Keep page language independent from geolocation. Set correct document language and direction; validate RTL/LTR layout, scripture shaping, mixed-script identifiers and accessibility.
- Use stable human-readable URLs, unique accurate page titles, useful descriptions, correct canonical URLs, language alternates where appropriate, XML sitemaps, `robots.txt`, and crawl/index controls for drafts, internal search pages, duplicate filters, admin pages and private endpoints.
- Add structured data only when it truthfully describes visible page content and matches search-engine documentation. Do not promise rich-result eligibility or ranking gains.
- Keep internal web search and user query handling separate from public URLs. Do not publish individual search queries as crawlable pages or retain sensitive query histories for ad targeting.
- Search traffic and snippets may expose religious text to caching and re-use. Include this in the source/rights review and correction/withdrawal plan.

### Architecture and operations

- Decide static generation, server rendering, or a hybrid only after checking update frequency, language requirements, accessibility, cache invalidation, source/rights constraints and available hosting skills. Avoid choosing a framework solely for SEO.
- Separate public website deployment and secrets from the internal admin app. Apply HTTPS, security headers, dependency review, backup/restore needs for mutable data, monitoring and a tested content rollback path.
- Keep public pages operationally lightweight. The website must clearly report unavailable or outdated content rather than silently serving an invalid release. Browser access must not be required by the mobile app for installed content.
- Confirm domain ownership, DNS, TLS certificate renewal, registrar recovery and operational contact before release. Do not place registrar access tokens or account credentials in source control.
- Decide whether site analytics are needed. Default to no advertising pixels, cross-site tracking, worship profiling or third-party analytics. If minimal measurement is later approved, document collected fields, purpose, retention, consent/legal basis and vendor access, and exclude precise location, prayer history, Quran/adhkar activity and sensitive search terms.

### App-store review relationship

Website links support contact, privacy transparency and product discovery but do not guarantee app approval. The app itself must remain complete and useful, not just a web clipping or marketing shell. Keep store listing claims, website feature descriptions, privacy disclosures and actual app behavior consistent. Re-check Apple and Google requirements immediately before submission because store rules can change.

## 11. Self-hosting and external dependencies

### Keep on project-controlled infrastructure

- NestJS API.
- PostgreSQL database.
- Next.js admin dashboard.
- Content manifests and approved, licensed project-owned assets.
- Logs, backups and monitoring.

### On the mobile device

- Prayer-time calculations.
- Qibla bearing and compass.
- Local reminders.
- Reading progress/bookmarks.
- Offline text data and app-private audio downloads where licensed.

### Dependencies that cannot be assumed to be fully self-hostable

- App distribution and updates still use Google Play/App Store (unless alternative distribution is chosen).
- iOS local notifications are delivered by the operating system; remote push is not needed for the core prayer reminder use case.
- Android exact alarms have special access/policy constraints. The app must request permission only when justified and provide a graceful fallback.
- A future remote-push implementation would normally involve Apple/Google push infrastructure; do not promise a fully independent push path in the MVP.
- Any external content provider must be treated as a governed dependency with documented terms, outage behaviour, and replacement strategy.

## 12. VPS deployment

Initial Docker Compose services:

- `caddy`
- `api`
- `admin`
- `postgres`
- optional `content-worker` only if ingestion is separated from the API process

Keep uploaded/approved media in a persistent volume with restricted permissions. Do not expose PostgreSQL or internal admin ports publicly. Use a private Docker network, environment-specific secrets, TLS, firewall allowlists for admin access where practical, and least-privilege database roles.

Use Docker Compose for the initial stack; consider a larger orchestrator only after measured scale or operational requirements justify it.

### Backups

- Automated PostgreSQL backups with tested restore procedures.
- Separate backup of licensed source artefacts, manifests, notices and audit records where retention is permitted.
- Encrypted off-server backup copy. The backup target can be self-controlled, but it should not be the same disk as the live VPS.
- Periodic restore drill.
- Document retention and deletion obligations for provider-licensed content.

## 13. Security and privacy baseline

- HTTPS everywhere for client/server communication.
- Secrets stored outside source control and rotated.
- Admin authentication with MFA if available; no shared admin accounts.
- Role-based access and least privilege.
- Rate limiting for public API routes.
- Input validation and strict file upload allowlists.
- Database migrations reviewed and backed up.
- Audit logs for content changes and privileged actions.
- No sensitive data or exact coordinates in application logs.
- Privacy policy and terms of use before public launch.
- Data minimisation and clear deletion/export behaviour for any future account feature.

## 14. Testing strategy

**Unit tests**
- Prayer calculations and date/time conversions.
- Qibla bearings using fixed test vectors.
- Quran/adhkar data parsers and validators.
- Content manifest signature/checksum verification.
- Reading progress and bookmark state.

**Integration tests**
- Backend release manifest and asset delivery.
- Admin rights/review/publish workflow.
- Content import/validation pipeline.
- Database migrations and rollback.

**Device tests**
- Android low/mid/high-range devices.
- iPhones across supported OS versions.
- Arabic and English localization coverage: every screen, dialog, notification, accessibility label and error state.
- Arabic shaping/diacritics, RTL navigation, English LTR navigation, font fallback, mixed-script strings, localized dates/numbers, and large text.
- Country/region profile tests covering timezone changes, daylight-saving transitions, method changes, high latitudes, and regional Hijri adjustments.
- Compass calibration, rotation, magnetic interference.
- Notifications under battery saver, reboot, permission denial, timezone change, DST transition where applicable.
- Audio interruption/background playback (when audio is introduced).

**Offline tests**
- Fresh install and initial content download.
- Airplane mode after first successful install.
- Interrupted download and resume.
- Corrupted checksum rejection.
- Content update rollback.
- Device restart and database migration.

## 15. Proposed repository layout

```text
project-root/
  README.md
  AGENTS.md
  docs/
    01_PRODUCT_BRIEF.md
    02_PRODUCT_VISION.md
    03_RELIGIOUS_DATA_SOURCES.md
    04_CONTENT_GOVERNANCE.md
    05_TECHNICAL_ARCHITECTURE.md
    06_ROADMAP_AND_VALIDATION.md
    decisions/
  mobile/
  server/
  admin/
  web/                  # public site/browser reader; scope and framework TBD
  content/
    source-registry/
    notices/
    schemas/
    imports/          # gitignored raw/private sources where required
    releases/         # only data whose licence permits repository distribution
  infra/
    docker-compose.yml
    Caddyfile
    backup/
  scripts/
  tests/
```

Do not commit raw religious datasets, font files, audio recordings, API secrets or restricted content to a public repository unless the exact rights and repository visibility have been approved.

## 16. Implementation sequence

1. Audit the VPS, local development setup, available storage and backup capacity.
2. Create repository and document decisions; do not start feature coding yet.
3. Build the source registry and content-governance skeleton before importing sacred content.
4. Create Flutter shell, localization, local SQLite and settings.
5. Implement prayer-time calculator adapter and benchmark suite.
6. Implement Qibla calculation and compass prototype.
7. Implement Quran reader with a rights-cleared source and integrity tests.
8. Implement the first approved adhkar collection.
9. Add notification scheduling after device-level permission/behaviour tests.
10. Deploy minimal NestJS/PostgreSQL/admin services and content release pipeline.
11. Test complete offline workflows.
12. Run closed beta with users and reviewers before public release.
