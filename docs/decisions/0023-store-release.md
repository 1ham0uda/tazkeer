# 0023 — First store release: accounts, content, review and builds (stage M8)

- **Status:** Approved by the project owner (13 December 2026), from the choices in `docs/18_STORE_RELEASE_STUDY.md` §8
- **Date:** 13 December 2026

## Decisions

1. **Developer accounts in the owner's own name** on the App Store and Google Play (individual accounts).
   - Apple: 99 USD a year; no fee waiver (it is only for registered non-profit entities).
   - Google Play: 25 USD once. A new personal account must run a **closed test with at least 12 testers for 14 days in a row** before production access, so the closed test starts as soon as the first Android build exists.
2. **The first version ships with all current content**, at the owner's responsibility. This covers the hadith, Hisn al-Muslim adhkar, the Names explanation, the adhan recordings and the recitations, which have no rights-holder permission on record (ADR 0003, 0012; `docs/03` §4.7).
   - This is an owner override of the release gates in `docs/03_RELIGIOUS_DATA_SOURCES.md` §6. It is not a rights clearance.
   - Risk accepted: a rights complaint to Apple or Google can remove the app, and repeated complaints count against the developer account.
   - The takedown path stays ready: the sources screen asks rights holders to contact us, and any asset can be removed in an update.
3. **Public release without the scholarly review.** The owner's reasoning: every text is shown verbatim from a named source.
   - This replaces the M8 gate in `docs/16_MOBILE_APP_PLAN.md`.
   - Store listings and the app must not say the content was reviewed or approved by scholars.
4. **iPad is supported in the first version** (`supportsTablet: true`). iPad screenshots (13-inch) are required and the app must be checked on an iPad simulator.
5. **Builds are made locally**, chosen by the coding agent at the owner's request:
   - iOS: Xcode on the owner's Mac (archive, then upload with Xcode or Transporter).
   - Android: Gradle `bundleRelease` on the owner's Windows PC, where the Android SDK is installed. Play App Signing, with the upload key kept by the owner outside git.
   - Expo's EAS Build service is not used: it would add an outside service and hold the signing keys (AGENTS.md §5).
6. **The worship tracker is declared as sensitive religious data** in the App Store privacy label ("Sensitive info") and the Google Play Data safety form ("Religious beliefs"). It is collected only when the person signs in, is optional, and is not shared.

7. **Android full-screen adhan** (owner, 13 December 2026): declared in Play Console as alarm functionality (the adhan alarm the person sets per prayer), with a short screen recording. If Google refuses the default grant, the app sends the person to the "Manage full-screen intents" setting and falls back to an ordinary notification until it is allowed.
8. **EU: not a trader** (owner, 13 December 2026). The app is free and non-profit, so the owner declares non-trader status under the Digital Services Act. No contact address or phone is shown on the EU listing, and the app stays available in the EU.

## Done in the repository (13 December 2026)

- `mobile/app.json`:
  - version 1.0.0, iOS build number 1, Android versionCode 1;
  - `usesNonExemptEncryption: false` (HTTPS only);
  - blocked the Android permissions the app does not use (`SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`).
- `mobile/assets/icon.png`: the alpha channel removed; every pixel was already fully opaque, so nothing visible changed. The App Store refuses icons with alpha.
- Website:
  - the privacy policy has a section for the mobile app;
  - a public account-deletion page `/{locale}/account/delete` for the Google Play Data safety form.

## Still open

See `docs/18_STORE_RELEASE_STUDY.md` §9:
- the Android first run;
- store accounts (the EU answer is decided: non-trader);
- screenshots and listing text;
- the Play Console declarations (full-screen intent, foreground service, Data safety, content rating, target audience);
- App Privacy and the age questionnaire;
- TestFlight and the closed test.
