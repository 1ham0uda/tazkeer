# Tazkeer Public Website and Browser Experience Plan

**Status:** Web-first delivery and full feature-catalogue direction approved by owner; implementation details proposed
**Product:** Tazkeer (تذكير)  
**Domain:** `tazkeer.app` (owner reports purchase; domain and DNS control not independently verified)  
**Prepared:** 8 December 2026

## 1. Purpose

The public website is part of the product, not just a temporary landing page. It should serve four distinct jobs:

1. **Public product identity:** explain what Tazkeer does, who it serves, what is and is not included, and how it treats privacy and religious content.
2. **App-store and user support:** provide stable privacy, contact, support, source/credit and other applicable legal pages; link to the official App Store and Google Play listings when they exist.
3. **Discovery:** make useful product and approved content pages accessible to people searching the web. Search indexing can help users discover the project but cannot be guaranteed and does not replace user research or app quality.
4. **Browser access:** provide browser counterparts for the approved Islamic feature catalogue so users can read and use Tazkeer without installing the mobile app. Delivery is staged, and browser/device capability differences are disclosed feature by feature.

The product owner clarified that the project may run external campaigns encouraging people to visit the site or install the application. The site and application will not contain ad placements, commercial sponsorships, paid tiers, subscriptions, paywalls or other profit-oriented advertising inventory.

These jobs have different requirements. Store/legal pages and browser tools can ship in staged increments. The owner-approved target scope is the full P0–P2 feature catalogue in `docs/02_PRODUCT_VISION.md`; each religious asset and methodology still has independent rights, scholarly and regional-validation gates.

## 2. Product boundaries

### Product/support site

The initial public site should be a small, complete, maintained product surface. Proposed pages:

- Home/product overview, with accurate descriptions of currently available features.
- Features and platform availability, updated to reflect actual iOS/Android release state.
- Download page with official store links and a clear fallback when a store release is not yet available.
- Privacy policy that matches both website and app data practices.
- Support/contact page with a monitored contact channel and a route to report content errors or rights concerns.
- Sources and credits for any religious or third-party material displayed on the site.
- Terms of use or other legal notices if counsel/owner determines they are needed.
- Project/non-profit and funding transparency information when the receiving entity and reporting process are defined.
- Optional FAQ and accessibility statement, after the answers and support process are owned.

Do not publish fake availability badges, placeholder links, unsupported product promises, incomplete policy text, or claims that users can rely on a feature that is not live.

### Browser product experience

The browser client is a core product surface, not an optional marketing add-on. Its target catalogue includes prayer times, Qibla, Quran, adhkar, and the other modules listed in `docs/02_PRODUCT_VISION.md`. Implement the catalogue by vertical slices, with a capability matrix for browsers, iOS and Android. Each feature needs a user journey, verified source/method, rights model, accessibility bar, maintenance owner and release criteria.

Do not simply expose the app database or admin API to browsers. The mobile app and browser client should share stable feature definitions, content IDs, approved release manifests and API contracts, while each has a supported presentation and update path. Prayer calculations and Qibla bearing should run locally where possible; precise coordinates and worship activity are not sent to the VPS by default.

## 3. Content and religious-safety gates

Every religious asset needs a separate record for web use. Existing app clearance does not imply that the material may be published as a public web page or indexed by search engines. An “open source” label is not enough: verify the exact source, edition/version, licence, provenance, attribution, public display, hosting/cache, indexing/snippet and browser/offline redistribution terms.

For each Quran, hadith, adhkar, translation, tafsir, image, font or recording, record whether permission covers:

- Display on public web pages.
- Hosting on the project's server and any CDN/cache.
- Search-engine crawling and indexing.
- Search-result snippets, cached copies and previews.
- Browser-side storage, printing, copying or downloads, if offered.
- Attribution, source links, versioning, geography and removal requirements.
- Reuse alongside translations, annotations, audio or app-generated interface text.

Rights approval and scholarly approval remain separate. A public page must also preserve source/version/checksum metadata, exact canonical content, attribution and correction/withdrawal history. Search snippets and external caches must be considered when defining correction response. `noindex` is not a substitute for permission to display or host an asset.

Never generate, paraphrase, machine-translate, vocalise, complete, correct or grade religious text for the site. Do not create pages at scale from generated combinations or unreviewed records merely to target search queries. If a user reports a suspected Quran mismatch, route it into the established high-severity content incident flow and pause the affected release/item as required by content governance.

## 4. Search discovery principles

The aim is to help people find useful, trustworthy pages, not to promise a search position. Search platforms decide whether, when and how to index a site. A page appearing in a result may expose text through snippets, cached results or previews, so indexing has rights and privacy implications.

Proposed technical practices:

- Give each useful public page a stable, descriptive URL, meaningful title, concise description and accurate visible content.
- Use distinct Arabic and English routes, correct document language and RTL/LTR direction. A locale switch must not silently equate language with location.
- Use canonical URLs to avoid duplicate copies and language alternates only when the corresponding translated page exists.
- Maintain XML sitemaps for public pages intended for indexing; maintain `robots.txt` and page-level index controls for drafts, admin paths, internal search, duplicate filters and private endpoints.
- Avoid indexing empty search results, arbitrary query parameters, sort/filter combinations, preview pages and duplicate content releases.
- Use structured data only if it accurately describes information already visible on the page and is supported by current search documentation. It does not guarantee enhanced display or ranking.
- Keep page titles, dates, authors/reviewers and source statements truthful. Show an update/review date only when a real review occurred.
- Provide useful, readable pages with clear source and correction information. Do not use keyword stuffing, doorway pages, cloaking, fake reviews, hidden text, automated mass pages or manipulative app-store ranking tactics.
- Recheck search-engine documentation at implementation/release time because crawl and appearance systems change.

Google's own guidance emphasizes useful content and describes titles/snippets and structured data as ways to help it understand and present pages; none guarantees ranking or a rich result. See [Google Search Essentials](https://developers.google.com/search/docs/essentials), [SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), and [site appearance FAQ](https://developers.google.com/search/help/site-appearance-faq).

## 5. Store-review and trust readiness

The public domain should host stable, non-login-gated privacy and support pages before store submission. Google Play's current review guidance specifies a valid HTTPS privacy-policy URL that is publicly accessible worldwide without login/geofencing and presented as a standard webpage rather than only a PDF. Apple's current guidance requires privacy-policy links in the app and store metadata and a user-support URL/contact route. Keep the website, app, store listing and privacy declarations aligned. Provide accurate owner/developer contact details and functional links. The user should be able to understand the app, its limitations and how to report a problem.

Apple requires privacy-policy links in the app and store metadata and describes app completeness, working URLs, support access and review expectations in its [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) and [App Review preparation guidance](https://developer.apple.com/app-store/review/). Google Play requires a publicly accessible privacy policy and documents review/app-content preparation in [Prepare your app for review](https://support.google.com/googleplay/android-developer/answer/9859455). Requirements change; verify current text before every submission.

Keep external campaign placements distinct from promotions rendered inside the app. Google Play's current guidance treats in-app house ads that promote the developer's own apps as ads for the app-content declaration. Tazkeer's direction is external outreach only; do not add in-app house ads, banners, interstitials or ad SDKs. Complete the store's ads declaration based on the actual submitted application.

Having a website does not guarantee approval. The native application must offer useful integrated functionality and must not be a thin website wrapper. The listing and website must not claim features, rights, geographic accuracy or religious review that the released app does not have.

## 6. Localization, accessibility and reliability

- Arabic and English public pages are expected at public launch for core information. Arabic pages must be RTL and English pages LTR.
- Language choice is independent from GPS, country and prayer calculation profile.
- Test text resizing, keyboard navigation, focus order, contrast, semantic headings, screen readers, links, forms, error messages, mixed-script content and scripture legibility.
- Do not rely on automatic translation for religious content. UI translation is separate from licensed religious-content editions.
- Keep privacy, download, support and attribution pages usable on small screens and with slow connections.
- State content update/version status where it helps users; do not present stale or withdrawn content as current.
- Make support and issue-report routes monitored and assign an operational owner before public launch.

## 7. Privacy, campaigns and measurement

The project may consider external campaigns to encourage app downloads or website visits. Campaign platform, budget, target geography, funding source, creative rights and measurement require owner/privacy/financial review before any campaign is run. This permission to consider outreach does not authorize in-product advertising or commercial sponsorship.

Default website measurement policy:

- No third-party advertising pixels, behavioral retargeting, cross-site tracking or ad SDKs.
- Do not profile visitors by religious interest, reading history, prayer activity or sensitive search terms.
- Do not send precise location, prayer history, Quran/adhkar interaction or personal content to analytics systems.
- Prefer no analytics until a concrete operational question exists. If measurement is proposed, document the specific events/fields, purpose, retention, access, vendor, consent/legal basis, user controls and deletion process first.
- Minimise server logs and define retention. Search and support logs can expose sensitive religious interests; restrict access and do not repurpose them for advertising.
- Keep campaign attribution coarse and privacy-preserving where practical; do not create a user-level worship profile to measure installs.

## 8. Domain and operational readiness

The project owner reports that `tazkeer.app` has been purchased through Spaceship. Purchase is not independently verified in this workspace. Before public launch, the owner/operations lead should verify:

- Registrar account control, recovery methods and renewal billing owner.
- DNS zone control, intended nameservers, records and change approval process.
- HTTPS certificate issuance and renewal monitoring.
- Canonical host choice (`https://tazkeer.app` versus `https://www.tazkeer.app`) and redirect behavior.
- Domain email/contact route ownership and anti-spoofing records if project email is enabled.
- Hosting/deployment owner, backups for mutable site content, security updates, monitoring and incident response.
- Account recovery and separation of registrar credentials from hosting/app secrets.
- Name/trademark and legal entity review appropriate to intended distribution. Do not represent the name as trademark-registered without evidence.

No registrar, DNS, email or hosting mutation is authorized by this planning document.

## 9. Proposed delivery sequence and gates

### Web Gate A — Architecture and ownership

Agree on audiences, page inventory, first supported languages, feature acceptance criteria, support owner, web/mobile contracts and release order. The full catalogue is approved target scope; the first increment is selected by dependency/readiness. Confirm the name and domain operationally without exposing credentials.

### Web Gate B — Legal, privacy and content readiness

Review privacy/terms/support information with the relevant owner; complete per-asset web rights and scholarly review for every religious item to be published; define correction/takedown and cache/search withdrawal steps; decide measurement policy.

### Web Gate C — Public site and first browser increment

Build and operate product/support pages plus the first accepted browser feature slices, Arabic/English navigation, accessible layouts, functional contact/privacy/store links, deployment security, monitoring and content update ownership. Do not display content until its exact web-use gates pass.

### Web Gate D — Catalogue completion

Continue the approved catalogue after Gates A–C through staged feature releases. For each slice, verify exact rights and scholarly approvals, source-linked content, integrity checks, indexing rules, network behavior, accessibility, update rollback and withdrawal handling. Coordinate mobile work against shared contracts.

### Web Gate E — Discovery and campaigns

After pages and content are accurate and stable: configure search-engine verification/sitemaps as appropriate, inspect indexing/crawl behavior without promising outcomes, and consider external app-promotion campaigns under privacy and non-profit financial governance.

## 10. Acceptance criteria

- Every public core page has an owner, accurate purpose, Arabic/English state, accessibility check and maintenance date.
- Privacy/support/contact URLs are publicly reachable without account, geographic restriction or PDF-only presentation, and are linked from the app/store listings as required.
- Store and website descriptions match the released app and its data practices.
- Every religious asset has web-specific rights, attribution, source/version/hash and required reviewer status before publication or indexing.
- Canonical text is unchanged; integrity checks map display output to the approved source release.
- Internal search and private/admin routes are not accidentally exposed to indexing.
- Correction/withdrawal contacts and responsibilities are tested; affected content can be disabled or replaced through a versioned process.
- Campaign tracking, if used, is documented and does not build a profile of worship activity.
- No ad placements, commercial sponsorships, paid tiers or paywalls exist in the website or application.

## 11. Open decisions

1. Which web features form the first increment, based on dependencies and available reviewers? The target feature catalogue is approved.
2. Which exact assets may be publicly displayed and indexed, including snippets and caching?
3. Which framework, rendering model and hosting arrangement best fit the actual team and update cadence?
4. Who owns domain administration, security updates, support requests, content reports and public-page maintenance?
5. What are the privacy policy, terms, contact identity and non-profit transparency disclosures for the legal entity that will publish the site and app?
6. What minimal measurement, if any, is worth the privacy and operational cost?
7. What external campaign budget, platform and approval process may be used, and how will results be measured without sensitive profiling?

## Offline support on the web

Owner decision, 8 December 2026: the website does not need offline support. That means no PWA install, no service worker and no offline content caching. Offline-first remains a requirement of the mobile app. Web pages may still keep user state such as bookmarks, tracker entries and counters in the browser.
