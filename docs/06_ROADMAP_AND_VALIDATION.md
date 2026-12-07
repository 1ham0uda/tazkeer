# Roadmap, Discovery Plan, and Open Decisions

**Status:** Proposed; milestones are gate-based, not calendar promises  
**Prepared:** 6 December 2026

## 1. Guiding principle

Do not start by building the largest feature list. First prove that users have a meaningful unmet need, identify a religious-content review process, clear the rights for the first datasets, and validate the core calculations.

## 2. Discovery phase

### Suggested participants

Conduct 12–15 user interviews and 3–5 specialist conversations.

| Participant type | Suggested count | What to learn |
|---|---:|---|
| Everyday Islamic app users | 5–6 | Current habits, switching, pain points and trust |
| Quran-focused readers | 3–4 | Reader quality, script, layout, bookmarks, offline needs |
| Users who rely on adhkar | 2–3 | Collection expectations, references and repeat-count preferences |
| Qualified religious/content reviewers | 2–3 | Review qualifications, sourcing, presentation and corrections |
| Mobile engineering / accessibility / security reviewers | 1–2 | Technical risks and production requirements |

Avoid interviewing only friends who will be polite. Include people who currently use competing apps and people who stopped using them.

### User interview questions

1. Which Islamic apps or websites do you currently use, and for what exact tasks?
2. Walk me through the last time you checked prayer times or Qibla.
3. What do you do when the prayer time in an app differs from a local mosque or official timetable?
4. Which Quran reader do you use? What frustrates you about it?
5. Do you read offline? When and why?
6. Which adhkar do you use regularly, and how do you verify the wording and reference?
7. Have you ever stopped trusting an app because of an incorrect text, translation, time, or notification?
8. Which feature do you use daily, weekly, or rarely?
9. What personal information would you refuse to share with an Islamic app?
10. Would a no-account, offline-first app matter to you? What would make it useful?
11. What is missing from your current app that you would genuinely switch for?
12. Would you consider making a voluntary contribution to support a free non-profit app? What transparency and safeguards would you expect?
13. May we invite you to test a prototype?

Ask for examples and observed behaviour; do not lead interviewees toward the desired answers. Recruit participants from more than one country and include both Arabic- and English-language users.

### Specialist/reviewer questions

1. What qualifications and scope are appropriate for reviewing Quran, hadith, adhkar, translations and tafsir?
2. Which editions and publishers should be used for the initial Arabic text and selected adhkar?
3. Which references and citation format are required for every item?
4. How should differences in hadith grading be shown?
5. What content is inappropriate to simplify or display without context?
6. What review evidence and dual-approval process should be mandatory?
7. What is the process for handling a reported error or a disputed item?
8. Can the reviewer recommend rights holders or publishers for content licensing?

## 3. Competitor evaluation exercise

Choose at least four competing apps and test them hands-on on Android and iOS where possible. Score each area from 1 (poor) to 5 (excellent), and include evidence/screenshots and tester notes.

| Area | What to assess |
|---|---|
| First launch | Permissions, location flow, language, account requirement |
| Prayer | Method selection, accuracy transparency, manual offsets, city support |
| Alerts | Permission education, exactness expectations, full adhan versus simple alert, per-prayer controls |
| Quran | Script, diacritics, fonts, navigation, search, page view, reading progress |
| Audio | Reciters, background playback, downloads, rights/attribution visibility |
| Adhkar | Categories, sources, repeat count, translations, quality and readability |
| Offline | What genuinely works with the network disabled |
| Privacy | Account requirement, location/data collection, privacy controls |
| Accessibility | Text sizing, contrast, screen reader labels, language direction |
| Funding transparency | Voluntary contributions, operating-cost reports, no ads/subscriptions/paywalls |

Do not copy the competitor's content, code, design assets, or database. The purpose is to learn from the user experience and compare product coverage.

## 4. Delivery roadmap and approval gates

### Gate 0 — Product and delivery alignment

Deliverables:
- Stakeholder interviews and research summary.
- Initial user segments and top validated pain points.
- Global distribution objective and initial list of validated country/region profiles.
- Arabic and English confirmed as mandatory first-release UI languages, with RTL/LTR acceptance criteria.
- Confirmed web-first sequence and the complete P0–P2 feature catalogue as target MVP scope, delivered in stages.
- Owner-approved visual identity direction and coordinated light/dark theme tokens before production screen design; include Arabic RTL and English LTR prototypes and contrast/accessibility review.

Exit criteria:
- Clear evidence of a real unmet problem.
- Agreement on global availability as the product direction and the first countries/regions to validate.
- Agreement that Arabic and English ship together in the first public release.
- Agreement on who the first users are and the first product promise.
- Agreement on browser/mobile capability differences and the shared contracts required before parallel client implementation.
- Owner approval of the visual direction and light/dark theme behavior, with accessible Arabic/English prototypes reviewed before production UI work.

### Gate 1 — Religious data and rights readiness

Deliverables:
- Completed source register for MVP content.
- Rights clearance for the exact use: app bundle, backend hosting, offline storage, and updates.
- Named scholarly reviewer(s) and written review workflow.
- Quran integrity test plan and adhkar item review format.

Exit criteria:
- No MVP content depends on an unclear licence.
- Review responsibilities and correction process are assigned.

### Gate 2 — Technical proof of feasibility

Deliverables:
- Web and mobile proof of concept for shared localization/design/content contracts; web is the first production client. Flutter remains proposed pending stack approval.
- Local database proof of concept.
- Prayer calculation benchmark harness.
- Qibla compass proof of concept on representative devices.
- Offline content manifest prototype.
- VPS deployment proof of concept.

Exit criteria:
- Calculation differences understood and accepted by reviewers.
- Core flows operate without a server after content installation.
- No critical security or data-integrity issue remains open.

### Gate 3 — Web-first target MVP build

Deliverables:
- Public product/support pages and staged browser counterparts for the full approved feature catalogue.
- Browser prayer calculation and Qibla bearing locally, with explicit sensor/notification fallback behavior.
- Mobile implementation begins against shared contracts once those contracts and the web foundation are stable; native notifications and device integrations are mobile-specific strengths.
- Content source/attribution screens.
- Admin content import, review and release tooling.
- QA test suite and privacy documents.

Exit criteria:
- All release checklists pass.
- No unapproved content is present in the production bundle.

### Gate 4 — Web and mobile closed beta

Deliverables:
- Testflight/internal Android build.
- Device and offline test results.
- User feedback and bug triage.
- Reviewer sign-off on the exact released content.

Exit criteria:
- High-severity content, prayer-time and notification issues resolved or clearly scoped.
- Users can complete core tasks without assistance.

### Gate 5 — Public launch readiness

Deliverables:
- Final app-store materials and privacy policy.
- Production deployment, monitoring and backups.
- Support and content-correction workflow.
- Rollback and incident response process.

Exit criteria:
- Operational owner assigned.
- Restore test complete.
- Rights and scholarly sign-offs archived.
- Public website pages are complete in Arabic and English where required; app-store links, support/contact, privacy and applicable terms pages are live, accurate and tested.
- Any browser-displayed or indexed religious content has a separate web-use rights decision, scholarly approval, attribution, integrity evidence and correction/withdrawal process.
- Domain, DNS, TLS, renewals, operational contact and security ownership are verified.
- External campaign spending and measurement (if any) follow privacy and non-profit financial governance; in-product ad placements remain excluded.

## 5. Initial backlog

### Product / research
- [ ] Interview 12–15 target users.
- [ ] Interview 3–5 content/religious/technical specialists.
- [ ] Test current competitor apps hands-on.
- [x] First-release languages: Arabic and English.
- [ ] Define the completeness checklist for both locales and audit every screen, notification and accessibility string.
- [x] Confirm target MVP scope: complete P0–P2 catalogue, with staged delivery; do not add features outside it without approval.
- [ ] Define operational non-goals and boundaries for the first delivery increment.
- [ ] Decide whether first Quran reader is verse-based or page-based.
- [x] Select the Warm Archive direction and prepare initial light/dark identity prototypes; final logo/icon, typography, accessibility review and production token approval remain open.
- [ ] Approve logo/app icon direction, licensed Arabic/English UI typography, and reusable app/web design tokens.
- [ ] Validate readability and accessibility in both themes, both UI languages, and enlarged text sizes.

### Religious content
- [ ] Obtain exact Tanzil text version and preserve its required notice.
- [ ] Build Quran integrity checks.
- [ ] Identify the exact adhkar book edition and reviewer.
- [ ] Verify each adhkar dataset's underlying content rights, not only repository licence.
- [ ] Defer hadith/tafsir/translation/audio until per-edition rights are clear.
- [ ] Establish reviewer credentials and sign-off records.

### Prayer and calendar
- [ ] Implement prayer calculation test harness.
- [ ] Collect Egyptian Survey Authority benchmark samples through permitted means for the Egypt profile.
- [ ] Define a country/region profile schema and select the first additional country profiles for validation.
- [ ] Identify a recognized local prayer-time reference and acceptable timing differences for each selected profile.
- [ ] Define manual location and location permission UX.
- [ ] Define the Egypt Hijri policy and Dar Al-Ifta announcement process.
- [ ] Define a region-by-region Hijri policy process, including how to label calculated dates where no verified local announcement source is available.

### Engineering
- [ ] Audit VPS CPU/RAM/storage/OS/firewall/backup capacity.
- [ ] Select Flutter/Dart versions and pin compatible dependencies.
- [ ] Create monorepo or multi-repo decision.
- [ ] Implement SQLite migration and content manifest proof.
- [ ] Deploy NestJS/PostgreSQL behind Caddy.
- [ ] Build minimal admin role and audit log.
- [ ] Add Android/iOS device matrix for notifications and sensors.

### Operations and legal
- [ ] Draft privacy policy and terms of use.
- [ ] Decide data retention and account policy.
- [ ] Record third-party licences and required notices.
- [ ] Establish security update, backup and restore ownership.
- [ ] Define process for copyright takedown and religious-content correction reports.

## 6. Open decisions register

| ID | Decision | Current proposal | Owner | Status |
|---|---|---|---|---|
| D-001 | Product/brand name | Tazkeer (تذكير), selected by project owner | Project owner | Approved for project naming; trademark/brand clearance and visual identity not assessed |
| D-002 | Public web domain | `tazkeer.app`, reported purchased by project owner | Project owner/operations | Approved as intended public domain; registrar, DNS, TLS and deployment control to verify |
| D-003 | Product availability | Global distribution is the target; regional accuracy is validated country by country, with Egypt as an initial reference profile | Founder/product | Approved direction; implementation details open |
| D-004 | First-release languages | Arabic and English are both mandatory from the first public release | Product/design | Approved direction |
| D-005 | Mobile framework | Flutter | Engineering | Proposed |
| D-006 | Quran source | Tanzil Uthmani text candidate, verbatim with attribution | Content/rights | Candidate — verify |
| D-007 | Quran reader layout | Verse-by-verse MVP | Product/engineering | Proposed |
| D-008 | Adhkar dataset | Seen-Arabic + fitrahive candidates | Content/rights | Candidate — verify |
| D-009 | Hadith library | Included in target MVP catalogue; implement after exact per-collection/edition rights, grading provenance and scholarly review | Content/rights | Scope Approved; release gated |
| D-010 | Audio recitations | Included in target MVP catalogue; implement after exact recording, streaming and offline-use rights are documented | Content/rights | Scope Approved; release gated |
| D-011 | Prayer calculation | Adhan-based candidate; benchmark for Egypt | Engineering/reviewer | Candidate — verify |
| D-012 | Egypt prayer benchmark | Egyptian Survey Authority schedules | Product/reviewer | Proposed; permission for bulk reuse unresolved |
| D-013 | Hijri date | Calculated locally plus regional official adjustments | Product/content | Proposed |
| D-014 | User accounts | No mandatory account in MVP | Product/security | Proposed |
| D-015 | Cloud sync | Defer; consider opt-in encrypted sync later | Product/security | Deferred |
| D-016 | Funding model | Non-profit; no ads, subscriptions, paywalls or commercial sponsorships. Voluntary individual contributions support documented operating costs | Founder/partners | Approved direction; legal/financial setup to verify |
| D-017 | Object storage | Local filesystem first; evaluate S3-compatible storage later | Engineering | Deferred |
| D-018 | Remote push | Not needed for core local prayer reminders | Engineering | Deferred |
| D-019 | Public website | Web-first full browser client for the approved feature catalogue plus product/support pages at `tazkeer.app`; stage feature delivery and document browser capability limits | Project owner/product | Direction and target scope Approved; stack and first feature-slice order open |
| D-020 | Web religious content and indexing | Per-asset review for public display, hosting, search indexing/snippets, caching and correction/withdrawal | Rights reviewer + scholarly reviewer | Blocked per asset until exact permissions and approvals are recorded |
| D-021 | External promotional campaigns | Campaigns may invite users to visit the website or install the app; no ads shown inside the product | Project owner/finance/privacy | Approved to consider; budget, platforms and tracking rules open |
| D-022 | Website data measurement | No ad-tech pixels or worship profiling by default; assess minimal privacy-preserving measurement only if needed | Privacy/product owner | Proposed; decision deferred until a concrete need exists |
| D-023 | Domain and website operations | Verify registrar control, DNS, TLS renewal, account recovery, hosting, support contact and incident ownership | Project owner/operations | Open; no registrar or DNS changes authorized by this plan |
| D-024 | Visual identity | Warm Archive / أثر دافئ; source board colors are `#BD9278`, `#30252D`, `#F3EDE7`, `#503C4B` | Project owner | Direction and base palette selected; final logo/app icon and legal similarity review remain open |
| D-025 | Light/dark themes | Two coordinated schemes; theme choice independent of language and region; contrast/accessibility requirements in both | Project owner/design | Requirement and base palette approved; supporting tokens are drafts; default theme behavior open |
| D-026 | UI typography and design tokens | Arabic/English UI fonts and shared app/web token system; Quran font/rendering remains separately reviewed | Product/design + rights reviewer | Candidate fonts in submitted guide; license/version and rendering QA still need verification |
| D-027 | Target MVP feature scope | Existing P0–P2 feature catalogue in `docs/02_PRODUCT_VISION.md` is the target MVP across web and mobile; sequence by dependencies and readiness | Project owner | Approved; per-feature acceptance and readiness gates remain |
| D-028 | Web-first and shared client contracts | Build public web first; mobile follows/works in parallel after shared feature, content and API contracts are established | Project owner/engineering | Direction Approved; stack and contract designs remain Proposed |

## 7. Risks and mitigations

| Risk | Why it matters | Mitigation |
|---|---|---|
| Incorrect religious content | Loss of trust and potential harm | Separate rights and scholarly gates; item-level provenance; audit trail |
| Unclear reuse rights | Takedowns, legal exposure, forced removal | Per-asset rights register; written permission; default to not ship |
| Regional prayer/calendar differences | Local conventions and official references vary by country and region | Versioned country profiles, selectable calculation methods, local validation and clear calculated/official labels |
| Notification delays | OS/battery policies can delay or suppress reminders | User permission flow, device testing, clear expectations, graceful fallback |
| Compass inaccuracies | Magnetic interference and device variation | Numeric bearing, calibration guidance, device tests |
| Scope creep | Delays core quality | P0/P1/P2 boundaries and approval gates |
| External provider dependency | API changes, outages, terms changes | Prefer self-hostable licensed content; adapters; version/terms monitoring |
| VPS failure/data loss | App content updates/admin may stop | Backups, restore drills, health monitoring, content retained locally on device |
| Privacy over-collection | Trust and compliance risk | No mandatory accounts, local-first state, data minimisation |

## 8. Partner meeting agenda

1. Explain the concept and intended user problem.
2. Show the complete approved target MVP catalogue and explicitly distinguish staged delivery, blocked assets/methods, and out-of-scope additions.
3. Discuss content accuracy and rights as first-class requirements.
4. Review self-hosted/offline-first architecture and cost/maintenance implications.
5. Ask which assumptions are weak or missing.
6. Identify a qualified content-review partner and source-rights contact.
7. Agree on the discovery activities and who owns each decision.

End each meeting with specific actions, owners and due dates—not a general statement that the idea is good.
