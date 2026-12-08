# Tazkeer Data Completeness Register

**Status:** Working inventory; not a production approval record
**Checked:** 8 December 2026
**Scope:** Owner-approved P0–P2 catalogue in `docs/02_PRODUCT_VISION.md`
**Current source snapshot:** `docs/12_CONTENT_DATA_IMPORT.md`

## Owner scope decisions (8 December 2026)

- Hadith target: the complete Kutub al-Sittah (Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawud, Jami` al-Tirmidhi, Sunan al-Nasa'i, and Sunan Ibn Majah). This is a content-scope decision, not rights or scholarly approval.
- Quran translations and tafsir: Arabic and English are the currently proposed languages. The exact English tafsir work and exact translation editions remain to be named; Arabic/English UI does not by itself establish religious-content coverage.
- Geography: target coverage is every country from the first release. Calculation availability and validation against local/official practice are tracked as separate coverage states.
- Country coverage list (approved 8 December 2026): option A in §7.3. Tazkeer counts coverage against the 249 current ISO 3166-1 alpha-2 entries plus `XK` (Kosovo), 250 entries in total. Withdrawn codes (`CS`, `AN`) are excluded. This defines the counting list only; it is not a political position and does not imply validated prayer times for any entry.
- First web release (approved 8 December 2026, ADR 0005): Next.js (ADR 0004). Scope is P0, Quran translation and tafsir, the Kutub al-Sittah hadith library and the Names of Allah. Adhkar use *Hisn al-Muslim* as the base, with missing references filled from HadeethEnc after reviewer confirmation. The owner names the scholarly reviewer and acts as rights reviewer.
- Prayer times: proposed release direction is general calculations in every country, clearly labelled as estimates until locally validated. This does not imply official-country endorsement or verified regional defaults.

## 1. How to read “complete”

There are two different completion targets:

1. **Source inventory complete:** every feature has a named source or calculation method, exact asset/edition, retrieval/update method, licence/use status, attribution and validation owner recorded.
2. **Release-ready content complete:** the exact records/assets are present, integrity-checked, permitted for the intended app/VPS/web/offline/indexing use, and have the required human review.

The current database is not complete against the full target catalogue. A feature may need an algorithm, a regional profile, a reviewer-selected method, or local user state rather than a downloadable dataset. “100%” cannot be measured for open-ended items such as “more reciters,” “translations,” or global regional validation until Tazkeer defines the exact supported set. This register identifies those scope edges instead of treating a large download as completeness.

No new religious asset is cleared for production by this document. Rights approval and scholarly approval remain independent. Do not publish or index an asset while either required gate is unresolved.

## 2. Current imported data

| Area | Present in local PostgreSQL | Coverage and current limit |
|---|---|---|
| Quran Arabic | Tanzil Uthmani/Hafs, 114 surahs and 6,236 ayahs | Complete for this one named text edition; exact source notice and update check still required. It does not include a licensed Quran font, page images/layout, audio, or word-level alignment. |
| Quran translation | QuranEnc Rowwad English, 6,236 ayahs | One named English edition only. Arabic and English are the proposed language scope; the exact Arabic/English editions and whether this means one or several per language remain open. |
| Tafsir | QuranEnc At-Tafsir Al-Muyassar Arabic, 6,236 ayahs | One named Arabic work only. Arabic/English is the proposed language scope; an English tafsir work and any additional works remain unselected. |
| Hadith and source-classified adhkar | HadeethEnc Arabic/English snapshots: 5,910 entries, 945 categories | A translated-hadith encyclopedia, not a declared complete import of the canonical hadith collections. Seven adhkar categories are mapped; “dhikr during prayer” is classified separately. No independent post-prayer collection is mapped. |
| Places | GeoNames `cities1000`: 172,351 place records and 252 country/territory records | Better city-picker coverage than `cities5000`; still a population/administrative-seat extract, not every settlement/address. GeoNames country codes are not the product's defined sovereign-country coverage list. GeoNames says data is provided as-is and requires attribution. |

The imported files and local database remain under the ignored `content/imports/` path, not GitHub or the VPS. Counts and exact source artefacts are in the import report referenced by `docs/12_CONTENT_DATA_IMPORT.md`.

## 3. Feature-to-data and API gap matrix

| Approved feature | What is already present | Missing data, method or API decision | Candidate direction and disposition |
|---|---|---|---|
| Quran reader and navigation | Tanzil Arabic text; Tanzil surah/page/juz/hizb/ruku/manzil/sajda metadata | A Quran font is not selected. Page-style Madani rendering would require exact licensed layout/font assets; the first reader layout is still proposed as verse-by-verse. | Tanzil remains the imported text candidate and must stay verbatim with source notice. Compare only exact, separately licensed resources if layout is chosen. |
| More Quran translations | One English Rowwad edition | Exact count, language list and named editions are unspecified. UI English does not define religious-content translation coverage. | QuranEnc has named editions; Quranpedia has resource-by-resource files and a live API. Quranpedia discourages bulk-scraping the live API, publishes versioned dumps/change/removal notices, and requires per-file licence review. QUL offers downloads, no API, and says rights vary by resource. Candidate — verify each edition and web/offline use. |
| More tafsir and Quran study content | One Arabic Al-Muyassar edition | Additional works, languages, grammar, asbab, topics, qira'at and related-ayah modules are not selected or imported. | Quranpedia/QUL catalogues can identify named works; their specific book rights and scholarly suitability must be checked individually. Quran Foundation is a restricted API/content-sync option, not an unrestricted mirror. |
| Recitation audio | None | Reciter list, exact recordings, audio files, streaming/hosting/offline permissions, and audio attribution are missing. “More reciters” has no target count. | Quran Foundation, QUL and public recitation sites have separate per-recording rules; no blanket rights. Obtain exact recording permissions or a clearly applicable licence before download/use. |
| Verse/word audio synchronization | None | Timing/alignment files are missing and must match the selected text and specific recording. | QUD's Quranic Universal Audio publishes a separate timestamp dataset licence with conditions; that licence does not grant rights to the audio. Candidate — verify dataset terms, recording correspondence and text edition. |
| Morning/evening adhkar | Some HadeethEnc categories | The imported view contains source-category entries, not a scholar-selected and approved daily sequence. Source record counts vary by language. | Keep source text/reference/count as supplied; curate only exact reviewed records. |
| Post-prayer adhkar | None mapped as post-prayer | P0 explicitly requires a selected post-prayer set. HadeethEnc category 465 is titled “Dhikr during Prayer,” so it cannot stand in for post-prayer content. | Identify a named edition and item references, then verify exact rights and scholarly review. Do not infer the missing collection from a category label. Audit pass 2 found no rights-documented post-prayer source (§7.4). |
| Expanded adhkar occasions | Partial HadeethEnc categories; several occasions remain unmapped | Sleep/waking, travel, eating, ablution and other target occasions need a deliberate item/category selection; the presence of related hadith does not make each one an adhkar item. | HadeethEnc has related source categories; OpenDua has a versioned API/dataset, but its CC BY 4.0 covers its own English, transliteration and metadata, not the underlying dua/Quran/hadith text. Use only after linking every Arabic item to its own permitted source. |
| Hadith library and grading | HadeethEnc Arabic/English snapshot, categories and source fields | Owner selected the complete Kutub al-Sittah. The snapshot is not a complete six-collection corpus. No complete Arabic+English self-hosted corpus with verified edition-level rights has been cleared. | HadeethEnc permits republishing its translations only under conditions and is not itself a complete six-book corpus. Sunnah.com says its API covers only part of its content and has no offline dump. Open-Hadith-Data traces to Islam Ware editions whose redistribution rights remain unclear; Fawaz API code licence does not settle its source texts/translations. Do not scrape or import until exact editions and rights are cleared. Rights-request checklist: §7.5. |
| Prayer times | City coordinates are available for lookup; no prayer result table is needed | Owner's proposed direction is general calculations for all countries, labelled estimates until locally validated. Local calculator package/version, calculation methods, Asr option, high-latitude rules, timezone behavior, country/authority profiles, benchmark corpus and accepted tolerances are not implemented. | Prefer an audited local calculation library and versioned profiles. AlAdhan API can be a comparison reference but states results may differ and carries no accuracy warranty; it should not be the runtime dependency by default. Egypt Survey schedules are benchmark references, not a bulk feed absent permission. |
| City/timezone support | GeoNames countries and `cities1000` places | Smaller settlements and addresses may be absent; GeoNames alternate names are not a full language-tagged alternate-name table. The OS/platform timezone database is not tracked as a Tazkeer release. | GeoNames CC BY 4.0, with attribution, as-is limitation and daily updates. Use platform/IANA TZDB where suitable and track version behavior; do not infer prayer method from a country code. |
| Qibla | City coordinates and locally entered/GPS coordinates can supply the origin | Kaaba coordinate provenance, selected geodesic implementation and known-coordinate test vectors are not recorded. Sensor heading is hardware behavior, not an external content API. | Calculate great-circle bearing on-device; record a reliable coordinate reference and test vectors. No runtime Qibla API is needed. |
| Hijri calendar and holy-day adjustments | No Tazkeer calendar/announcement records | Owner selected all countries. Calendar method, country-specific authority sources, official monthly adjustments and correction/history process are missing. A calculated global calendar cannot guarantee all countries' official moon-sighting dates. | Label calculated dates as calculated/estimated. Establish country-by-country authority coverage and a reviewed process for dated notices; do not scrape at scale. No universal open global sighting API was identified. |
| Reading/khatma plans | No external dataset | User-selected pace, schedules and local progress are product logic/user state; religious claims or prescribed plans need a named reviewed basis. | Keep progress local by default. Source or review any text that claims a religious virtue or recommended obligation. |
| Ramadan/fasting/qada | Hadith categories may contain related source material; no reviewed guides/methods imported | Ramadan dates need regional Hijri handling. Fasting/qada trackers are local state; qada calculation assumptions are not universal. | Keep trackers local; include educational claims only from a named, reviewed source. No generic dataset can choose a ruling/method. |
| Zakat calculator | None | Reviewed methodology, supported asset types, nisab policy, currency handling and live gold/silver prices are unspecified. | Treat as method + periodically sourced prices, not a static religious dataset. Select a reviewed method and user-facing assumptions before choosing a market-data provider/API. |
| Names of Allah | None | Named Arabic list, meanings/references, language editions and reviewer are missing. | AlAdhan exposes an Asma al-Husna API endpoint, but a source/edition/redistribution review is still needed; API presence alone does not clear the data. |
| Prayer learning/children's learning | Hadith category records only | No reviewed guide, learning sequence, age scope, language or content author/source has been selected. | Select named published/official educational works and clear each text/translation; do not generate religious lesson content. |
| Mosque discovery | None | Global mosque POIs, refresh, reporting/correction and coverage are missing. | OpenStreetMap/Mosq-derived files are available under ODbL, with attribution and share-alike implications. Candidate — verify the exact database/public delivery model and coverage before import. |
| Search across approved content | Source texts can be indexed later | Search indexes are not third-party religious data; normalization/index fields and cross-language behavior are not designed. | Build separate derived indexes that point to immutable source IDs. Never normalize/replace canonical text. Index publicly only when that asset's web/index/snippet rights are cleared. |
| Counters, bookmarks, widgets, reminders, wearables/car | No user-state datasets | These are product logic, local user state, OS/device APIs and integration contracts, not general religious-data downloads. | Store locally by default. No third-party data API is inherently required. |

## 4. Current API and self-hosting map

| Provider/API | What it can provide | Self-host/offline position |
|---|---|---|
| QuranEnc API/downloads | Named Quran translations and tafsir resources | Selected downloaded editions already staged. Maintain exact edition/terms and refresh policy. |
| Quranpedia API and versioned dumps | Quran text/resources, translations, tafsir, reciter catalogue and more | API is live and rate limited; provider discourages mirroring live API responses. Official dumps have per-file licences and removed-book notices. Not a blanket license for the full catalogue. |
| QUL | Download catalogue for scripts, translations, audio, tafsir/layouts and metadata | FAQ says there is no API; each resource has its own rights. Download only after resource-level review. |
| HadeethEnc API/downloads | Translated hadith content and multilingual editions | SQLite snapshots already staged. Terms require preserving source/version and current content; do not treat all fields as one blanket licence. |
| OpenDua API/versioned dataset | Supplication collection structure, its own English/transliteration/editorial fields, and specifically licensed recitations | CC BY 4.0 covers the enumerated OpenDua contributions; underlying religious text is excluded. Pin version and attribution, and separately clear the underlying text. |
| Quran Foundation API/content sync | Quran resources/audio under current provider terms | Restricted provider integration with ongoing sync/storage/audio rules; not a permanent independent mirror by default. |
| AlAdhan API | Prayer times, Hijri dates, Qibla, Asma al-Husna endpoints | Third-party live API; terms disclaim warranty and refer users to local authority checks. Useful for research/benchmarking, not selected as Tazkeer's default runtime source. |
| GeoNames download/API | Place/country data, with optional web services | Local CC BY 4.0 extract is preferred for self-hosting; free API limits and no-SLA terms make it a poor default runtime dependency. |
| IANA TZDB / OS timezone | Civil timezone and daylight-saving transitions | Use maintained platform data where possible; otherwise vendor/pin and update separately. |
| Egyptian Survey Authority / Dar Al-Ifta | Prayer timetable benchmarks / official Egyptian moon-sighting announcements | Use permitted/manual reference workflows; no mass scraping or assumed bulk API. |

## 5. Database schema gaps

The current migration supports sources/releases, Quran text/metadata/translations/tafsir, HadeethEnc categories/entries, feature-category mappings, and GeoNames. It does not yet model:

- Recitation recordings, recording-specific licences, audio assets, or timestamp/alignment editions.
- Quran fonts/page layouts or exact display-resource versions.
- Additional named religious-content asset kinds in the edition type constraint.
- Regional prayer profiles, calculation-library versions, benchmark vectors/results or validation states.
- Kaaba coordinate provenance/test vectors.
- Hijri methods, regional authorities, dated official announcements and correction history.
- Allah's Names editions/entries and review references.
- Mosque POIs as a separately licensed/attributed dataset.
- Zakat method releases and price-source snapshots, if an approved method later needs current market inputs.
- Item-level web display/indexing/cache/offline rights and named reviewer decision evidence as structured fields.

Do not extend the production schema until the relevant exact source/method is selected. The schema should follow the actual source contract and licence conditions, not generic guesses.

## 6. What “100% data-ready” should mean

Before treating data collection as complete, every row in the approved feature catalogue must have one of:

- **Present and verified:** exact source/version/IDs/checksum, integrity result, update/withdrawal method, attribution, intended-use rights record, and required human review;
- **Method/API ready:** a documented local algorithm or contracted/provider API with version, limits, privacy behavior, fallback, regional validation, and maintenance owner; or
- **Explicitly not data-backed:** local user state or application behavior with no external corpus requirement.

Completeness remains blocked wherever the product has not defined the exact coverage set or source permissions. The owner has set six hadith collections, Arabic/English translation/tafsir languages (proposed), all-country target coverage, and proposed estimated prayer calculations until local validation. Still open: exact hadith editions, Arabic and English translations per collection, numbering and grading sources; exact Quran translation editions and English tafsir; calculation methods and country-specific prayer validation; country-specific Hijri authority coverage; reciter/recording count; mosque coverage expectation; and approved methods/sources for zakat, qada and learning content. These must be bounded and counted before a meaningful completeness claim.

## 7. Audit pass 2 — calculators, calendars, country bounds, adhkar and hadith (8 December 2026)

This pass checked package registries, repository metadata and provider pages. No religious text was downloaded into the repository or imported into the database. Findings are research evidence only; nothing below is a rights or scholarly approval.

### 7.1 Prayer-time calculation libraries

| Package | Version / date checked | Licence | Maintainer and notes |
|---|---|---|---|
| `adhan` (npm), batoulapps/adhan-js | 4.4.6, released 31 Aug 2026; repository active (last push 6 Dec 2026) | MIT | Reference JavaScript implementation for the web-first client. Named presets: MuslimWorldLeague, Egyptian, Karachi, UmmAlQura, Dubai, MoonsightingCommittee, NorthAmerica, Kuwait, Qatar, Singapore, Tehran, Turkey, plus `Other` for custom parameters. Asr: Shafi/Hanafi. High-latitude rules: MiddleOfTheNight, SeventhOfTheNight, TwilightAngle, with a coordinate-based `recommended()` helper. |
| batoulapps/adhan-swift, adhan-kotlin | Swift 1.5.0 (12 Jun 2026); Kotlin `adhan2-v0.0.7` (13 Jun 2026) | MIT | Same family; relevant only if native modules are needed. |
| `adhan_dart` (pub.dev), prayer-timetable/adhan_dart | 2.0.2, published 25 Nov 2026 | MIT | **Not maintained by batoulapps.** It is a separate port, so web and mobile results could diverge. A parity test suite against adhan-js is required before mobile use. |
| `adhan` (pub.dev), iamriajul/adhan-dart | 2.0.0+1, published 24 Sep 2023 | MIT | Older and less recently maintained; not preferred. |

**Test data:** adhan-js ships library regression vectors under `Shared/Times/` for Ankara, Doha, Dubai, Kuwait City, London (Moonsighting Committee), Makkah (Umm al-Qura), Singapore and Tehran. These test the library, not official national timetables, and there is no Egyptian vector. Each country's validation still needs its own permitted local reference sample.

**Coverage gap:** the named presets do not cover every national authority. A country whose authority publishes a method outside these presets needs custom parameters taken from that authority's own published source, with the citation stored in the versioned regional profile. Parameters must not be guessed or copied from forum or app listings.

Proposed approach: `docs/decisions/0001-local-prayer-and-hijri-calculation.md` (status **Proposed**).

### 7.2 Hijri calculation options

The JavaScript runtime checked (Node 24.15.0, ICU 78.2) exposes five Islamic calendar variants through `Intl`: `islamic`, `islamic-civil`, `islamic-tbla`, `islamic-umalqura` and `islamic-rgsa`. For the same instant (8 Dec 2026, 12:00 UTC) they returned Jumada al-Akhirah 1448 day 27 (civil), 28 (tbla, Umm al-Qura) and 29 (islamic, rgsa): a two-day spread. On 8 Feb 2027 they split between 1 and 2 Ramadan 1448.

Implications:

- The choice of calculated calendar is a per-profile product decision that needs review. It is not a neutral default, and none of the variants is a local moon-sighting result.
- Browser ICU versions differ. The web client must pin and test its calendar behaviour, or ship its own tested table, rather than trust whatever the browser provides.
- The Dart `hijri` package (3.0.1, 22 May 2026, BSD-2-Clause, Umm al-Qura based) is a mobile candidate. It needs date-by-date parity tests against the web implementation.
- Official month starts still require the country-authority adjustment workflow already recorded in §3.

### 7.3 Bounding “every country”

The staged GeoNames `countryInfo.txt` has 252 records, made up of:

- 249 current ISO 3166-1 alpha-2 codes;
- `XK` (Kosovo), a user-assigned code with no ISO numeric code;
- two withdrawn codes, `CS` (Serbia and Montenegro) and `AN` (Netherlands Antilles), which have no places.

Of the 252, 246 have at least one `cities1000` place. `AQ`, `BV`, `HM` and `UM` have none, so coordinate entry is the only option there. The places reference 392 distinct IANA timezone IDs.

**Owner decision (8 December 2026): option A approved.** The options considered were:

- **A (recommended):** current ISO 3166-1 entries plus `XK`, excluding withdrawn codes. This is 250 entries and covers territories where users live.
- **B:** UN member states (193), plus chosen observers or territories.

Political status should not decide whether prayer calculation is available. Coverage is counted in two separate states, *calculation available* and *locally validated*.

### 7.4 Adhkar provenance findings

| Candidate | Finding | Disposition |
|---|---|---|
| Seen-Arabic/Morning-And-Evening-Adhkar-DB v1.0.2 (MIT) | Covers morning and evening only, with no post-prayer set. Its README credits the English translation and transliteration to hisnmuslim.com and sunnah.com, and the Arabic to al-Qahtani's *Hisn al-Muslim*. The repository's MIT licence cannot license those third-party texts. | Reference/cross-check only. Blocked as a content source until upstream rights are cleared. |
| fitrahive/dua-dhikr (MIT) | Has a `dhikr-after-salah` category in English and Indonesian only: 13 entries, 3 without any reference, mixed citation styles. The Arabic edition and the translator are not named. | Reference index only. Not a source edition. |
| hisnmuslim.com | Publishes unauthenticated JSON files (`/api/husn.json` with Arabic and English files) with no licence or terms. Pages checked do not name the English translator. | Blocked pending written permission. A public endpoint is not a licence. |
| binwahaf.com (author's site) | Shows only a generic footer, “جميع الحقوق محفوظة” (all rights reserved). The book page linked from Seen-Arabic returned 404. No reprint or digital-distribution permission was found. | *Hisn al-Muslim* digital text and translations: **Blocked pending written permission** from the rights holder. |
| HadeethEnc | Still the only adhkar-related candidate with published republishing terms: no modification, attribution, version citation and staying current. It still has no post-prayer collection. | Candidate for item-level selection by a scholarly reviewer. Does not close the post-prayer gap by itself. |

**Result:** P0 post-prayer adhkar has **no rights-documented source**. The realistic paths are:

1. Written permission for a named *Hisn al-Muslim* edition and translation.
2. A reviewer-selected list of items, each traced to a cleared hadith edition. This depends on §7.5.
3. Another named work whose publisher grants permission.

### 7.5 Hadith (Kutub al-Sittah) access status

- On 8 December 2026, automated fetches of `sunnah.com/about`, `sunnah.com/developers` and the dorar.net API page returned HTTP 403. The pages **were then reviewed in a real browser on the same date**: `sunnah.com/about#Reproduction` states that scraping and mass reproduction are not permitted and points to the API; `sunnah.com/developers` links an API-access request through a GitHub issue template and documents base URL `https://api.sunnah.com/v1/` with an `X-API-Key` header; the API documentation is at `https://sunnah.stoplight.io/docs/api/`; an offline data dump is "not available yet"; grades are attributed to al-Albani and Darussalam. dorar.net was not re-checked in the browser.
- HadeethEnc's developer link redirects to Postman documentation on another host; it was not reviewed in this pass. The HadeethEnc home and about pages name no individual translators, Arabic base edition, numbering basis or grading source.
- No checked source names, for each of the six collections, the Arabic edition, the English translator/edition and the grading source together with redistribution rights. **Status for all six collections: Blocked pending written permission.**

**What a rights request must cover.** Send one request per collection and per language/edition, recording the answer for each item:

1. The exact edition: Arabic base text (editor/publisher/print and numbering scheme) and, for English, the translator, publisher and edition.
2. Who holds rights in the digitised text, the tashkeel/editorial apparatus, chapter headings, numbering and any grading annotations.
3. Permission for each use separately: VPS storage, serving in the web app, offline download/bundling in web and mobile apps, public web display, search indexing and snippets, caching/CDN, and non-profit distribution.
4. Required attribution wording, the update/correction channel, and whether a provider-supplied file or API must be used.
5. Whether grading statements may be shown, with the attribution required for the named grader.

### 7.6 GitHub search for the missing data (8 December 2026)

The owner asked for a search of open-source projects that might already contain the missing data. Searches used `gh search repos`, then each candidate's licence, README provenance statements and file tree were checked. Nothing was downloaded into the repository or imported.

**Overall finding:** almost every dataset found takes its religious text from a third-party source: Sunnah.com, *Hisn al-Muslim*, hisnmuslim.com, KFGQPC or EveryAyah. A repository's licence, or the lack of one, does not license that upstream content. No repository found resolves a blocked item on its own.

| Data needed | Repositories checked | Provenance / licence finding | Disposition |
|---|---|---|---|
| Kutub al-Sittah, Arabic and English, with grades | AhmedBaset/hadith-json (353★, no licence, 17 books, ~50,884 hadiths); Jaguar16/open-hadith-data (licence `NOASSERTION`); hapibi/hadith-json (no licence, AhmedBaset fork plus enrichments); CheeseWithSauce/HadithsJSONFormat; 4thel00z/hadith.json (GPL-3.0); AhmedElTabarani/dorar-hadith-api and sunnah-hadith-api (proxies); Suleeyman/hadith-rest-api (MIT code, upstream not named); fawazahmed0/hadith-api (known) | The large Arabic–English sets **state that they were scraped from Sunnah.com**. Grades are embedded with grader names such as Darussalam and al-Albani in several of these repositories (the pinned hadith-json dataset itself contains **no grading fields** — verified on import, §7.9). Proxy APIs relay Sunnah.com or Dorar at runtime. | **Not approved.** Inherits Sunnah.com restrictions; a scraped mirror is the workaround `AGENTS.md` forbids. Owner-override local dev import of hadith-json only, under ADR 0002 (§7.9). Otherwise useful for researching edition, numbering and grader names to put in rights requests (§7.5). |
| Morning/evening and post-prayer adhkar | rn0x/Adhkar-json (no licence; text and audio from *Hisn al-Muslim*, reader Hamad al-Duraihim); osamayy/azkar-db (no licence, no provenance stated); my-prayers/muslim-data-* (Apache-2.0 per repo, README says MIT; azkar from *Hisn al-Muslim*); muslimpack/Al-Azkar (GPL-3.0; al-Nawawi's *al-Adhkar*, edition not named) | Most trace back to *Hisn al-Muslim*, which is already blocked pending permission (§7.4). *al-Adhkar* by al-Nawawi is a classical work, but the digitised edition, tahqiq and numbering need their own provenance. | Blocked or reference only. **New lead:** a named, cleared printed edition of al-Nawawi's *al-Adhkar* could be an alternative post-prayer source. Needs edition identification, rights check and scholarly review. |
| Names of Allah with meanings | rn0x/Names_Of_Allah_Json (MIT, but content is al-Qahtani's *Sharh Asma' Allah al-Husna*, Safir Press, Riyadh); KabDeveloper/99-Names-Of-Allah (no licence); anno143/… (no licence) | The MIT repository carries a published commercial book's content. | Blocked pending publisher permission. The repository's licence does not cover the book. |
| Quran font | DigitalKhatt/oldmadinafont (OFL-1.1, `.otf`/`.ttf`/`.woff2` files and LICENSE in repo, sponsored by Tarteel; based on the 1995 old Madina Mushaf); DigitalKhatt/alshamiyafont (OFL-1.1, v1.0.0); KFGQPC Uthmanic Hafs via thetruetruth/quran-data-kfgqpc and quran-ws/kfgqpc-resources (unofficial mirrors, no licence; the mirror states “جميع الحقوق محفوظة للمجمع”) | DigitalKhatt fonts carry an explicit OFL-1.1 licence. The official KFGQPC developer pages returned 404 on this date, so their terms were not obtained. | **DigitalKhatt: Candidate — verify.** OFL permits embedding and redistribution, subject to the reserved-name and licence-notice conditions. Next steps: check it renders the selected Tanzil text correctly, and get scholarly review of the rendering. **KFGQPC: Blocked** until the Complex's own terms are read from the official site or obtained directly. |
| Madani page layout | YouBar/mushaf-js (MIT, 604 pages); sherifshabans/mushaf-text; SakinaDevGroup/al_quran_madani (QCF page fonts) | These rely on KFGQPC or QCF page fonts and layout data. | Blocked with KFGQPC. |
| Word/verse timing | cpfair/quran-align (MIT code; timing **data under CC BY 4.0**; made from EveryAyah-style recordings); QUD-Technologies/quran-alignment-benchmark (CC BY-4.0); voltarostudio/quran-word-align (MIT) | The timing files are openly licensed but only match specific recordings, whose audio rights are separate and not cleared. | Candidate for later, once a cleared recording matches the timing file. Does not unblock audio. |
| Recitation audio | adelpro/open-tarteel, various audio APIs and downloaders | No repository found that holds recordings under a stated open licence from the rights holder. | Not found. Audio still needs a rights holder's permission. OpenDua's named CC BY recordings (§3) remain the only openly licensed lead, and they cover adhkar, not Quran recitation. |
| Hijri (Umm al-Qura) | dralshehri/hijridate (MIT, Python; 1343–1500 AH; based on archived official Umm al-Qura publications and King Abdulaziz City for Science and Technology (KACST) comparison data); msarhan/ummalqura-calendar, msarhan/hijrah-date (MIT) | These are calculation tables with stated provenance, useful as a reference test corpus for Umm al-Qura. Moon-sighting repositories (e.g. hilalpy, moon-sighting) predict crescent visibility only; none publishes official decisions. | hijridate: **Candidate — verify** as a test-vector source for the Umm al-Qura variant. Official monthly decisions per country: still not available as data. |
| Prayer method per country | Repository searches returned nothing useful. | — | Not found. Still needs a per-authority research task. |
| Mosques | fsakbas/turkey-mosques-dataset (custom licence, Turkey only) | Single-country set. | Not a global source. OpenStreetMap remains the only global candidate. |

**Usable leads from this search:**

1. DigitalKhatt OFL fonts, for the Quran font.
2. hijridate Umm al-Qura tables, as test vectors.
3. CC BY timing data from quran-align and QUD, usable later and only with matching cleared audio.
4. Al-Nawawi's *al-Adhkar* as a possible alternative adhkar work, after the edition is identified and cleared.

Everything else either was scraped from a restricted source or carries a published book without the publisher's permission.

### 7.7 Staged supplemental sources and verification results (8 December 2026)

The owner directed staging of the sources the GitHub search found to be explicitly licensed (§7.6). Files are pinned to exact commits or releases under the ignored path `content/imports/tazkeer-source-pack-2026-12-08/`. SHA-256 values and check results are in `supplemental-sources-manifest.json` there. Nothing was added to Git or the VPS, and nothing was imported into PostgreSQL, because the schema does not yet model fonts, timing data or calendar tables (§5). Rights review and scholarly review are both `not_started`.

| Source | Pinned version | Verification result | Disposition |
|---|---|---|---|
| DigitalKhatt Old Madina font (OFL-1.1, no Reserved Font Name declared) | commit `a2230df`; `.otf`, `.ttf`, `.woff2`; family “DigitalKhatt Old Madina”, version 0.1 | Covers 67 of the 69 distinct code points in Tanzil Uthmani v1.1. **Missing U+06EA and U+06EB**, which are used in ayahs **11:41** and **12:11**. Shaping and render tests have not been run. | **Blocked for exact Quran display** until the two marks render correctly, through an upstream fix, a reviewed fallback, or another font. The version is early (0.1). |
| DigitalKhatt Al-Shamiya font (OFL-1.1) | commit `236e51d`, release v1.0.0 | The repository has no font binary. The release assets are named `oldmadina.*` and report family “DigitalKhatt Old Madina” v0.1, with 3,764 glyphs. No distinct Al-Shamiya font file was found. Same two missing marks. | Not usable as an Al-Shamiya font. Ask upstream which file is the Al-Shamiya release. |
| hijridate Umm al-Qura table (MIT) | commit `f6f0f4f`; 1,896 month starts, 1343–1500 AH | Matches **all 1,892** points in its three reference fixtures (Umm al-Qura newspaper issues 380, Umm al-Qura calendar website 840, KFUPM comparison 672). ICU 78.2 `islamic-umalqura` disagrees with **737** of those points; it matches the table exactly only for 1420–1450 AH. | **Candidate — verify.** Prefer this table over browser ICU for any Umm al-Qura profile, on web and mobile. Derived month-start vectors: `processed/hijridate-ummalqura/ummalqura-month-starts-1343-1500.json`. Umm al-Qura is Saudi Arabia's calculated civil calendar; it is still not a moon-sighting decision for any country. |
| quran-align timing data (CC BY 4.0) | release `2016-11-24`; 13 reciter files | All 13 files match their README SHA-1 values. 12 parse correctly and each covers all 6,236 ayahs. **`Abdurrahmaan_As-Sudais_192kbps.json` contains an aligner crash log, not data.** Word indices follow Tanzil `quran-uthmani` split on spaces, matching our text family. Three segments exceed v1.1 word counts, two of them at muqatta'at ayahs (10:1, 13:1) as the README explains. Two files each have one ayah with no segments. | Staged only. **Unusable until the exact matching recordings are cleared**; no audio was downloaded. Attribution: “quran-align timing data © 2016 Collin Fair, CC BY 4.0”. |

These results change three earlier dispositions:

1. The Quran font is *not* resolved yet. The DigitalKhatt fonts are licensed but fail exact coverage for two ayahs.
2. For Umm al-Qura, browser ICU should not be the calendar source after 1450 AH or for historical dates.
3. One of the 13 timing files is corrupt upstream.

**Owner override for publication (8 December 2026):** the owner marked the four ADR 0002 editions (Kutub al-Sittah, *Hisn al-Muslim* Arabic and English, and the *Names of Allah* explanation) for publication at the owner's personal responsibility. ADR 0003 records this, and migration 003 sets `owner_override_publish`. **No rights-holder permission is on record, and scholarly review has not started.** In this register these items count as *present, override-published*, not as *present and verified* (§6). Before display, resolve these known defects: non-standard hadith numbering, no gradings, no *Hisn al-Muslim* references, and an unnamed English translator.

### 7.8 Open items carried forward

- Owner decisions: exact hadith editions and translations to request, exact Quran translation and English tafsir works, and the reviewed calculated-calendar variant per profile.
- Human tasks: a browser review of Sunnah.com and Dorar terms; rights requests (§7.5); and a contact address for the *Hisn al-Muslim* rights holder.
- Not yet researched: the Kaaba coordinate reference and its provenance; per-country prayer-method authority list; mosque-data extract sizing; audio rights holders.

### 7.9 Owner-override local development import (8 December 2026)

**Owner decision:** full download and local import of the three datasets that §7.4–§7.6 mark Blocked, at the owner's responsibility, recorded in `docs/decisions/0002-owner-local-import-blocked-datasets.md`. Scope limits: the local development PostgreSQL database only, `development_status='development_staging'`, `source_terms_status='blocked'`, `scholarly_status='not_started'`. Nothing was or may be committed to Git, deployed to the VPS, exposed through the API or website, or distributed. Engineering cannot set rights to cleared.

**What was imported** (pack path `content/imports/tazkeer-owner-override-dev-2026-12-08/`, git-ignored; `owner-override-manifest.json` and `import-report.json` record checksums, counts and verification):

| Dataset | Pinned source | Imported counts | Verified result |
|---|---|---|---|
| Kutub al-Sittah (Arabic + English) | AhmedBaset/hadith-json commit `70b83d6` (six collections; owner scope) | 6 books, 336 chapters, **34,178 hadiths** — Bukhari 7,277/97 chapters; Muslim 7,459/57; al-Nasa'i 5,768/52; Abu Dawud 5,276/43; al-Tirmidhi 4,053/49; Ibn Majah 4,345/38 | Field-by-field comparison of all 34,178 rows passed; 0 orphan hadiths |
| Hisn al-Muslim adhkar (ar/en) | hisnmuslim.com API snapshot 2026-12-08 (no licence) | ar: 132 categories / 267 items; en: 132 categories / 267 items | Field-by-field comparison of all 534 items passed; 0 orphans |
| Explanation of the Names of Allah | rn0x/Names_Of_Allah_Json commit `2dbe498` (MIT repo, book content not covered) | 99 names; 619 evidence rows (371 Quranic, 45 hadith, 27 scholarly statements, 176 source references) | Field-by-field comparison of 99 names and 619 evidence rows passed; all 363 parsed ayah references resolve to the imported Tanzil edition; 8 references are null in the provider data |

**Corrections to earlier assumptions:**

1. **§7.6 grades:** the pinned hadith-json dataset contains **no grading fields at all** — only `id`, `idInBook`, `chapterId`, `bookId`, `arabic`, `english.narrator` and `english.text`. The grader names noted in §7.6 come from other repositories/research, not from this dataset. Any grading display still needs a separate, cleared grading source.
2. **Provider defects recorded, never repaired in stored text:** `hisnmuslim/en/126.json` has a JSON syntax defect (missing closing quote before the category-title colon, CRLF endings). The raw file is kept byte-identical; the container is repaired at parse time only, every extracted string is asserted to occur verbatim in the raw bytes, and affected items carry a `source_defect` marker. Item ID 267 in `en/132.json` uses a `Text` key instead of `ARABIC_TEXT`; two English items have no `TRANSLATED_TEXT`; item ID 198 legitimately appears in two categories. Arabic items carry no translation fields.
3. **Provider chapter numbering:** al-Nasa'i contains a fractional chapter id `35.2` (83 hadiths), so chapter ids are stored as numeric, not integer.
4. **Reference parsing is lookup-only:** four provider ayah references initially failed to parse because of spelling variants (إبراهيم/ابراهيم, سبأ/سبإ, “الاية” without madda). Matching folds alef-family variants in memory; the stored `source_reference` strings are never altered.

**Reproduce:** `python3 scripts/import_owner_override_content.py --host /tmp --port 55432 --user tazkeer_local --dbname tazkeer_content --apply-schema` (schema: `database/postgres/migrations/002_owner_override_dev_import.sql`). The run is idempotent, deletes only its own edition rows, verifies every text field against the source files, and fails loudly on any mismatch.

**Dispositions are unchanged:** rights review and scholarly review both remain `not_started`; every row above stays Blocked for production, public web, VPS, Git and distribution until written permission and scholarly approval exist.

### 7.10 Pre-frontend reference work (8 December 2026)

**Quran font: Amiri Quran 1.003.** Pinned release `1.003`, tag commit `1b52c61`, `Amiri-1.003.zip` SHA-256 `81af0aff…44d05e`, OFL-1.1 with no Reserved Font Name. It covers **all 69** distinct code points of Tanzil Uthmani v1.1. HarfBuzz 0.57 shaped all **6,236 ayahs (702,185 glyphs) with zero missing glyphs**. DigitalKhatt Old Madina, shaped the same way, fails ayahs 11:41 and 12:11. Disposition: **Candidate — verify**. A human render review of mark placement is still required, because automated shaping cannot judge it.

**Kaaba coordinate and Qibla.** The adhan-js constant (21.4225241, 39.8261818) and OpenStreetMap way 103914569 (21.4225079, 39.8261890) are **1.94 m apart**. Across 15 test cities that changes any bearing by at most 0.00004°. Spherical great-circle bearings differ from WGS84 ellipsoidal ones (GeographicLib 2.1) by at most **0.262°** (Wellington), far below typical phone-compass error. Vectors: `data/test-vectors/qibla-v1.json`.

**Prayer-method defaults v0.** `scripts/build_prayer_method_defaults.py` writes `data/regional-profiles/prayer-method-defaults.v0.json`, with 250 entries matching the owner-approved list. Of these:

- 7 entries cite a region stated in adhan-js `METHODS.md` (AE; SG, MY, ID; US, CA, GB).
- 7 use a preset named for the country's authority (EG, SA, KW, QA, TR, IR, PK).
- 236 use the global MuslimWorldLeague fallback.

All 250 are `calculated_estimate`, with authority `not_researched`. Asr and polar-circle defaults need review.

**Hijri vectors.** `data/test-vectors/ummalqura-month-starts-1343-1500.json` is committed with its MIT attribution. The table has **8 historical months of 28 or 31 days**, all in 1343–1364 AH (1925–1945), kept as published. None occurs from 1365 AH onwards.

**Tests.** `python3 -I -m unittest discover -s tests -v` runs 6 tests, all passing on 8 Dec 2026. They cover coverage and labels of the defaults, Qibla formula reproduction and ellipsoid tolerance, and Hijri month sequence and lengths.

**Drafts for owner decision:** `docs/14_SOURCES_AND_CREDITS_DRAFT.md`, ADR 0004 (website framework, Proposed), ADR 0005 (first web release scope and gates, Proposed).

### 7.11 Hisn al-Muslim reference candidates (8 December 2026)

This implements ADR 0005, decision 2: *Hisn al-Muslim* is the base, and missing references are proposed from HadeethEnc, or from the Quran for ﴿ ﴾ passages.

**Method.** `scripts/match_hisn_references.py` (method `char4gram_idf_containment`, version 2) compares a derived, letters-only form of each text, never stored. Hadith matching scores how much of the dhikr's rarity-weighted character 4-grams appear in a HadeethEnc entry. Rarity weighting stops shared boilerplate from creating false matches. Quran matching anchors ayahs that the passage quotes fully or partly, joins neighbouring ayahs, and tolerates Uthmani vs standard spelling. Results go to `content.adhkar_reference_candidates` (migration 004), all with `status = 'proposed'`. Only reviewer-confirmed rows appear in `v_hisn_confirmed_references`, which currently returns 0 rows.

**Results (267 items, 312 candidate rows):**

| Best candidate per item | Items |
|---|---:|
| Strong (≥ 0.90) | 108 |
| Partial (0.70–0.89) | 58 |
| Weak (0.50–0.69) | 27 |
| None | 74 |

- **Post-prayer chapter (25), 8 items:** 3 strong, 3 partial, 1 weak, 1 none.
- **Morning/evening chapter (27), 24 items:** 5 strong, 8 partial, 2 weak, 9 none.
- **Quran passages:** 20 of 22 ﴿ ﴾ passages in 16 items matched, e.g. 2:255, 2:285–286, 3:190–200, 112–114, 43:13–14 and 2:201. The two unmatched passages are 3 and 22 letters long.

**Spot-check quality (engineering, not scholarly):**

- Sampled strong and partial matches were the expected hadith.
- About half the weak matches were wrong, for example a long narrative hadith matched only through common phrases.

Weak rows are therefore low-confidence prompts for the reviewer, not references.

**Review sheet:** `content/imports/tazkeer-owner-override-dev-2026-12-08/processed/hisn-reference-review-sheet.csv` (git-ignored, UTF-8 with BOM). Chapters 25 and 27 come first. It has one row per item × candidate, plus blank decision and note columns.

**Not done by design:** no reference is shown, written into Hisn text, or marked confirmed without the scholarly reviewer. Items with no confirmed candidate display with no reference rather than an inferred one. Tests: `tests/test_hisn_matching.py` (synthetic text only). The full suite runs 16 tests, all passing.

## 8. Research sources checked on 8 December 2026

- [Quranpedia versioned dumps and removals](https://api.quranpedia.net/dumps?lang=en) and [API usage policy](https://quranpedia.net/api-docs#usage-policy)
- [QUL resource/licensing FAQ](https://qul.tarteel.ai/faq)
- [OpenDua data licence](https://opendua.org/licence/data), [audio licence](https://opendua.org/licence/audio), and [API documentation](https://opendua.org/developers)
- [QUD Quranic Universal Audio releases and dataset terms](https://github.com/QUD-Technologies/quranic-universal-audio/releases)
- [HadeethEnc download/republishing terms](https://hadeethenc.com/en/home)
- [Sunnah.com API and offline-data status](https://sunnah.com/developers)
- [Open-Hadith-Data repository and database/content licence](https://github.com/mhashim6/Open-Hadith-Data)
- [Islam Ware source repository referenced by Open-Hadith-Data](https://github.com/ceefour/hadith-islamware)
- [Fawaz hadith API source references](https://github.com/fawazahmed0/hadith-api/blob/1/References.md)
- [Unified Six dataset record](https://zenodo.org/records/23354502) — excluded as a production source because it identifies English as machine-translated and grouping as machine-assisted/unreviewed.
- [AlAdhan API terms](https://aladhan.com/credits-and-terms)
- [GeoNames export page](https://www.geonames.org/export/) and [official dump readme](https://download.geonames.org/export/dump/readme.txt)
- [IANA timezone source](https://www.iana.org/time-zones)
- [OpenStreetMap data licence](https://www.openstreetmap.org/copyright) and [Mosq open-data listing](https://mosq.app/open-data)
- [Egypt Dar Al-Ifta moon-sighting process](https://www.dar-alifta.org/en/service/lunar-months-moon-sighting)
- [Egypt Survey Authority prayer timetable reference](https://www.esa.gov.eg/praytimes.aspx)
- Audit pass 2 (§7): [adhan npm registry](https://registry.npmjs.org/adhan), [batoulapps/adhan-js](https://github.com/batoulapps/adhan-js), [adhan_dart on pub.dev](https://pub.dev/packages/adhan_dart), [hijri on pub.dev](https://pub.dev/packages/hijri), [Seen-Arabic adhkar README](https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB), [fitrahive/dua-dhikr](https://github.com/fitrahive/dua-dhikr), [hisnmuslim.com](https://www.hisnmuslim.com/), [binwahaf.com](https://www.binwahaf.com/), [HadeethEnc about](https://hadeethenc.com/en/home/about). Sunnah.com and dorar.net returned HTTP 403 to automated fetches on this date.
