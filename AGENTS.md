# AI Agent and Developer Working Rules

This file is mandatory project guidance for any AI coding agent or developer working in this repository.

## 1. Read the project context first

Before making changes, read:

1. `README.md`
2. `docs/01_PRODUCT_BRIEF.md` (or root-level equivalent if files have not yet been moved)
3. `docs/02_PRODUCT_VISION.md`
4. `docs/03_RELIGIOUS_DATA_SOURCES.md`
5. `docs/04_CONTENT_GOVERNANCE.md`
6. `docs/05_TECHNICAL_ARCHITECTURE.md`
7. `docs/06_ROADMAP_AND_VALIDATION.md`
8. `docs/07_IMPLEMENTATION_PLAN.md`
9. `docs/08_PUBLIC_WEB_PLAN.md`
10. `docs/09_VISUAL_IDENTITY_BRIEF.md`

If documents are still at the repository root, read them there. Do not assume a directory structure has already been created.

## 2. Project identity and scope

- Product name: **Tazkeer (تذكير)**, selected by the project owner. Use this name in project-facing planning and product documentation. Do not create a logo, visual identity, trademark claim, or additional brand variants without owner direction.
- Public web domain: **tazkeer.app**, reported purchased by the project owner. Treat DNS, registrar control, deployment, and legal/trademark checks as unverified until separately confirmed. Do not make DNS or registrar changes unless explicitly requested.
- The mobile app is Expo (React Native) with TypeScript, sharing plain logic with the website through `packages/core` (ADR 0018, owner-approved). The backend is the existing Next.js API; the database is PostgreSQL; the on-device database is SQLite via `expo-sqlite`. The mobile plan is `docs/16_MOBILE_APP_PLAN.md`.
- The admin dashboard remains a proposed decision until the project owner approves it.
- The product is an Islamic daily companion focused on prayer times, Qibla, Quran reading, selected adhkar, and offline use.
- Global distribution is the product target; Egypt is one initial validation profile, not the only supported country. Regional correctness must be validated country by country.
- Arabic and English are mandatory application UI languages from the first public release. Arabic must be fully RTL; English must be fully LTR. This is not optional or deferred.
- Do not expand MVP scope without explicit approval.
- The project owner approved a web-first delivery strategy: the public website is a full product client intended to offer the same Islamic feature catalogue as mobile, subject to browser/device capability limits. Native mobile remains the better surface for OS-level notifications and device integrations. The website is not only a marketing/support site.
- The project owner approved the existing P0–P2 Islamic feature catalogue in `docs/02_PRODUCT_VISION.md` as the target MVP scope. Delivery may be sequenced; rights, scholarly, regional-validation, and technical gates still apply to every feature and asset. This does not authorize adding features outside that catalogue.
- Plan the web and mobile clients around shared feature definitions, stable content IDs, versioned release manifests, and API/data contracts so parallel implementation does not create incompatible behavior. Web-first does not make the VPS a runtime dependency for previously installed mobile content or local calculations.
- Coordinated light and dark themes are required. The owner selected the **Warm Archive** direction and its four base colors; supporting theme tokens are drafts; the owner chose the arched-page logo (`design/identity/logos/v2/`, 9 December 2026), while store artwork, type choices and production UI approval remain open. Follow `docs/09_VISUAL_IDENTITY_BRIEF.md` and `design/identity/README.md`; do not mix in Quiet Index assets.
- Do not publish religious content on the public website for search visibility unless that exact asset is cleared for public web display, indexing, snippets, and the applicable redistribution model, and has passed the required scholarly review. Search visibility is not a rights exception.

## 3. Religious content safety — highest priority

- Never generate, rewrite, paraphrase, complete, vocalise, correct, translate, grade, or infer Quran, hadith, dua, adhkar, tafsir, or religious rulings.
- Never use an LLM to decide if a hadith is authentic or to issue a fatwa.
- Never modify canonical Quran text. Do not run formatting, Unicode normalisation, spellcheck, transliteration, or code-generation steps that alter the stored source text.
- Do not use AI-generated test fixtures that look like genuine religious text. Use clearly synthetic placeholders such as `TEST_TEXT_DO_NOT_SHIP` in tests.
- Do not import a religious dataset simply because it is available on GitHub or returned by a public API.
- Do not treat a repository code licence as a licence for every dataset, translation, audio file, font or book excerpt in it.
- Before downloading or bundling any religious asset, verify the exact source, licence, redistribution rights, permitted non-profit use, offline rights, attribution requirements and review state in `03_RELIGIOUS_DATA_SOURCES.md`. Non-profit status does not remove copyright or redistribution restrictions.
- If rights or provenance are unclear, stop and report the blocker. Do not work around it by scraping, mirroring, or using a different URL.
- Rights approval and scholarly approval are separate. An engineer or AI agent cannot mark either as approved.
- All religious content in production must have source metadata, version/checksum, licence record, attribution record and the required reviewer approval.

## 4. Source and provider compliance

- Quran Foundation content is governed by its current developer terms. Do not assume it can be permanently mirrored, bundled or redistributed. Content Sync, seven-day sync obligations, audio restrictions and AI/ML restrictions must be followed where applicable.
- Tanzil Quran text must remain verbatim and carry its required source notice/link.
- Hadith datasets must be cleared per collection and per translation/edition.
- Recitation audio and Quran fonts must be cleared as separate assets.
- Do not scrape official Egyptian prayer timetable pages at scale. Use them as a permitted benchmark or seek written data-use permission.
- Before using a new provider/package, inspect current documentation, licence, release/maintenance status and terms. Record the result and date.

## 5. Architecture rules

- Prefer offline-first and on-device execution for prayer calculations, Qibla, local reminders, reading progress, bookmarks and counters.
- Do not send precise user coordinates, prayer history, reading history or worship activity to the server by default.
- Do not make the backend a runtime dependency for opening already installed Quran/adhkar content.
- Use a modular monolith first. No microservices, Kubernetes, Redis, message bus, analytics provider, remote push service or AI integration unless a concrete requirement and owner approval justify it.
- Do not add Firebase, Supabase, OneSignal, hosted databases, external storage SaaS, or third-party APIs as default dependencies. The project intends to control its backend and content delivery.
- Local operating-system services and app stores are unavoidable platform dependencies; document their limitations accurately.
- Use secure defaults: HTTPS, least privilege, secret separation, validation, audit logs, backups and tested restore procedures.
- Never commit secrets, credentials, private user data, restricted datasets, unapproved fonts, or unlicensed recordings.
- Treat website analytics, advertising pixels, cookies, search-query logs, and web server logs as data collection that needs a documented purpose, minimisation, retention policy, and privacy review. Never infer or profile religious activity from searches or reading.

## 6. Implementation workflow

For every task:

1. Read the relevant product, architecture and governance requirements.
2. Inspect the existing repository before changing it.
3. State the intended change and affected modules in a short plan.
4. Check whether it touches religious content, rights, location, notifications, authentication or user data.
5. If it does, identify required review/approval before implementation.
6. Implement the smallest coherent change.
7. Add or update automated tests.
8. Run formatter, static analysis, unit tests and relevant integration/device tests available in the environment.
9. Report exactly what was changed, which commands/tests ran, their results, and any unverified assumptions.
10. Update the relevant documentation and decision register.

Do not claim a test passed if it was not run. Do not claim a feature works on iOS/Android solely because it compiles on one platform.

## 7. Code quality requirements

- Use feature-oriented modules and clear dependency boundaries.
- Keep business logic out of UI widgets/controllers.
- Use typed models and schema validation at data boundaries.
- Add database migrations for schema changes.
- Use stable IDs for sourced content.
- Keep canonical source text, search indexes, display annotations and translations separate.
- Make sync/import operations idempotent and checksum-verified.
- Provide rollback for content releases.
- Use clear error states for offline, permission-denied, sensor-unavailable and corrupted-content scenarios.
- Avoid unnecessary dependencies and pin compatible versions.

## 8. User experience requirements

- Complete Arabic RTL and English LTR support from the first public release. Test every screen and flow in both languages. The app language must be independent of country, GPS location, and prayer/calendar region settings.
- Do not assume Egypt's prayer-time or Hijri-calendar profile applies worldwide. Use versioned country/region profiles and label unvalidated calculations clearly.
- Quran display must prioritise legibility and exact text rendering.
- Do not display translations as if they were the original Arabic text. UI translation is separate from religious-content translation; never machine-translate Quran, hadith, adhkar, dua, or tafsir for production.
- Do not use guilt, fear, shame, or manipulative streak mechanics to drive engagement.
- Explain location and notification permissions at the point of need.
- Provide manual alternatives when location or sensors are unavailable.
- Do not promise guaranteed prayer-alert delivery; OS policies can delay or suppress notifications.

## 9. Documentation and decision rules

- Record material technical choices in `docs/decisions/` as short ADRs.
- Use `Proposed`, `Candidate — verify`, `Blocked`, or `Approved` consistently.
- Only the project owner can approve product scope and technology decisions.
- Only designated rights reviewers can clear licences.
- Only designated scholarly reviewers can approve religious content.
- If two documents conflict, do not guess. Identify the conflict, cite both locations, and ask for an owner decision before making an irreversible implementation choice.

## 10. First task for a new coding agent

Do not immediately start building all screens. First:

- Audit the development environment and VPS without exposing secrets.
- Map the current repository state (or confirm it is empty/new).
- Create a dependency/licence check plan.
- Produce a phase-by-phase technical implementation plan based on these documents.
- Identify unresolved blockers and required human approvals.
- Propose a small proof of concept for prayer calculation, Qibla, Quran rendering and offline data.
- Wait for project-owner approval before creating the production application scaffold or importing real religious content.
