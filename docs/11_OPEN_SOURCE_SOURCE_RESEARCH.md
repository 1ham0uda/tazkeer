# Open Data and Source Research for the Tazkeer Target MVP

**Status:** Dated research map; it grants no rights or scholarly approval  
**Checked:** 8 December 2026  
**Scope:** The approved P0–P2 feature catalogue in `docs/02_PRODUCT_VISION.md`, for a self-hosted public website and mobile apps  
**Owners:** Project owner, rights reviewer, scholarly reviewers, engineering

## 1. Purpose and limits

This document maps the sources found for the product's current target feature catalogue. It is a shortlist for source-by-source due diligence, not a claim that every item is legally open, verified, authoritative for every region, or ready to ship. “Free to access,” “downloadable,” “open-source software,” “open data,” and “permission to redistribute” are distinct conditions.

No datasets were downloaded, mirrored, or imported during the research pass itself. The later initial source snapshot and local PostgreSQL import are recorded separately in `docs/12_CONTENT_DATA_IMPORT.md`. Every religious text, translation, commentary, grading, recording, font, and religious explanation still needs its own source/version, attribution, integrity controls, and any required approval. Mobile use, private offline storage, VPS hosting, public web display, public caching, search indexing/snippets, and user downloads remain distinct use conditions.

The application is intended to be self-hosted on the project's VPS, and core reading/calculation should work offline. This makes terms that require a live third-party API or continuing provider sync an architectural trade-off rather than a drop-in dataset.

## 2. Executive assessment

### Strong first candidates for the rights/reviewer queue

1. **Arabic Quran text:** Tanzil's exact release, verbatim, subject to its attribution and no-change conditions. Verify the file and notice before selecting it.
2. **Quran structure and supporting Quran resources:** Quranpedia publishes versioned dumps and per-file licence data. The official policy permits use inside apps without attribution, but republication of a database requires credit/version; it explicitly requires removing content later withdrawn for copyright and keeping the copy current. Review each exact file/license/provenance and do not treat the catalogue as one cleared work.
3. **Quran translations:** QuranEnc offers named, versioned translations and downloadable formats under published conditions. Select individual editions only; preserve their text and metadata and comply with source/update rules. Rights for translations do not automatically cover the Arabic base text, tafsir, audio, or fonts.
4. **A limited hadith/educational selection:** HadeethEnc offers downloadable material in many languages under conditions requiring unchanged content, source/version attribution, version metadata, updates, and no inappropriate ads. Its published conditions are about translated content; confirm the exact Arabic originals, explanatory material, grading metadata, web/offline use, and chosen editions before adoption.
5. **Prayer calculations and geographic support:** use maintained calculation code and public geography/time-zone data as inputs, not as religious authorities. Validate each regional profile against an allowed local reference.
6. **Quran font and analysis:** Amiri Quran (OFL, confirm the exact repository release/license and glyph coverage) and the Quranic Arabic Corpus (GPL terms, verbatim annotation file, attribution/update link) are candidates for separate technical/legal review.

### Research-only, restricted, or blocked until further evidence

- **QUL/Tarteel** is a useful discovery/catalogue for scripts, translations, recitations, tafsir, and layouts, but every resource has its own licence. QUL says it has no API currently. Do not infer an umbrella licence from the platform.
- **Seen-Arabic and Fitrahive adhkar repositories** are useful leads. Repository MIT files do not prove rights to quoted source texts, translations, recordings, or explanatory fields. Trace each entry to a precise work/edition and get scholarly review.
- **Fawaz hadith API**: the repository software licence does not license all source books, translations, and grading metadata; keep it research-only until an edition-level rights matrix is complete.
- **Sunnah.com** is a source/reference and has an API application process, but it does not provide a general offline dump and warns against scraping/mass reproduction. Do not use it as a bulk mirror without written permission.
- **Quran Foundation** is a provider-terms integration, not an open data source. Content Sync has ongoing sync requirements; ordinary API responses cannot be treated as a permanent mirror; audio has separate restrictions. Consider only if the owner accepts this dependency and compliance model.
- **EveryAyah / other recitation sites**: no blanket recording permission established. Clear each recording, reciter, publisher, timing file, stream, cache, and offline use separately.
- **OpenStreetMap** can support optional mosque discovery under ODbL attribution/share-alike and operational requirements. It is not necessarily complete or an authoritative mosque register; do not rely on public tile/Overpass services as production infrastructure.
- **OpenITI** and similar historical-text corpora are discovery/research sources, not a blanket production feed. Many records carry non-commercial/share-alike or third-party restrictions.

## 3. Feature-to-source map

| Product data need | Useful source(s) found | Research classification | Tazkeer decision / next check |
|---|---|---|---|
| Complete Arabic Quran text, verse numbering and surah navigation | Tanzil; Quranpedia per-mushaf dumps/API | Tanzil: candidate under explicit verbatim-copy terms. Quranpedia: conditional versioned data with per-file licences and removal/update rules. | Compare exact Hafs/Uthmani releases and numbering. Select one canonical source; preserve original bytes and SHA-256. Do not blend editions. Record exact app, VPS, public-web and offline rights separately. Scholarly/text integrity review required. |
| Quran page layout, scripts, tajweed/word positions | QUL resource catalogue; Quranpedia mushaf metadata/fonts/images; publisher-authorized KFGQPC assets | Per-resource review; not blanket-cleared. | Select only if page-mode requirement is approved for the slice. Inspect exact licence, source/edition correspondence, rendering conditions, and permitted web/app/offline use. |
| Quran translations and transliteration | QuranEnc named editions; QUL resource catalogue; Quranpedia translation resources; Quran Foundation API | QuranEnc: conditional per edition. QUL/Quranpedia: per-resource terms. Quran Foundation: restricted provider terms. | First release UI Arabic/English does not require translating Quran text. Pick named translations only after rights review. Never machine-translate religious text; never modify an approved translation. |
| Tafsir, word meanings, grammar/i'rab, asbab al-nuzul, qira'at, topics, similar verses | Quranpedia per-book/per-service data; QUL catalogue; Quranic Arabic Corpus for morphology/syntax; Quran Foundation API | Per-book and per-resource rights/review. Corpus has a specific GPL notice and no-change condition. Quran Foundation restricted. | Choose exact works and scholarly scope. Separate commentary from Quran text, record author/editor/publisher/edition, and verify web/indexing rights. Do not bulk-enable an encyclopedia dump. |
| Adhkar, dua, occasions, counts, virtues and references | Seen-Arabic Morning-And-Evening-Adhkar-DB; Fitrahive dua-dhikr; HadeethEnc relevant categories; named published books | Candidate leads only. Repository licences do not establish underlying text/translation/audio rights. | Build an item-level table: exact wording/source/page or hadith number/count/virtue/translation rights/reviewer. Start with no downloaded content. If rights/provenance are unclear, use a separately rights-cleared edition or omit that item. |
| Hadith corpus, translations, collections, numbering and grading | HadeethEnc; Sunnah.com API; Fawaz hadith API/repository | HadeethEnc is conditional for translated content. Sunnah.com is API/reference, not a bulk dump. Fawaz is research-only pending per-edition proof. | Choose collection(s), language edition(s), and scope. Preserve collection/book/chapter/hadith number, edition/translator, source of each grade, and any disagreements. Never create or infer a grade. No large-scale scraping. |
| Audio recitation and ayah/word timing | Direct reciter/label/publisher agreements; Quran Foundation audio under its terms; QUL recitation catalogue; EveryAyah as a discovery lead | No blanket audio licence found. Quran Foundation restricted. Timing data and audio rights are separate. | Identify the exact recording and rights holder. Clear stream, caching, server hosting, app bundling, user-requested offline downloads, territory and attribution. Do not ship until terms are documented. |
| Quran reading/search fonts | Amiri Quran (SIL OFL 1.1 release); KFGQPC fonts; Quranpedia font metadata; QUL | Amiri: promising code/font licence candidate, release and font coverage still to validate. KFGQPC: publisher terms/EULA, not assumed open source. Others per resource. | Check exact font file, OFL and Reserved Font Name rules, app/web bundling, glyphs and rendering against canonical text. Never convert/modify a font without rights. UI fonts are separate from Quran fonts. |
| Prayer times and calculation methods | Adhan libraries (JS/Dart/other ports); PrayTimes as algorithm reference; official local timetables as permitted benchmarks | Library licence covers code only; method settings and local correctness require validation. Official timetables are not a bulk dataset absent permission. | Calculate on-device; audit/pin exact package and port. Define regional profiles, parameters, timezone/high-latitude/Asr behavior. Benchmark Egypt manually/permitted samples, then country by country. No mass scraping. |
| Qibla | Kaaba coordinates from documented authoritative geospatial reference; geodesic calculation in code | A calculation and small constant, not a recurring dataset. | Record coordinate source, datum/precision and review; calculate great-circle bearing on-device. Hardware heading is platform sensor data and needs device testing, not an external content API. |
| City selector, countries and timezone identifiers | GeoNames; IANA Time Zone Database (TZDB); operating-system location/timezone services | GeoNames is downloadable under CC BY with attribution and “as is” limitations. TZDB is public-domain data. OS/platform services are runtime dependencies. | Pin a dated GeoNames extract and license/attribution if self-hosting. Prefer the platform TZDB when feasible; otherwise track updates. Geocoding/location permission and user coordinates stay local by default. |
| Mosque discovery | OpenStreetMap data | Candidate, conditional on ODbL and attribution/share-alike review; coverage may be incomplete. | Decide whether OSM-derived data can be self-hosted and which derivative database obligations apply. Keep this feature gated until freshness, corrections, provenance, and user-facing uncertainty are handled. No public tile server as a production dependency. |
| Hijri dates, month announcements and regional adjustments | Local calendar calculation libraries; official national religious authorities (e.g. Egypt Dar al-Ifta announcements) | A calculated date is an estimate, not a universal sighting result. Official announcements are regional/date-specific; no general open global sighting dataset found. | Label calculated dates accurately. Do not scrape authorities. Define a reviewed, dated regional adjustment process with source link and audit trail. |
| Allah's names, prayer/learning guides, fasting, Ramadan, qada and zakat | No single appropriate open dataset identified; selected cited works/official scholarly sources and reviewed product methodology | Content/methodology work rather than a generic data import. No blanket dataset or universal ruling. | Name each source/work and reviewer. Zakat and qada calculations need an explicitly scoped, reviewed method and assumptions; distinguish tools from fatwas. Avoid user shame or prescriptive claims. |
| Search, bookmarks, reading progress, counters, plans, widgets and reminders | Derived search indexes and user-generated/local state; no external religious dataset required | Product-owned derived data or local state, subject to source text constraints and privacy rules. | Keep canonical source immutable; maintain indexes separately and trace each match to source IDs. Store reading/activity data locally by default. Notifications depend on OS permission/behavior, not data vendors. |
| Arabic/English UI strings and general educational localization | Project-owned interface strings; professionally reviewed localization | Not a religious dataset. | Translate product UI through normal localization review. Do not confuse UI localization with permission to translate Quran, hadith or adhkar. |

## 4. Source dossiers

### 4.1 Quran text and connected resources

**Tanzil Project** — The official terms say the text may be copied/distributed verbatim, that changing the text is not allowed, and that use in a website or application requires source notice and a link to Tanzil. The official download page/docs identify the current text release. This makes Tanzil a strong Arabic-text candidate, not automatic approval of every metadata file, font, translation, tafsir, or public search/indexing scenario. Preserve exact source bytes and an integrity hash; validate rendering without changing canonical text.

**Quranpedia** — The official API is described as free for live app/site queries with no required attribution, but it prohibits bulk scraping/mirroring through the API. The separate official dump page provides versioned JSON, SHA-256, manifests, and per-file licensing; it says republication as a downloadable database requires Quranpedia credit, link, and version. Its 1 December 2026 dump notice explicitly lists books removed on 30 November 2026 for copyright reasons and requires deleting removed content from copies and stopping distribution. Therefore: obtain and inspect the current manifest and exact file `LICENSE.md`; create a withdrawal/update process before any use; do not assume its many catalogued books all have identical rights. Its live API can reduce bulk-copy work but conflicts with a strict self-hosted/offline approach and creates a third-party runtime dependency.

**QuranEnc** — The official site lists named translations, publication/version dates, and download formats including SQLite, CSV and XML. Its published translation conditions say not to modify/add/delete content, identify QuranEnc/publisher and version, preserve translation version metadata, notify QuranEnc about notes, update to the latest issued translation, and avoid inappropriate advertisements beside the content. Apply this only to the exact named translation. Confirm whether use in Tazkeer's self-hosted server, browser cache, offline mobile bundle, public web/indexed pages and user downloads is covered by the selected edition's conditions. These translation terms do not settle rights for the Quran Arabic, font, tafsir, or recordings.

**Quran Foundation** — Current developer terms restrict extraction, scraping, and indefinite caching; where Content Sync exists, follow its sync/change obligations (at least every seven days when connectivity permits). Audio has distinct constraints, including a short server-cache window and rules for user-requested private offline downloads. This is not a general open dataset or a suitable permanent mirror absent explicit permission. Consider only with a documented live/sync integration, provider-term review, and owner acceptance of operational dependence.

**Quranic Universal Library (QUL)** — Its FAQ confirms a broad catalogue of scripts/fonts, translations, recitations, tafsir, layouts and other Quran resources; it says each resource can carry different copyright/licence conditions, and there is no QUL API currently. Treat it as a discovery and download catalogue. Review the individual author's rights for every selected resource, and separately review scholarly accuracy and edition correspondence.

**Quranic Arabic Corpus** — The official download page offers version 0.4 morphological/syntactic annotations under GNU GPL terms. Its file notice permits verbatim copying/distribution, prohibits changing the file, requires attribution/link to corpus.quran.com, and asks users to track updates. This may be useful for a Quran search/linguistic feature; get legal review of GPL implications for the planned product/bundling and review annotation correctness. It is not a substitute Quran text or tafsir.

### 4.2 Hadith and adhkar

**HadeethEnc** — The official site provides downloadable CSV/SQLite/Excel resources in Arabic and many other languages. Its published terms cover translated content and require unchanged content, clear publisher/source attribution, version number and metadata, notification of notes, updates to the latest version, and no inappropriate advertisements. It is a promising source for a carefully scoped selection, but the published translation rules alone do not settle each Arabic original, explanation, grading, source edition, or use across website hosting/search, mobile offline packs and public downloads. Request/confirm the exact resource scope and rights, then obtain separate scholarly review.

**Sunnah.com** — Useful for locating source collection references and available through an API after requesting an API key. The official site says its API covers only part of its data and that an offline dump is not available; its usage guidance rejects scraping/mass reproduction of complete collections on other sites. Use as a research/reference path or integrate only under written API terms; do not scrape or make it a self-hosted corpus by assumption.

**Owner-selected hadith scope (8 December 2026):** the complete Kutub al-Sittah — Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawud, Jami` al-Tirmidhi, Sunan al-Nasa'i and Sunan Ibn Majah. This scope does not identify the exact Arabic editions, English translators, numbering systems or grading authorities. The current HadeethEnc import is a translated encyclopedia, not proof of a complete six-collection corpus. `mhashim6/Open-Hadith-Data` points to Islam Ware source material; its database/content licences and source repo history do not establish redistribution rights for every edition. The Fawaz API's `Unlicense` applies to code, while its reference list points to varied upstream content. A Zenodo “Unified Six” set is excluded because its record describes machine-translated English and machine-assisted, unreviewed grouping. No candidate is approved for bulk import yet; identify exact editions and rights for each language/work, then separately obtain scholarly approval.

**Fawaz hadith API** — The GitHub repository is a convenient multi-language API and its code license is Unlicense. The repository lists diverse upstream sources and collection data, so the code license does not grant rights in each translation, edition, grading or source. Treat as a comparison/provenance lead only. Build an edition-level matrix and get rights confirmation before distribution.

**Seen-Arabic and Fitrahive** — Both repositories state permissive MIT licensing for repository assets, and the data structures can expose text, translations, references, counts, virtues, notes and audio links. The exact upstream source book and rights are not uniformly proven by the repository software licence. Trace each item/field to a named source and edition; evaluate wording, counts, translations, audio and explanations independently. If that trail cannot be established, do not import it.

**OpenDua** — A newer versioned source publishes its own English translation, transliteration, editorial metadata and dataset structure under CC BY 4.0, and its recordings under a separately documented CC BY 4.0 licence. Its own data licence expressly excludes the underlying Quran, hadith and supplication text. It is therefore a candidate for those licensed editorial fields and recordings only after linking each underlying Arabic text to a permitted source; the complete JSON/audio pack was not included in the initial import.

### 4.3 Audio and fonts

For audio, contact the reciter, publisher, or recording rights holder. Quran.com itself distinguishes content from recording ownership and directs developers to seek recording permissions. A timing/alignment file does not license the underlying recitation. EveryAyah is a discovery lead, not a blanket licence: no current site-wide licence for every recording was verified in this research. Audio rights must spell out streaming, VPS cache, CDN/cache, territory, mobile bundle, offline download and attribution.

The SIL Open Font License 1.1 permits use of OFL fonts in apps/software subject to its conditions. Amiri Quran is a promising named font candidate; verify the exact font release's included licence, reserved font names, required notices, glyph coverage, and exact-text rendering before bundling. KFGQPC font terms must be read as publisher terms for the exact asset; do not call it open source or modify/convert it without permission. Any general Arabic UI font is a separate asset from a Quran font.

### 4.4 Prayer, location, geography, mosque and calendar

**Prayer calculation:** Adhan libraries are calculation code, not a global prayer-time database or proof that an individual regional profile is correct. Audit the exact language port/version, licence, release and tests. PrayTimes is useful as an algorithm/method reference unless its exact implementation licence is cleared. The owner selected all countries as target coverage and proposed general calculations labelled as estimates until local validation. Calculate locally from user-selected coordinates, timezone and an explicit method; track calculated availability separately from country-specific validation and official conformity. Egyptian Survey schedules remain benchmarks only unless reuse permission is obtained; do not scrape at scale. No globally authoritative open prayer timetable covering all target regions was identified.

**Timezone and city data:** IANA TZDB is a maintained public-domain time-zone database; using the OS/platform copy is preferable where it meets requirements. GeoNames offers global place-name data under CC BY, with attribution, and disclaims accuracy/completeness warranties. The initial import used `cities5000`; the completeness pass widened it to the official `cities1000` extract, which contains 172,351 records in the 8 December 2026 snapshot. This still is not every settlement/address. Pin the extract and attribution; do not use it as a religious authority or silently infer a prayer method from country alone.

**Current source/API checks (8 December 2026):** Quranpedia publishes versioned dumps and live API access, but explicitly discourages bulk-scraping its live API, exposes change/removal records, and has removed books for copyright reasons; inspect each selected file's licence and implement withdrawal handling. QUL offers downloads but says it has no API and that licences vary by resource. OpenDua v0.0.5 offers its authored English/transliteration/metadata and named Muhammad Jumah recordings under CC BY 4.0, but excludes rights in the underlying religious text; the Arabic item still needs its own source/rights record. QUD's Quranic Universal Audio timestamps have their own dataset terms and do not license the associated recordings. These are source leads, not blanket approvals.

**Mosque locations:** OpenStreetMap data uses ODbL, requiring attribution and potentially share-alike obligations for derivative databases. Assess how the planned extract, edits, database schema and public delivery trigger those obligations. Coverage is community maintained and may be incomplete. Do not make public tile or Overpass servers a production dependency; self-host/contract only after a current operational and legal review.

**Hijri dates:** Calendar libraries calculate according to a specified algorithm and are not a universal authority on local moon sighting. The owner selected all countries as target coverage. For Egypt, Dar al-Ifta announcements are a dated official reference for adjustments; use a human-reviewed publishing workflow, do not scrape at scale, and preserve historical values. Identify and review the corresponding authority/source country by country; a universal authoritative open global sighting feed was not found.

### 4.5 Content that needs a named work or reviewed method

No safe universal open dataset was identified for Allah's names with meanings, prayer/children's learning guides, fasting/Ramadan plans, qada tracking methodology, or zakat rules. These need named works or institutional sources, exact rights, citation and qualified review. Zakat/qada calculators are not generic data imports; document assumptions and avoid presenting calculations as a fatwa. User counters, reading plans, bookmarks, search indexes, UI strings, and local reminders are product data/features; they do not need a third-party religious dataset, though search indexes must trace back to an immutable source text.

## 5. Recommended shortlist and disposition

| Priority | Source / asset family | Proposed disposition |
|---:|---|---|
| 1 | Tanzil exact Arabic Quran release | Advance to source/rights and scholarly review; preserve text and notice verbatim. |
| 2 | Quranpedia exact Hafs text/metadata dump or permitted live API | Advance only after reviewing the full manifest/file licences and building version-update/withdrawal controls; decide whether provider dependence fits self-hosting/offline goals. |
| 3 | QuranEnc named translation(s) | Choose only a specific edition; confirm all planned channels and comply with immutable-text/update rules. |
| 4 | HadeethEnc selected collection | Ask for exact scope and permissions for base Arabic, explanations, grading/source metadata, and web/mobile/offline use; then scholar review. |
| 5 | One named adhkar source edition plus item-level Seen-Arabic audit | Do not import repository wholesale; trace rights and scholarly review item by item. |
| 6 | Adhan calculation implementation + IANA TZDB + GeoNames extract | Audit code/version, validate regional profiles, record CC BY attribution for GeoNames, and define update ownership. |
| 7 | Amiri Quran exact release; Quranic Arabic Corpus v0.4 | Rights/legal and rendering/annotation review before any bundle. |
| 8 | QUL catalogue; Quranpedia selected tafsir; direct reciter agreements | Research per resource/recording. No blanket inclusion. |
| 9 | OSM mosque data | Keep the feature blocked until ODbL/database sharing, coverage, freshness and correction operations are accepted. |
| 10 | Sunnah.com/Fawaz bulk hadith; EveryAyah recordings; arbitrary GitHub data dumps | Reference only or blocked until per-asset written rights and provenance are established. |

## 6. Required due-diligence matrix before ingestion

For each proposed release asset, add/update a record using the schema in `docs/03_RELIGIOUS_DATA_SOURCES.md` and answer all of these with evidence:

- Exact asset ID/name, source URL, original publisher, author/translator/reciter, collection/work and edition.
- Exact version, release/commit/date, retrieval date, checksum, and whether the provider publishes corrections or withdrawals.
- Exact licence/terms file applying to the **content**, not merely its repository code; written permission when terms are ambiguous.
- Rights for the non-profit Tazkeer use and the separately intended mobile app, VPS storage/serving, public website display, caching, search indexing/snippets, offline use, and user downloads.
- Required notice, attribution, link, version display, source metadata, renewal/update cadence and deletion/withdrawal process.
- Scholarly reviewer, qualifications/scope, exact reviewed version, findings, review date, and approval record.
- Data integrity and rendering checks: canonical source unchanged, search/index transformations isolated, no accidental text normalization, and rollback/withdrawal verified.
- Privacy and platform checks for location, prayer history, reading activity, notification permissions, user counters, and third-party API calls.

If any rights, source provenance, or scholarly requirements remain unclear, record the asset as `Blocked` and do not download it into production or public storage.

## 7. Follow-up work

1. Ask the project owner to designate rights and scholarly reviewers (their approvals cannot be delegated to engineering or AI).
2. Select the exact Quran text edition and decide Tanzil vs. Quranpedia after direct asset comparison and rights review.
3. Request/confirm exact downloadable or API permissions for QuranEnc translations and HadeethEnc assets, including public web and offline use.
4. Create item-level provenance/rights sheets for the candidate adhkar collections; do not import until completed.
5. Select one initial Quran font and one prayer calculation implementation; audit exact version, license, rendering and regional accuracy.
6. Establish the global regional validation list and permitted prayer/calendar benchmark sources.
7. Decide whether mosque discovery is required for the first deliverable; if yes, perform ODbL review and self-hosting plan.
8. Keep audio, hadith bulk libraries, tafsir, and other restricted/unclear assets release-gated until their evidence is in the registry.

## 8. Primary sources reviewed

All pages below were checked on 8 December 2026. Provider terms and source releases must be rechecked at the time of asset approval and before each content release.

- Tanzil downloads and text-use notice: https://tanzil.net/pub/download/v1.0/
- Quranpedia official API usage policy: https://api.quranpedia.net/v1 (policy documented at https://quranpedia.net/api-docs)
- Quranpedia versioned dumps, SHA-256 and removals: https://api.quranpedia.net/dumps?lang=en
- Quranpedia API and delta-sync documentation: https://quranpedia.net/api-docs
- QuranEnc translations, versions and terms: https://quranenc.com/en/home
- HadeethEnc downloadable resources and terms: https://hadeethenc.com/en/home
- Open-Hadith-Data content/database licence and source: https://github.com/mhashim6/Open-Hadith-Data
- Islam Ware upstream source repository: https://github.com/ceefour/hadith-islamware
- Fawaz hadith API source references: https://github.com/fawazahmed0/hadith-api/blob/1/References.md
- Unified Six dataset record (excluded: machine-translated English and unreviewed machine-assisted grouping): https://zenodo.org/records/23354502
- Quran Foundation developer terms: https://api-docs.quran.com/legal/developer-terms/
- Sunnah.com developer information/API: https://sunnah.com/developers
- QUL FAQ/resource licensing: https://qul.tarteel.ai/faq
- Quranic Arabic Corpus download/licence notice: https://corpus.quran.com/download/
- SIL Open Font License: https://openfontlicense.org/
- Amiri typeface project: https://github.com/aliftype/amiri
- Seen Arabic adhkar repository: https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB
- Fitrahive dua/dhikr repository: https://github.com/fitrahive/dua-dhikr
- Fawaz hadith API: https://github.com/fawazahmed0/hadith-api
- Adhan calculation library: https://github.com/batoulapps/Adhan
- GeoNames download/licence: https://www.geonames.org/export/
- IANA Time Zone Database: https://www.iana.org/time-zones
- OpenStreetMap ODbL: https://www.openstreetmap.org/copyright
- EveryAyah (research lead only): https://everyayah.com/
- Egypt Survey Authority prayer times: https://www.esa.gov.eg/praytimes.aspx
- Egypt Dar al-Ifta moon-sighting information: https://www.dar-alifta.org/en/service/lunar-months-moon-sighting
- OpenITI terms: https://openiti.org/terms/
