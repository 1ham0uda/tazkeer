# Product Brief — Islamic Daily Companion

**Product name:** Tazkeer (تذكير), selected by the project owner  
**Public web domain:** `tazkeer.app`, reported purchased by the project owner; registrar/DNS control and deployment remain to be verified  
**Visual direction:** Warm Archive / أثر دافئ, selected by the project owner; four base colors recorded in `docs/09_VISUAL_IDENTITY_BRIEF.md`  
**Document status:** Concept for stakeholder discussion  
**Prepared:** 6 December 2026

## 1. The concept

Build a trustworthy, privacy-conscious Islamic companion app for Android and iOS. It brings together the daily tools a Muslim may need—prayer times, Qibla direction, Quran reading, selected daily adhkar, and reminders—inside one calm, easy-to-use experience.

The product is designed around two commitments:

1. **Religious trust:** content must be traceable to an identified source, have documented reuse rights, and pass an appropriate review process before publication.
2. **User independence:** core features should work offline and should not require the app to continuously send personal location or reading activity to a third party.

This is not intended to be a fatwa service, a source of new religious rulings, or an AI-generated religious knowledge product.

## 2. The problem to validate

Many users currently combine separate apps or websites for prayer times, Quran reading, Qibla, adhkar, and audio. A single app can reduce friction, but combining these functions is not itself a sufficient reason to build another product.

The opportunity must be validated around real user pain:

- Can users trust the accuracy, provenance, and presentation of religious content?
- Do users value having the core experience available without a connection?
- Are existing apps too crowded, ad-heavy, inconsistent, or difficult to configure for local prayer-time conventions?
- Is a privacy-first experience a meaningful reason to choose a new app?
- Which features do users actually use every day, rather than merely say they want?

These are hypotheses, not established market facts. The discovery process must test them before significant development investment.

## 3. Proposed solution

A cross-platform Islamic daily companion, beginning with the public web client and followed by the mobile app, with:

- Daily prayer schedule, next-prayer countdown, calculation settings, and user-controlled local reminders.
- Qibla compass calculated on the device from the user's location and device sensors.
- Quran reader using a separately approved Arabic text source, with bookmarks and reading progress stored locally.
- A curated starter collection of daily adhkar with references and repeat counts where supported by the source.
- Hijri/Gregorian date display, with explicit local adjustment and official sighting updates where applicable.
- An offline-first foundation so that previously installed content and saved user progress remain available without internet access.
- A full public web client at `tazkeer.app` with browser counterparts for the Islamic feature catalogue, alongside product information, app-store links, support and required legal/privacy pages. Feature delivery is staged and browser capabilities may differ from native mobile.

The website has two connected jobs: (1) a reliable public product/support presence that helps users and app-store reviewers understand and contact the project, and (2) a complete browser-accessible product that lets people use the Islamic feature catalogue without installing the app. Web and mobile target the same feature scope, with native mobile better suited to OS-level notifications and some device integrations. Their requirements differ for content rights, privacy, availability, offline use and hardware. The project owner approved the complete existing P0–P2 catalogue in `docs/02_PRODUCT_VISION.md` as target MVP scope across both clients, delivered in stages.

## 4. Global availability, languages, and regional support

**Product availability target:** Make the app available internationally on Android and iOS in every country/territory where the relevant app stores and applicable laws permit distribution. The product is not limited to Egypt. Actual store availability remains subject to each store's country settings, platform rules, and local legal requirements.

**Languages at first public release:** Arabic and English are both mandatory from the first public release, not a later enhancement. Arabic must have complete right-to-left (RTL) layouts and English complete left-to-right (LTR) layouts. Users can choose either language manually; the app may suggest the device language on first launch, but language must remain independent of the user's country or GPS location.

**Regional accuracy:** Global distribution does not mean one prayer-time or Hijri setting is correct everywhere. The app must provide configurable country/region profiles for calculation-method defaults, Asr method, high-latitude rules, timezone/daylight-saving handling, and the relevant Hijri-calendar policy. Egypt is an initial validation profile, not the only supported country. For each country, validate local conventions before claiming official or locally authoritative accuracy. Where no verified local authority profile is available, clearly label calculated results and let users select the calculation method rather than presenting them as an official timetable.

Potential user groups to interview across Arabic- and English-speaking regions include:

1. Everyday users who primarily need prayer times, Qibla, and reminders.
2. Quran readers who care about Arabic script, reading continuity, bookmarks, and offline access.
3. Users who regularly follow morning/evening and post-prayer adhkar.
4. Users who have switched between multiple Islamic apps and can explain what they dislike or trust.
5. Islamic studies teachers, qualified scholars, or content reviewers who can assess sourcing and review workflows.
6. Accessibility-focused users and older users who may have specific reading and navigation needs.

## 5. Approved target MVP scope and staged delivery

The owner-approved target MVP is the complete P0–P2 Islamic feature catalogue in `docs/02_PRODUCT_VISION.md`, implemented first on the public web and then on mobile against shared contracts. P0/P1/P2 labels describe sequencing and prerequisites, not exclusion from the target MVP. This includes the catalogue's Quran, adhkar, prayer and Qibla functions and the later-listed audio, translations/tafsir, hadith, search, calendar, learning, planning/calculation and integration modules. Every feature remains subject to its own content-rights, scholarly, regional, technical, privacy and accessibility release gates. A source described as open source must still be verified for the exact edition and intended distribution/use.

The table below summarizes the foundation and initial usable increment; it does not replace or narrow the full target catalogue in `docs/02_PRODUCT_VISION.md`.

| Area | MVP scope | Release condition |
|---|---|---|
| Prayer times | Five daily prayers plus sunrise display; selectable calculation profile; manual location fallback | Benchmark against the reference set for each enabled regional profile; start with Egypt and add other country profiles after validation |
| Local reminders | Per-prayer enable/disable, selectable notification sound or silent reminder, advance reminder option | Device/OS permission behaviour tested on real devices; do not promise guaranteed exact delivery |
| Qibla | On-device bearing and compass, manual location entry, calibration guidance | Tested on multiple device models; sensor limitations clearly explained |
| Quran | Complete approved Arabic text, surah/ayah navigation, search if validated, bookmarks, continue reading | Exact-text integrity checks pass and source/licence notice is displayed |
| Daily adhkar | A limited reviewed set: morning, evening, and selected post-prayer remembrances | Every item has reference, rights record, and reviewer approval |
| Calendar | Gregorian date and clearly labelled calculated Hijri date; local offset control | Do not present a calculated date as an official moon-sighting announcement |
| Offline mode | Core Quran/adhkar content and user progress available locally | Fresh install, airplane-mode, restore, and content-update tests pass |
| Localization and settings | Complete Arabic and English UI, manual language switch, RTL/LTR, localized date/number formatting, location method, regional profile, calculation method, Asr option and accessibility controls | Every MVP screen and flow is tested in both languages and both layout directions |
| Visual identity and themes | Owner-approved Tazkeer identity and coordinated light/dark themes, with readable text scaling and theme choice independent of locale/location | Both themes reviewed in Arabic RTL and English LTR; actual text/control contrast checked and representative reading screens reviewed before production UI approval |

### Not approved as scope additions / implementation constraints

- AI fatwas, AI-authored tafsir, AI hadith grading, or AI rewriting of Quran/adhkar text.
- Social network, public profiles, leaderboards, or public worship tracking.
- Features outside the approved catalogue in `docs/02_PRODUCT_VISION.md` require separate owner approval before scope is added.
- Catalogue features such as mosque discovery or zakat calculation remain in the target, but cannot ship until the required data source or methodology is lawful, maintainable and reviewed.

## 6. Product principles

- **Trust before breadth:** fewer verified features are better than many uncertain ones.
- **Offline by design:** internet improves updates; it is not a prerequisite for core reading and calculations.
- **Privacy by default:** precise location and worship activity remain on-device unless a later feature has a clear need and explicit user consent.
- **No invented religious authority:** distinguish Quran, hadith, scholarly commentary, translation, and product guidance.
- **Transparent differences:** display the selected prayer calculation method and local calendar policy.
- **Bilingual from day one:** complete Arabic RTL and English LTR experiences, with manual language selection and no language lock based on country.
- **Globally adaptable:** region-specific prayer and calendar settings, validated before being described as locally authoritative.
- **No dark patterns:** no manipulative streaks, guilt messaging, or forced account creation for basic worship tools.

## 7. Trust and operating model

The project needs two independent review tracks:

- **Rights and data review:** confirm the licence or written permission for each text, translation, font, image, and audio recording.
- **Scholarly/content review:** check wording, reference accuracy, classifications, translation, context, and presentation.

The project should appoint at least one qualified reviewer or a small review panel before publishing a curated religious collection. The app must preserve an audit trail showing which content version was approved, by whom, and when.

## 8. Why this product could be different

The proposed differentiation is not “more features.” It is a focused combination of:

- An auditable religious-content pipeline.
- Local-first operation and user-controlled data.
- Clear source attribution and transparent calculation settings.
- A well-designed Quran and daily worship experience without requiring an account.
- Self-hosted content operations and infrastructure controlled by the project.

This positioning is a hypothesis to test with users; it is not yet a proven competitive advantage.

## 9. Non-profit funding and sustainability

The project is non-profit and is not intended to generate profit or distribute returns. The application and website will be free to use, with no advertising inventory, commercial sponsorships, paid subscriptions, download fees, paywalls, or paid feature tiers. External promotional campaigns that invite people to visit the website or install the app may be considered; they are outreach, not ads displayed inside the product. Any campaign budget, tracking, platform, and funding source must follow the project's non-profit financial governance and privacy policy. Do not add advertising pixels or cross-site tracking by default.

Voluntary contributions from individuals, offered as sadaqah, are intended to cover actual project costs: VPS and hosting, domains, storage, backups, development tools, security, maintenance, updates, monitoring, and app-store publishing fees. Contributions must not grant donors special features or influence over religious-content approvals.

Before public fundraising, define the receiving entity/person, legal and tax obligations, expense approval process, separation of project funds, evidence retention, and periodic public reporting. This document does not claim that the project has charitable, waqf, or zakat-collection status.

## 10. What we need from partners

We are looking for feedback and possible collaboration in these areas:

- Product and user research.
- Scholarly review and religious-content governance.
- Rights clearance for Quran editions, translations, tafsir, adhkar material, fonts, and recitations.
- Mobile engineering and quality assurance across Android/iOS devices.
- Arabic typography, accessibility, and UX design.
- Infrastructure/security review and long-term maintenance.
- International distribution plan, country-by-country validation, and transparent voluntary-contribution operations.

## 11. Questions to answer before committing

1. Which user problem is most urgent: daily prayer tools, Quran reading, trusted content, or offline use?
2. Which countries should be included in the first regional validation wave alongside the global distribution target?
3. Which local prayer-time references and comparison tolerances should define acceptance for each validated country profile?
4. Who will approve religious content, and what qualifications are required?
5. Which Quran script/edition and rendering method will be used?
6. Which adhkar collection can be licensed and independently reviewed?
7. Do users value a no-account product, and what would make optional sync worthwhile?
8. What regional validation, localization, and transparent contribution governance are required for a global non-profit release?
9. Which approved feature slices should be implemented first, based on user needs, dependency order, and reviewer/source readiness?
10. Which website pages are required for the first app-store submission, and which exact content assets have cleared browser display, hosting and search-indexing rights for each release increment?
11. What evidence and review are needed before any religious text can be displayed or indexed on the website?

## 12. Proposed next step

Run 12–15 structured interviews with users and 3–5 expert/reviewer conversations. Do not treat polite interest as validation. Record actual current behaviour, frequency of use, problems encountered, app switching, trust concerns, willingness to try the app, and expectations for transparent voluntary contributions. Use the outcomes to prioritize the first delivery slices and refine acceptance criteria; the target feature catalogue is already owner-approved.
