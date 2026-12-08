# Tazkeer Data Completeness Register

**Status:** Working inventory; not a production approval record
**Checked:** 8 December 2026
**Scope:** Owner-approved P0–P2 catalogue in `docs/02_PRODUCT_VISION.md`
**Current source snapshot:** `docs/12_CONTENT_DATA_IMPORT.md`

## Owner scope decisions (8 December 2026)

- Hadith target: the complete Kutub al-Sittah (Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawud, Jami` al-Tirmidhi, Sunan al-Nasa'i, and Sunan Ibn Majah). This is a content-scope decision, not rights or scholarly approval.
- Quran translations and tafsir: Arabic and English are the currently proposed languages. The exact English tafsir work and exact translation editions remain to be named; Arabic/English UI does not by itself establish religious-content coverage.
- Geography: target coverage is every country from the first release. Calculation availability and validation against local/official practice are tracked as separate coverage states.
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
| Post-prayer adhkar | None mapped as post-prayer | P0 explicitly requires a selected post-prayer set. HadeethEnc category 465 is titled “Dhikr during Prayer,” so it cannot stand in for post-prayer content. | Identify a named edition and item references, then verify exact rights and scholarly review. Do not infer the missing collection from a category label. |
| Expanded adhkar occasions | Partial HadeethEnc categories; several occasions remain unmapped | Sleep/waking, travel, eating, ablution and other target occasions need a deliberate item/category selection; the presence of related hadith does not make each one an adhkar item. | HadeethEnc has related source categories; OpenDua has a versioned API/dataset, but its CC BY 4.0 covers its own English, transliteration and metadata, not the underlying dua/Quran/hadith text. Use only after linking every Arabic item to its own permitted source. |
| Hadith library and grading | HadeethEnc Arabic/English snapshot, categories and source fields | Owner selected the complete Kutub al-Sittah. The snapshot is not a complete six-collection corpus. No complete Arabic+English self-hosted corpus with verified edition-level rights has been cleared. | HadeethEnc permits republishing its translations only under conditions and is not itself a complete six-book corpus. Sunnah.com says its API covers only part of its content and has no offline dump. Open-Hadith-Data traces to Islam Ware editions whose redistribution rights remain unclear; Fawaz API code licence does not settle its source texts/translations. Do not scrape or import until exact editions and rights are cleared. |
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

## 7. Research sources checked on 8 December 2026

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
