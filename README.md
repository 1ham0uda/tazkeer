# Islamic Companion App — Project Foundation Pack

**Status:** Discovery and pre-development draft  
**Prepared:** 6 December 2026  
**Product name:** Tazkeer (تذكير), selected by the project owner  
**Public web domain:** `tazkeer.app` (reported purchased by the project owner; DNS and deployment are not yet verified)  
**Availability and languages:** Global distribution is the product target, with Arabic and English supported from the first public release. Regional prayer-time and Hijri-calendar correctness must be validated country by country; Egypt is one initial reference profile, not the product's only market.

## Purpose

This pack is the starting reference for discussing the product with potential partners, validating the concept with users and subject-matter reviewers, and briefing an AI coding agent before implementation.

It is intentionally a **decision-ready draft, not a claim that all decisions have been approved**. Anything involving religious content, content rights, prayer-time methodology, notification reliability, user privacy, or production infrastructure must pass the gates described in the relevant documents.

## Documents

| File | Purpose | Primary audience |
|---|---|---|
| `docs/01_PRODUCT_BRIEF.md` | Concise concept and partner discussion brief | Potential partners, advisors, reviewers |
| `docs/02_PRODUCT_VISION.md` | Product scope, users, features, UX principles, success measures | Product team, designers, partners |
| `docs/03_RELIGIOUS_DATA_SOURCES.md` | Source register, licensing status, constraints, and recommended data strategy | Product, engineering, content/legal reviewers |
| `docs/11_OPEN_SOURCE_SOURCE_RESEARCH.md` | Dated research map from the approved feature catalogue to candidate open/free data sources and their conditions | Product, engineering, content/legal reviewers |
| `docs/12_CONTENT_DATA_IMPORT.md` | Initial source snapshots, local PostgreSQL schema/import, validation results, and data still missing | Engineering, product, content/rights reviewers |
| `docs/13_DATA_COMPLETENESS_REGISTER.md` | Feature-by-feature inventory of loaded data, gaps, source/API options, and completeness decisions | Product, engineering, content/rights reviewers |
| `docs/14_SOURCES_AND_CREDITS_DRAFT.md` | Draft Arabic/English content for the public sources and credits page | Product owner, rights reviewer |
| `web/` | Public website (Next.js, Arabic/English, light/dark). Pre-launch preview; see `web/README.md` | Engineering, product owner |
| `docs/decisions/` | Short ADRs for material technical choices (status: Proposed until owner approval) | Product owner, engineering |
| `docs/04_CONTENT_GOVERNANCE.md` | Religious-content review, provenance, versioning, release controls | Scholars/reviewers, content operations, engineering |
| `docs/05_TECHNICAL_ARCHITECTURE.md` | Proposed mobile, backend, data, offline, and deployment architecture | Engineers and AI coding agents |
| `docs/06_ROADMAP_AND_VALIDATION.md` | Discovery plan, interview guide, scope gates, and open decisions | Founders, partners, product lead |
| `docs/07_IMPLEMENTATION_PLAN.md` | Proposed phase-by-phase technical implementation plan | Project owner, product and engineering |
| `docs/08_PUBLIC_WEB_PLAN.md` | Public website purpose, content boundaries, discovery, store-support requirements, and delivery gates | Product, engineering, content/rights, privacy and operations |
| `docs/09_VISUAL_IDENTITY_BRIEF.md` | Selected Warm Archive identity, theme tokens, draft logo and design approval gates | Project owner, design, accessibility and engineering |
| `design/identity/README.md` | Active identity workspace, archived source files, logos, theme tokens and mockups | Design and engineering |
| `AGENTS.md` | Persistent rules for AI coding agents working in this repository | AI coding agents and developers |
| `AI_START_PROMPT.md` | Copy/paste prompt for the first AI-assisted project session | Project owner / AI coding agent |

## Current working direction

- Build a cross-platform mobile app using **Flutter** for Android and iOS, with **Arabic and English available from the first public release**. Arabic must use correct RTL layout; English must use correct LTR layout.
- Treat app language and regional settings as separate choices: a user may use Arabic in a non-Arabic country or English in an Arabic-speaking country. Provide a manual language switch and a device-language suggestion.
- Design for global use from day one. Country/region profiles must hold prayer-calculation defaults, Asr method, high-latitude rules, timezone handling, and Hijri-calendar policy where verified. Do not assume Egypt's settings apply worldwide.
- Use a **local-first / offline-first** product design. Reading, prayer-time calculation, Qibla, saved progress, and approved core content must continue to work without an internet connection after the required content has been installed or downloaded.
- Keep the application backend and content administration on infrastructure controlled by the project. The initial backend is a modular monolith, not a microservices system.
- Proposed backend stack: **NestJS + PostgreSQL + Next.js admin dashboard + Docker Compose + Caddy**.
- Proposed on-device database: **SQLite through Drift**.
- Use local device calculations for prayer times and Qibla. Do not send precise user coordinates to the server by default.
- Treat every religious text, translation, recitation, font, tafsir, grading, and explanation as a separately sourced asset with its own rights and review status.
- Do not use generative AI to create, rewrite, grade, or silently correct religious content.
- The product is non-profit: no advertising inventory or placements inside the app or website, paid subscriptions, paywalls, commercial sponsorships, or paid feature tiers. External campaigns to encourage visits or installs may be considered under privacy and non-profit financial governance. Voluntary individual contributions are intended to fund documented operating and maintenance costs; fundraising governance and legal setup must be reviewed before collection.
- The project owner has selected **Tazkeer (تذكير)** and reports that **tazkeer.app** has been purchased. The site is planned as a public product and support presence, an app discovery/download destination, and a possible browser experience for a separately approved subset of content. Confirm registrar/DNS control and legal/trademark status before launch; do not make infrastructure changes based on the purchase statement alone.
- Coordinated light and dark themes are required. The owner selected Warm Archive and its four foundation colors; derived dark/light tokens and the framed-page logo are drafts. See `docs/09_VISUAL_IDENTITY_BRIEF.md` and `design/identity/` for the active assets and preserved source package.
- External promotional campaigns to encourage website visits and app installs may be considered under the non-profit's governance. The product will not show advertising inventory, paid placements, commercial sponsorships, subscriptions, paywalls, or paid feature tiers. Campaign tracking must follow the project's privacy rules.

## Important distinction

**Open-source code, openly accessible data, free API access, and permission to redistribute content are four different things.** A repository's software licence does not automatically license every data file, translation, recitation, font, or book excerpt in that repository. Review `docs/03_RELIGIOUS_DATA_SOURCES.md` before importing any content.

## Decision status convention

- **Proposed:** recommended direction, not yet approved by the project owner.
- **Candidate — verify:** plausible source or technology; further checks required.
- **Blocked:** must not ship until a stated requirement is satisfied.
- **Approved:** only use this status after explicit project approval and recorded evidence.

## How to use this pack

1. Share `docs/01_PRODUCT_BRIEF.md` with potential partners and advisors.
2. Use `docs/02_PRODUCT_VISION.md` and `docs/06_ROADMAP_AND_VALIDATION.md` to conduct user and partner interviews.
3. Ask a qualified reviewer to assess `docs/03_RELIGIOUS_DATA_SOURCES.md` and `docs/04_CONTENT_GOVERNANCE.md` before any religious content is approved.
4. Give the full pack, especially `AGENTS.md`, to the AI coding agent.
5. Start with a technical environment audit and a prototype plan. Do not begin production implementation until the open decisions and content gates are resolved. The public website has its own content-rights and privacy gates; app approval requirements do not automatically clear a website page for search indexing.

## Source currency

The initial source register was checked on 6 December 2026; the expanded open-data research map was checked on 8 December 2026. Provider terms, repositories, package versions, and app-store rules can change. Re-check primary sources before release and preserve a dated copy or commit hash of every approved licence and source record.
