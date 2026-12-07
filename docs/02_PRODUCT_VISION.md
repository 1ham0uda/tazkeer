# Product Vision and Feature Specification

**Status:** Proposed product direction  
**Prepared:** 6 December 2026  
**Product name:** Tazkeer (تذكير), selected by the project owner
**Public web domain:** `tazkeer.app` (reported purchased; DNS/deployment not yet verified)

## 1. Product vision

Create one dependable daily Islamic companion that makes essential worship-related tools easy to access, works reliably offline, respects user privacy, and is transparent about the source and status of every religious content item.

## 2. Product outcomes

The product should help users:

- Know the prayer schedule for their selected location and calculation method.
- Find the Qibla direction using their device.
- Read the Quran and resume where they stopped.
- Access a carefully selected set of daily adhkar.
- Receive reminders they explicitly configure.
- Use core content and personal progress without a constant internet connection.
- Understand where a text comes from and whether it is a Quran text, translation, hadith, scholarly note, or app-generated interface label.

## 3. Main navigation proposal

A simple bottom navigation with five primary destinations:

1. **Home** — next prayer, daily overview, continue reading, quick actions.
2. **Quran** — surahs, reading, search, bookmarks, reading history.
3. **Prayer** — daily timetable, settings, reminders, Qibla access.
4. **Adhkar** — morning/evening/post-prayer collections and counter.
5. **More** — calendar, preferences, sources and credits, help, privacy, future modules.

Do not overpopulate the home screen. Users should be able to reach the Quran, prayer timetable, Qibla, and adhkar with one or two taps.

## 4. Language and internationalization requirements

Arabic and English are both required in the first public release. This is a launch requirement, not a future enhancement.

- Arabic: complete RTL layouts, correct Arabic shaping and diacritics, suitable readable fonts, and correct mirroring of directional navigation elements.
- English: complete LTR layouts, not a partially translated shell.
- First launch: suggest the device language when it is Arabic or English, while always allowing a manual choice and later switching in Settings.
- App language is independent of country, GPS location, prayer-time calculation profile, and calendar region. For example, an Arabic-speaking user in the United Kingdom can use Arabic UI with a UK regional profile.
- Localize dates, numbers, time formats, accessibility labels, onboarding, settings, notifications, errors, and store-facing descriptions. Avoid hard-coded user-facing strings.
- Any English Quran translation, adhkar translation, transliteration, tafsir translation, or hadith translation is a separate content asset. It requires its own edition metadata, rights clearance, and appropriate review. The English interface does not imply that an unlicensed English religious-content translation may be included.
- Preserve the original Arabic Quran and other canonical source text exactly. Never create translations of religious content using an LLM or automatic translation as a substitute for an approved edition.

## 5. Global country and regional support

The product is intended for international distribution, not only for Egypt. Separate the user's interface language from a versioned country/region profile. The regional profile should support, where applicable and verified:

- Country/region code and timezone identifier.
- Default prayer calculation method and its parameters.
- Asr juristic method and high-latitude adjustment rules.
- User-adjustable calculation method and minute offsets.
- Hijri calendar method, official local moon-sighting authority or calendar reference, and dated adjustments.
- A validation status indicating whether the profile has been checked against a recognized local reference.

Do not claim that prayer times or Hijri dates are officially accurate in a country until an appropriate local validation process has been completed. When no verified authority data is available, show the selected calculation method and label the result as calculated/estimated.

## 6. Feature catalogue and priority

### Target MVP scope — owner-approved feature catalogue, delivered in gated stages

The project owner has approved the complete P0, P1 and P2 Islamic feature catalogue below as the **target MVP scope**. “MVP” here means the full initial product ambition across web and mobile, not a promise that every feature or content collection ships on the same date. Work may be staged by dependency and readiness, but features are not excluded merely because they were listed under P1/P2. For each feature, implementation and release remain subject to rights clearance, scholarly approval where applicable, regional validation, privacy/security review, browser/device feasibility, and acceptance criteria. A blocked asset or method may delay that item; it does not authorize replacing it with generated or uncleared material.

The web client is the first implementation surface. Mobile follows against shared feature definitions and data/content contracts. Both clients aim for the same feature catalogue; browser and OS capability differences must be stated feature by feature. Native mobile provides the stronger path for reliable local reminders and device integrations. This is sequencing, not a reduction of the approved feature scope.

### P0 — Core foundation and first usable release

**Prayer times**
- Fajr, Dhuhr, Asr, Maghrib, Isha, plus sunrise as a separate event.
- GPS-based location with explicit permission, plus manual city/coordinate selection.
- A named calculation method and adjustable parameters where allowed.
- Asr calculation setting (standard/Hanafi) where applicable.
- High-latitude handling for relevant geographies.
- Next-prayer countdown, daily table, and clear indication of the selected calculation profile.
- Local reminders with per-prayer switches and silent/notification preferences.

**Qibla**
- Great-circle initial bearing from user coordinates to the Kaaba.
- Compass display using device heading sensors.
- Manual location fallback.
- Calibration/on-screen accuracy guidance.
- A numeric bearing display and a map/line view only if it can be built without a third-party map dependency or is explicitly treated as an optional online enhancement.

**Quran reader**
- All 114 surahs and source-matched ayah numbering.
- Arabic text displayed without altering stored canonical content.
- Surah and ayah navigation.
- Reading position and bookmarks stored locally.
- Optional reading goals only if users find them useful; avoid guilt-based streak mechanics.
- Text size and display controls that do not alter the canonical source text.

**Daily adhkar**
- Morning and evening collections.
- Selected post-prayer remembrances.
- Arabic text, source/reference, count where source-supported, and translation/transliteration only when separately cleared.
- Tap counter and reset behaviour.
- Clear distinction between source text and explanatory note.

**Offline and privacy**
- Core text content stored locally after initial installation or download.
- No login required for core features.
- No precise location transmission to backend by default.
- User bookmarks and reading activity stored locally by default.

**Public website and browser client (web-first implementation)**
- Publish a stable, mobile-friendly public site on `tazkeer.app` with an accurate product overview, feature/scope description, app-store links when available, support/contact route, privacy policy, terms where applicable, and source/attribution information for any public content.
- Provide Arabic and English versions for core public pages, with separate language URLs and language selection independent of location. Include accessible RTL/LTR layouts.
- Implement browser counterparts for the approved product features, including prayer times, Qibla bearing/compass where browser sensors permit, Quran, adhkar and the remaining catalogue. Mark browser capability limits clearly and offer manual alternatives where sensors or notifications are unavailable.
- The web client may display/index/cache/download only the exact content editions whose rights permit those web uses. “Open source” is not sufficient by itself: verify the asset's exact licence, provenance, edition, attribution, hosting, indexing/snippet, caching and offline redistribution terms. Mobile rights do not imply web rights.
- Do not treat search traffic as evidence that a content asset may be published. Do not expose restricted provider APIs or create public copies that their terms prohibit.

### P1 — Target MVP features delivered after core foundation or prerequisites

- Audio recitation after rights clearance, with streaming and user-initiated offline downloads.
- Word-level or verse-level audio synchronisation where accurate timing data is licensed.
- Tafsir and translations after edition-specific rights and scholarly review.
- Expanded adhkar categories: sleep, waking, travel, entering/leaving home, eating, ablution, distress, and other sourced occasions.
- Hijri calendar with official regional adjustment workflow.
- Reading plans and khatma planner.
- Optional encrypted cross-device backup/sync after threat modelling and privacy review.
- App widgets and lock-screen conveniences, where permitted by each OS.

### P2 — Target MVP features delivered after their prerequisites

- Hadith library with per-collection rights and grading provenance.
- Search across Quran and approved supporting content.
- More reciters and translations.
- Ramadan planner, fasting tracker, and optional qada tracking.
- Zakat calculator with a documented, reviewed methodology and explicit assumptions.
- Names of Allah module with careful references and reviewed meanings.
- Prayer learning guides, children’s learning mode, and accessibility enhancements.
- Mosque discovery only if a reliable, licensed and maintained geographic source is identified.
- Wearables and car integrations.

### Public web experience — approved product direction, phased delivery

The public website is both the public information surface and a full browser client. Delivery is phased so that trust/legal pages and the first usable tools can ship before every catalogue module, but the target is parity with the approved feature catalogue, subject to the platform-specific limits recorded above.

1. **Public product/support site:** product description, app download links, support/contact, privacy, terms, accessibility statement if adopted, project/non-profit transparency, and source/rights credits. These pages should be ready before store submission and remain available while the app is distributed.
2. **Discoverable public content:** selected source-backed pages may be indexed only after content-specific web redistribution and indexing rights, scholarly approval, language edition metadata, correction/withdrawal workflow, and canonical text integrity checks are complete. Search result snippets and caches are part of the exposure model and must be considered in the rights review.
3. **Browser product features:** deliver the web counterparts in staged increments. Define offline expectations, accessibility, RTL/LTR, privacy, reliability, sensor/notification fallbacks and content update acceptance criteria for each. It must not expose account or location data unnecessarily.

Search visibility is an intended outcome, not a guaranteed result or a reason to generate large numbers of thin or repetitive pages. Publish useful, clearly sourced pages with descriptive titles, stable URLs, accurate language metadata and crawl controls. Keep internal search results and parameter-generated duplicates out of indexing unless there is a reviewed reason to expose them. Never manipulate search or app-store ranking.

## 7. Features that require special caution

- **Prayer tracking:** optional and local-only by default. Do not infer missed prayers or make moral judgments.
- **Fasting tracker:** personal data; keep local-only unless a user opts into sync.
- **Qada calculations:** do not supply a single universal religious ruling. Any calculation must be described as a user record/calculator, not a fatwa.
- **Zakat calculator:** included in the target MVP catalogue, but release is blocked until its methodology, nisab basis, asset rules, currency handling, jurisdiction scope, and explanatory language are documented and reviewed.
- **Hadith grading:** preserve the named grader/source and do not collapse differences into a single “AI verified” result.
- **Tafsir:** always label author/work, edition, publisher/source, and translation; do not mix commentary into the Quran text layer.
- **Prayer notifications:** device power and OS policies can delay or suppress alerts; communicate this honestly.

## 8. Primary user journeys

### Journey A — First launch

1. App suggests Arabic or English based on the device setting, then lets the user confirm or manually choose either language.
2. User can change the app language at any time without changing the selected country or prayer settings.
3. App explains location use and offers “Use my location” or “Choose manually.”
4. User chooses the region/city and a locally appropriate prayer calculation profile.
4. App calculates today's schedule locally and explains notification permissions.
5. User can skip account creation because no account is required for basic use.

### Journey B — Read Quran offline

1. User opens the Quran tab.
2. App loads the approved locally installed Arabic text.
3. User chooses a surah or resumes a previous position.
4. Bookmark and reading position persist locally.
5. App continues to work in airplane mode.

### Journey C — Complete morning adhkar

1. User opens the morning collection.
2. Each item shows Arabic text, reference, and approved repeat count.
3. User increments the local counter.
4. Completion is stored locally.
5. The app does not generate a new religious claim or modify the text.

### Journey D — Qibla

1. User selects current or manual location.
2. App calculates the bearing to the Kaaba.
3. Sensor heading is combined with the bearing.
4. UI displays a calibration hint if sensor confidence is poor.
5. Qibla still works without server connectivity.

## 9. Experience and design principles

- Complete Arabic RTL and English LTR interfaces from the first public release; keep language selection independent from region/location.
- Do not use decorative Arabic calligraphy where it harms legibility of scripture.
- Separate Quran text from translation and tafsir visually and semantically.
- Dark mode and adjustable text size.
- Provide coordinated light and dark themes from the first public release. The user can choose either theme; following the operating-system setting is a proposed default/third preference.
- Support screen readers and adequate contrast.
- Minimise decorative motion and distracting gamification.
- No ads, paid subscriptions, paywalls, or commercial promotions anywhere in the app. The project is non-profit and supported by voluntary contributions for operating costs.
- Provide clear error states: location unavailable, sensor unreliable, content update unavailable, source not loaded.

## 10. Competitive landscape — initial desk scan

This is a qualitative feature scan, not a complete competitive analysis or proof of market demand.

| Product | What to study | Product lesson |
|---|---|---|
| Muslim Pro | Broad suite: Quran, prayer, Qibla, adhkar, calendar, extra discovery features | Users may expect an all-in-one set, but breadth creates complexity |
| Muslim Pillars | Simpler worship-focused experience and reminders | A calm, focused interface can be a differentiator |
| Quran Majeed | Quran-centred reading, translations, tafsir, audio and reading tools | Quran reader quality should be treated as a core product, not a secondary tab |
| Salatuk | Prayer-time focus, calculation settings, Qibla | Local calculation configuration matters |
| Ummah Library | Open-source, local-first Quran and Islamic knowledge ecosystem | Study its data attribution, local-first choices, feature taxonomy and open-source architecture; do not assume its app licence gives rights to all underlying datasets |

Links for further competitor review:
- Muslim Pro: https://www.muslimpro.com/
- Muslim Pillars: https://muslimpillars.com/
- Quran Majeed: https://quranmajeed.com/features/
- Salatuk: https://play.google.com/store/apps/details?id=com.masarat.salati
- Ummah Library: https://github.com/UmmahLibrary/ummah-library

For each competitor, the discovery team should test current Android/iOS versions directly and record: onboarding, offline behaviour, app size, ads/subscriptions, notification controls, prayer calculation choices, Arabic rendering, Quran navigation, accessibility, and user complaints. Store descriptions are not sufficient evidence of actual behaviour.

## 11. Product success measures

Do not optimise only for installs. Proposed measures:

**Trust and content quality**
- 100% of published religious content has a recorded source, rights status, and approval state.
- Zero known canonical Quran text mismatches in the release test corpus.
- All unresolved content reports are acknowledged and triaged through a documented process.

**Core task reliability**
- Every first-release screen, notification, accessibility label, and error state is available in Arabic RTL and English LTR.
- Prayer-time calculation passes an agreed benchmark corpus for each country/region profile marked as validated; unvalidated profiles are clearly labelled as calculated/estimated.
- Qibla bearing tests pass known-coordinate test vectors.
- Quran and adhkar reading work in airplane mode after content has been installed.
- Notification scheduling is tested on a representative Android/iOS device matrix and documented with known limitations.

**User value**
- First-week activation for at least one core feature.
- Repeat use of prayer, Quran, or adhkar features.
- Qualitative satisfaction and trust ratings collected from research participants.
- Retention and feature adoption segmented by user goal, not by sensitive religious profiling.

Targets must be set after baseline discovery; do not invent arbitrary targets before testing.

## 12. Open product questions

- Are Arabic RTL and English LTR both complete across every first-release screen, notification, accessibility label, and error state?
- Should the first Quran implementation show verse-by-verse text only or full Madani page rendering?
- Which Quran font/script is selected, and what are its redistribution/embedding terms?
- Which audio editions/recordings can be cleared for the intended web and mobile uses, and in what implementation sequence?
- Which local prayer-time and Hijri references should be used to validate each initial country/region profile, and what tolerance is acceptable?
- Should local notification sounds include full adhan recordings, and are those recordings separately licensed?
- Which user data, if any, should be synchronised across devices?
- What level of financial transparency would users expect from a non-profit project supported by voluntary contributions?
- Which web feature slices should be implemented first, based on user value, shared contracts, reviewer capacity and readiness?
- Which exact religious assets have rights that permit public web display, search indexing, snippets, caching and browser use, separately from mobile-app distribution?
- What minimal, privacy-preserving measurement (if any) is needed to understand web discovery and campaign effectiveness? No worship activity or religious search history should be profiled.

## 13. Public website principles

- Use Tazkeer (تذكير) consistently; do not imply trademark registration or legal clearance before it is checked.
- Treat `tazkeer.app` as owner-reported purchased. Verify registrar control, DNS, TLS, renewal ownership, domain email, and deployment ownership before publishing; do not store registrar credentials in the repository.
- Describe browser and native capabilities accurately as each feature ships; do not imply that a browser can provide an OS capability that the active browser/device does not support.
- Keep app-specific utility substantial enough to stand on its own; the iOS app must not be only a repackaged website.
- Make privacy, contact and support links easy to find and keep them functional. Store listings and website privacy statements must match actual app and web data practices.
- Keep public content correction and takedown workflows connected to the source registry and release version.
- External campaigns to promote the app may be considered under non-profit financial governance. No ad placements, commercial sponsorship, paid tier, or ad-tech SDK is part of the product direction.

## 14. Visual identity and theme direction

The product name Tazkeer (تذكير) and the **Warm Archive / أثر دافئ** visual direction are selected by the owner. The selected foundation colors are clay `#BD9278`, deep plum `#30252D`, warm paper `#F3EDE7`, and plum `#503C4B`. The final logo/app icon, derived semantic theme tokens, typography, iconography and component language are still under review. Do not mix in assets from the conflicting Quiet Index alternative.

The owner's theme requirement is two coordinated schemes: light and dark. Both should feel calm and suitable for a spiritual reading companion, remain comfortable for extended reading, and preserve a consistent identity across Arabic RTL and English LTR. “Comfortable” is a user-experience goal to validate; no color combination can be assumed comfortable for everyone.

Design work before screen implementation should refine and validate the selected direction, producing:

- A compact identity brief: audience, qualities to communicate, visual references, differentiation, and motifs to avoid.
- Logo/app icon directions for Arabic and Latin contexts, including small-size legibility and use on light/dark surfaces. Trademark status remains unverified.
- UI typography and font fallback decisions for Arabic and English, with font licensing recorded. Quran type/rendering assets remain separately governed and must not be treated as ordinary brand fonts.
- Semantic design tokens for brand accents, backgrounds/surfaces, primary and secondary text, borders, controls, focus, links, and status states.
- Matched light and dark palettes with tested text, icon, control, selected, disabled, error, warning and success states; the dark theme must be designed deliberately rather than produced by mechanically inverting the light theme.
- A theme preference proposal: Light, Dark, and optionally System/Automatic. The theme must not depend on language, country or location.
- Representative prototypes for home/prayer, Quran reading and settings, checked in both themes, Arabic and English, small and large text, and common accessibility settings.
- Contrast and accessibility results, plus review feedback from users who read for longer periods and users with low vision or color-vision differences.

Use WCAG 2.2 AA contrast as a baseline for web interfaces and a reference for shared visual tokens: normal text 4.5:1, large text 3:1, and non-text controls/indicators generally 3:1 against adjacent colors where the criterion applies. Do not rely on hue alone to communicate state; pair colors with labels, shapes or icons. Verify each actual foreground/background pair in both themes, including Arabic scripture display and interactive controls. The color contrast ratios are not a guarantee of comfort and do not replace user review.

The four base colors are owner-selected; the supporting theme colors and logo currently in `design/identity/` are implementation drafts, not owner-approved final assets. Record any approved refinements in the design-system document before implementing production screens.
