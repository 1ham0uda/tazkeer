# Mobile app plan (Expo / React Native)

**Status:** Approved by the owner, 10 December 2026. Framework in ADR 0018; content in the app in ADR 0019.

**Goal:** an iOS and Android app with everything on tazkeer.app plus what only a phone can do: adhan notifications, a real compass, content that works with no connection, home-screen widgets and background recitation.

**Rules that apply throughout:** AGENTS.md. In particular:
- religious text is never generated or altered;
- core features work with no account and no connection;
- precise location and worship activity stay on the phone unless the person signs in, as on the web (ADR 0015);
- notifications are local, with no promise of delivery;
- Arabic RTL and English LTR are complete from the first release;
- the site palette is fixed (`web/src/styles/tokens.css`);
- the logo is `design/identity/logos/v2/`.

## Before starting: what the owner needs to provide

| Item | Why | When |
|---|---|---|
| Apple Developer Program account (99 USD a year; individual, or organisation with a free D-U-N-S number) | Running the app on our own iPhone for more than a few days, TestFlight, App Store | Before stage M2 |
| Google Play Console account (25 USD once) | New personal accounts must run a closed test with at least 12 testers for 14 days in a row before publishing; organisation accounts are exempt but need a D-U-N-S number | Open it early, so the 14-day test can run during M6–M7 |
| An Android phone and a real iPhone for testing | Owner confirmed both are available (10 December 2026) | From M1 |

## Stages

Each stage ends with something that runs on a phone, in both languages and both themes, with tests passing. Every stage is committed and pushed when finished.

### M0 — Foundation
- Turn the repository into a pnpm workspace:
  - `packages/core` takes the plain-logic modules from `web/src/features`: prayer calculation and methods, country defaults, cities, Qibla, Hijri and the Umm al-Qura table, the tracker contract and statistics, khatma plan, sync and settings merge, listening data, and reminder rules.
  - The web app imports them from `packages/core`.
  - The web tests move with the code. The Docker build context moves to the repository root. The site is deployed and checked unchanged.
- Create `mobile/`:
  - Expo, TypeScript and Expo Router;
  - the Warm Archive tokens and fonts;
  - the v2 app icon and splash screen;
  - Arabic/English text and the light/dark theme.
- Language independent of the phone: the choice is saved, and switching applies RTL/LTR with an app reload.
- Record each new library (licence, maintenance, date) in `docs/DEPENDENCY_REVIEW.md`.
- **Done when:** the empty app opens in the iPhone simulator and on Android, in both languages and both themes, and the web site still passes its tests and works after deploy.
- **Progress (10 December 2026):**
  - Workspace done and deployed:
    - the shared modules live in `packages/core` and the website re-exports them from its old paths;
    - the web tests stay in `web/tests` for now and run against the shared code through those paths;
    - the server builds from a workspace copy in `apps/tazkeer/site`.
  - `mobile/` is created on Expo SDK 58 with Expo Router:
    - the v2 icon and splash screen are in light and dark;
    - the Warm Archive colours are read from `design/identity/tokens/tazkeer-palette.json`;
    - there is a home screen with today's Gregorian and Hijri dates, the Hijri date computed by the shared core;
    - a settings screen offers language and theme;
    - the type check and `expo-doctor` pass.
  - Change from the plan: the direction (RTL/LTR) is applied per screen, so switching language takes effect at once with no reload. If a native component later ignores it, we fall back to the reload approach.
  - Not done yet:
    - fonts (system fonts for now);
    - sharing the web UI dictionaries (M1);
    - running the app on the real Android phone.

### M1 — Prayer times, Qibla, Hijri (offline, no account)
- Location is asked for only when needed, with an explanation. Manual city search is the alternative.
- Prayer times, countdown and settings (method, madhab, high latitude) come from `packages/core`. The same test cases as the web prove identical times.
- Qibla: compass from the phone's heading sensor, calibration guidance, accuracy note, and the bearing as a number when there is no sensor.
- Hijri date with the ±2 day adjustment and upcoming seasons.
- **Done when:** times match the web for the test cities, and the compass has been tested on a real phone.
- **Progress (10 December 2026):**
  - Built, with four tabs: prayer times, Qibla, Hijri and settings.
  - Same calculation code and same wording as the website:
    - the UI dictionaries moved to `packages/core/src/i18n`;
    - the app replaces the few website sentences that mention the browser or the account.
  - Location:
    - asked only when "use my location" or the compass is pressed;
    - offline city search over the bundled GeoNames list;
    - a link to the phone settings when access is off;
    - background location is blocked in the app config.
  - Country names come from a CLDR table (`packages/core/src/geo/country-names.json`, built by `scripts/build_country_names.mjs`), because the phone's JavaScript engine (Hermes) has no `Intl.DisplayNames`.
  - Checked on the iPhone simulator in Arabic/English and light/dark: Cairo times match the website's Adhan calculation to the minute.
  - Left for later:
    - the compass on a real phone (the simulator has no heading sensor);
    - the device tests, deferred by the owner until the app is built.

### M2 — Adhan notifications (phone only)
- A switch for each prayer, an optional reminder before the prayer, silent or sound.
- Scheduled on the phone for the coming days. iOS keeps at most 64 waiting notifications, so the schedule is a rolling window, refreshed when the app opens or runs in the background, and recalculated when the city or settings change.
- Android: exact-alarm permission and battery-saver guidance, explained at the point of need.
- Sound: the adhan by default (three muezzins of the Haramain to choose from (Ali Ahmed Mulla, Naif Fida, Faisal Nouman), owner decision of 10 December 2026, rights still Candidate — verify in docs/03 §4.7), or the system sound, or silent.
- Clear wording that the phone's system can delay notifications.
- **Done when:** tested over several days on a real iPhone and Android phone, including after a restart and a time-zone change.
- **Progress (10 December 2026):**
  - Built: a "Prayer notifications" screen (from the prayer tab and settings) with a switch per prayer, a reminder before the prayer (5–30 minutes), and sound or silent.
  - The schedule is planned by `packages/core/src/alerts/plan.ts` (unit-tested in `web/tests/alerts.test.ts`): at most 60 notifications and 14 days ahead, under the iOS limit of 64.
  - It is rescheduled when the app opens, when the city or prayer settings change, and when the switches change; nothing is sent to a server (local notifications only, remote notifications disabled in the app config).
  - Permission is asked when the first switch is turned on; if it is refused, the screen says so and links to the phone settings.
  - The screen shows the date the schedule covers and says the phone's system can delay notifications.
  - Checked on the iPhone simulator in Arabic and English (screens only; the simulator cannot grant notification permission without a tap).
  - Adhan (10 December 2026): sound choices are adhan / notification sound / silent; three muezzins of the Haramain with a play button like the player's, credited on the sources screen. The notification plays the adhan's opening (29 s, `adhan_<id>.wav`, registered through the expo-notifications plugin; iOS refuses longer sounds) and a tap within 30 minutes opens the adhan screen with the full recording; Fajr uses a recording with the Fajr wording. A build without the sound files uses the phone's sound instead of logging an error per notification. Reminders before the prayer keep the normal sound. Android gets one channel per muezzin, since a channel's sound cannot change. The sound files need a native rebuild (`npx expo prebuild` and `npx expo run:ios`); the adhan screen and the preview work after a reload.
  - Full-screen adhan alarm (ADR 0021, Approved, 10 December 2026): on iOS 26+ the prayer time can ring as an AlarmKit alarm with the whole adhan (local module `mobile/modules/tazkeer-alarm`); Android full-screen is not built yet.
  - Left for the device tests: the Android exact-alarm permission and battery-saver guidance, delivery over several days, after a restart and after a time-zone change. Background refresh is not added yet: if the app is not opened for 14 days the notifications stop, and the screen shows the last covered date.

### M3 — Content on the phone (works with no connection)
- Content packs are built by the same export scripts as the website, each with a version and a sha256 checksum. They are verified before use and kept with the previous version for rollback (`docs/05_TECHNICAL_ARCHITECTURE.md` §8).
- Each pack is either inside the app or downloaded once, as its rights allow.
- Quran by surah and by page with the Amiri Quran font, text sizes, bookmarks and last place. The text is shown exactly as stored. Rendering is checked on real iPhone and Android screens.
- Tafsir and translation notes, adhkar with counter, tasbih, the Names of Allah, and hadith (downloadable pack).
- Search on the phone through a separate search index, never by changing the stored text.
- **Done when:** everything above works in airplane mode, and a damaged or partial pack is detected and replaced.
- **Progress (10 December 2026):**
  - `scripts/build_mobile_packs.mjs` (`pnpm --filter tazkeer-mobile packs`) copies the website export into `mobile/content/` (git-ignored). It checks every file's sha256 against its export manifest and stops on any mismatch, and writes `packs.json` with each pack's edition and checksum. Bundled: Quran, translation and tafsir, adhkar, Names of Allah, the search index and the two Amiri fonts (about 8 MB).
  - Shared with the website through `packages/core`: page grouping (`quran/pages.ts`), search folding (`search/fold.ts`) and line search (`search/lines.ts`).
  - Screens:
    - five tabs: prayer, Quran, adhkar, Qibla, and "More" (Hijri, Names of Allah, tasbih, notifications, settings, sources);
    - Quran by page, turning right-to-left like a printed Mushaf, with Amiri Quran, five text sizes, last place, bookmarks, tafsir and translation per ayah, and offline search;
    - adhkar with a counter per item (morning/evening and after-prayer counted separately, like the website), Names of Allah, and tasbih;
    - a sources screen with every source's credit, Tanzil's full notice, the software licences and the checksums of the packs in the build.
  - Counts, tasbih, bookmarks and last place use the website's local formats, so account sync (M4) can carry them.
  - Hadith download (2026-12-10):
    - the website serves the hadith export unchanged at `/api/packs/hadith/<file>`, only `manifest.json` and the files it lists (shared rules in `packages/core/src/hadith/pack.ts`);
    - the app bundles only the book and chapter index (44 KB); each book (5–12 MB, about 50 MB for all six) is downloaded when the user taps "Download";
    - every file is checked against its sha256 in the current manifest before it is stored (SQLite on the phone), and checked again each time it is opened; a damaged book shows an error and is never shown altered;
    - a book moves to a new version only when all its files are in, so the old version stays in use until then (rollback), and a stopped download resumes;
    - screens: books (download, stop, update check, remove), chapters with go to number, and reading 40 per page with the English translation (labelled), share, and the same source, numbering, grading and review notes as the website;
    - hadith search on the phone: each book's search files (about 35 MB for all six) download with it unless the user turns that off; they are checked by sha256 and stored as one row per hadith for matching only; results always show the checked original text.
  - Website parity check (2026-12-10), so the app has everything the website has for stages M1–M3:
    - Quran: surah view (Meccan/Medinan, ayah count, juz, text size, previous/next surah), the whole surah's tafsir and translation, go to page, "Juz n" labels in the text, and the Tanzil source note with its notice;
    - one search across Quran, hadith, adhkar and Names, like the website's, but on the phone with no connection (adhkar and Names matching moved to `packages/core/src/search/sections.ts`, used by both);
    - opening a search result goes to the exact ayah, hadith or dhikr;
    - phone-only additions: the screen stays on while reading Quran and hadith, sharing a hadith through the phone's share sheet, and everything works offline.
  - Later stages added, as on the website: listening (M5) and the "read" marks and tracker (M6).
  - Update (2026-12-10, owner request): hadith books can also be read online without downloading. Each file comes from the same pack, is checked against the manifest's sha256 before it is shown, and is kept in memory only. Search uses the phone for downloaded books with search files, and the website's search (`POST /api/hadith/search`, not kept) when a searched book is not downloaded; with no connection it falls back to downloaded books.
  - App layout (2026-12-10, owner review): Listening became a tab (prayer, Quran, listening, adhkar, more); Qibla moved to a screen reached from the prayer times and More (five tabs is the platform limit); a redesigned tab bar; More grouped into sections; a fixed top bar with a clear back button on every inner screen; empty circles for "I prayed" until marked; icons for after-prayer, waking and sleep adhkar; Arabic surah names in the Mushaf font, as on the website.
  - Quran reading by page only (2026-12-10, owner decision): the scrolling surah view was removed. Every way into a surah (the surah list, listening, tafsir) opens the page reader at the surah's first page. Each page has a Mushaf-style double frame with the page number at the bottom. The ayah number now sits on the same line as the end of its ayah, through a no-break space before the marker; the website got the same fix. Checked on the simulator, pages 1, 250 and 604: diacritics and pause marks show fully and nothing is cut off. The Amiri Quran font covers all 82 characters used in the text. Still to check on real screens. The website followed the same day: /quran/<surah> now moves permanently (308) to the page where the surah begins, so old links and search results still work; every surah link points at the Mushaf page; the reciter's surah page links to the text on the pages instead of showing it scrolling; the sitemap lists pages, not surahs; the same page frame and page number.
  - Mushaf page without scrolling (2026-12-10, owner request): each page takes the largest text size at which the whole page fits the screen inside its frame. The size is measured on the phone, once per page and screen size, so a different screen or a fold gets its own fit. The text-size buttons were removed from the page reader. Turning a page shows it folding over its spine edge (right-to-left, as in a printed Mushaf), following the finger. App only; the website keeps its page layout.
  - Book behaviour and the foldable iPhone (2026-12-10, owner request and decision): a page turns like a book page, lifting towards the reader, showing its back and landing on the other side, following the finger. The direction is the Mushaf's (owner's choice): the next page comes by lifting the left page onto the right one. On a wide screen (560 points and more: an open foldable, a tablet, a phone on its side) two pages are shown like an open Mushaf, the odd page on the right. The app keeps clear of side safe-area insets (the foldable reports its camera on the right side), so the back button is no longer under the camera. Checked on the iPhone Duo simulator (open, two pages) and the iPhone 18 Pro simulator (one page).
  - Website, same day (owner: everything the browser can do goes on the site too). The Mushaf page fits the window with no scrolling: each page takes the largest text size that fits, measured in the browser. The text-size buttons were removed from the page reader. Two facing pages show from 62rem wide on a screen that is not tall and narrow. A page turns like a book page, using View Transitions, with the arrows, the buttons or a swipe. Browsers without View Transitions, and people who ask for reduced motion, just change the page. Unlike the app, the turn does not follow the finger: it plays when the page changes. The old surah page reader already redirects to the pages.
  - Smoothness and spacing (2026-12-10, owner report): the page turn stuttered. In the app, the drag and the turn now run on the UI thread (Reanimated and Gesture Handler, already in the app), and the pages near the open one stay mounted, so nothing is rebuilt when a turn starts or ends. The Quran text is no longer justified, in the app or on the website: justifying stretched the spaces between words and between ayahs. Lines now keep natural spacing and end unevenly on the left. The stored text was checked and has no double or unusual spaces. The reader's back button returns to the Quran tab when the reader was opened from a link.
  - Centred lines (2026-12-10, owner choice): Quran lines are centred, in the app and on the website. (In the app, "right" inside a right-to-left page had come out on the left.) Two facing pages share the smaller of their two fitted text sizes, so an open spread looks even.
  - Side camera, corrected (2026-12-10, owner review): the whole app no longer keeps clear of the side insets, which left an empty strip and moved the spread's spine off the fold. Only the top bars and page titles keep clear of the camera, and titles leave room below for the status bar beside them. Pages, backgrounds, the tab bar and the open Mushaf use the whole width, so the spine sits on the fold.
  - Website fix (2026-12-10, owner report from a phone browser): on a first visit the page's text was cut off at the top. The text size was found before the Quran font had loaded, and the font then made the text taller. The page now fits again when fonts load and whenever a text block changes height, and any overflow can only fall at the bottom. Checked before deploying in Safari on the iPhone simulator against the local site, on a fresh load (pages 3 and 8), and on desktop (spread 7–8). For that check, the development server no longer sends the https upgrade, which Safari also applied to http://localhost; production is unchanged. It also allows 127.0.0.1 as a dev origin.
  - Left: checking everything on real iPhone and Android phones (planned at the end).

### M4 — Account and sync
- Same accounts as the website. The API gets token sessions for the app, kept in the phone's secure storage; browser cookies are unchanged.
- The same documents and rules as ADR 0008, 0010 and 0015: tracker, counts, tasbih, fasting, prayer choices (location rounded to about 1 km), settings, listening time and bookmarks.
- Changes made with no connection are queued and sent later.
- Sign-out clears the private data on the phone, as on the web.
- **Done when:** a change on the phone appears on the website and the other way round, including after time offline.
- Progress (2026-12-10):
  - server: app sessions with bearer tokens (ADR 0020, approved 10 December 2026); tested against a local copy of the website (sign-up, sign-in, documents, bookmarks, a request with an Origin being refused, sign-out of one session, account deletion);
  - app: log in, create an account, password-reset link, name, password, reminder emails, sign-out and account deletion in the app; messages open on the website;
  - sync: today's counts, tasbih, prayer choices (coordinates rounded to about 1 km), settings (theme, text size, notes shown, Hijri adjustment), bookmarks and the last reading place, with the website's rules; changes made offline are kept and sent later (after a change, when the app returns, and every minute while something waits);
  - tracker and fasting (M6) and listening time (M5) sync since those stages;
  - checked on the iOS simulator against a local copy of the website: first sign-in merges the phone and the account both ways (bookmarks, reading place, tasbih lists, theme and text size; rounded location sent up); a bookmark added with the server down stayed queued, was sent once the server was back, and the queue emptied;
  - left: checks on real iOS and Android phones, and the same round against the live website.

### M5 — Recitation audio
- Streaming from the project server, plus per-surah downloads for offline listening, where the terms allow it (ADR 0012).
- Plays in the background, with lock-screen controls. On Android, without lock-screen controls, playback stops after a few minutes.
- Ayah highlighting and page turning in the Mushaf; repeat and speed.
- Library choice (expo-audio or react-native-track-player) is made at the start of this stage, after checking both against these needs.
- **Done when:** a whole surah plays with the screen locked on both platforms, and downloaded surahs play offline.
- Progress (2026-12-10):
  - library: expo-audio (its playlist uses AVQueuePlayer / ExoPlayer, which join ayahs without a break, play in the background and drive the lock screen); react-native-track-player was set aside (last release 2024, new-architecture support unclear on RN 0.88);
  - player: one player for the whole app, with the website's order of play from `packages/core` (basmala, repeat each ayah, repeat a passage to memorise, go on to the next surah, missing files skipped and counted); a player bar above the tab bar and at the bottom of other screens, with a settings sheet (reciter, repeat, passage, next surah, follow the page, speed);
  - Quran: "Listen to the surah" on the surah screen, "Listen to the page" in the page reader, "Listen from this ayah" in the ayah panel; the ayah being recited is tinted, the page turns with it, and the surah screen follows into the next surah;
  - listening screens like the website's: carry on from the last ayah heard, reciters with lengths, surahs, a reciter's surahs, a surah's reciters, and the source notice; the recitations are credited on the sources screen;
  - phone-only: download single surahs or a whole Quran per reciter for offline listening (each file checked by sha256; stops resume), playback speed, playback with the screen locked and lock-screen controls;
  - sync: reciter, next-surah and follow choices, the last place heard and listening time follow the account (time is added up, never overwritten);
  - server: `/api/audio/reciters/<id>/surah/<n>` (files, sizes and sha256 for one surah) and lengths, sizes and source in `/api/audio/reciters`;
  - fixed 10 December 2026: nothing played (on the simulator, streamed or downloaded) because expo-audio 58.0.12's playlist `add()` passes a plain URL string to native code, which only takes `{ uri }`; the error was swallowed and after 15 seconds the screen said the connection was slow. Sources are now passed as `{ uri }`;
  - left: listening on the simulator end to end, then on real phones with the screen locked (iOS and Android).

### M6 — Tracker and plans
- Tracker screens, khatma plans with today's portion, fasting and qada, and listening statistics.
- Optional local reminder for the day's khatma portion, with the same gentle rules as the reminder emails (ADR 0017), on the phone instead of by email.
- **Done when:** the same record shows the same numbers on the phone and on the website.
- Progress (2026-12-10):
  - tracker screen like the website's: the day (prayers, daily and after-prayer adhkar, fasts, pages, hadith and tasbih counts), Quran progress with the khatma and its plan, hadith books read, Ramadan and qada fasts, listening time by reciter and by surah, and totals over the week, month and a prayer calendar; all from `packages/core` (the listening summary moved there from the website so both use the same code);
  - marks where the user reads, as on the website: "I prayed" on the prayer times (only once the time has begun), the adhkar session (recorded by itself when every dhikr is done), "I read this page" under each Mushaf page, and "Read" on each hadith;
  - sync: the tracker and fasting documents follow the account with the website's rules (marks queued offline and sent in batches; the newer fasting record wins); signing out removes them from the phone;
  - phone-only: an optional daily reminder for the khatma plan at a chosen time, scheduled on the phone, saying what is left of today's portion and skipped once it is read; permission is asked when it is turned on; it never claims delivery is guaranteed. Prayer notifications no longer cancel it (they keep up to 60 of iOS's 64 slots, so the reminder covers the next three days and is redone when the app opens and when a page is marked);
  - wording that said "this browser" says "this phone" in the app;
  - checked: typecheck, and every changed screen builds in Metro; left: the screens on the simulator and real phones, and the same record on the phone and the website side by side.

### M7 — Phone-only extras
- Home-screen widgets: next prayer with countdown, and today's khatma portion.
  - iOS: `expo-widgets` if it is stable by then, otherwise a small Swift extension.
  - Android: a Kotlin widget or a maintained library.
- Small conveniences: haptic feedback on the tasbih and counter, and app shortcuts (prayer times, Qibla, continue reading).
- Wearables and car integration stay for later (P2).
- **10 December 2026 — written (ADR 0022, approved by the owner on 10 December 2026):** both widgets (`mobile/src/features/widgets/`, iOS and Android layouts), haptics on the tasbih and adhkar counters, and the icon shortcuts. The shared `upcomingPrayers` is in `packages/core/src/prayer/upcoming.ts` with a test. Built and run on the iOS simulator; the app writes both widget timelines to the app group. Still to see by hand: the widgets on the home screen, haptics and shortcuts (real iPhone); Android not built (no SDK). Simulator builds need a local signature (`CODE_SIGN_IDENTITY="-"`), or the app group and keychain are missing.

### M8 — Release
- Accessibility with VoiceOver and TalkBack.
- Privacy labels for the App Store and the Play Store, matching what the app really does.
- Store listings in Arabic and English, and screenshots.
- TestFlight and Play internal testing.
- Crash reports come only from the stores' own tools: no analytics or tracking libraries.
- Store descriptions must claim only what works.
- **Done when:** the owner approves the store builds.
- **13 December 2026 — owner decisions (ADR 0023):** accounts in the owner's name; all current content ships at the owner's responsibility; no scholarly review before release; iPad supported; local builds; the tracker declared as sensitive data. Requirements and remaining steps: `docs/18_STORE_RELEASE_STUDY.md`.

## Gates (need people, not code)

| Gate | Who | Blocks |
|---|---|---|
| Rights for storing each text in the app and for offline download | Owner decided on 10 December 2026: the same content as the website, with the same credits (ADR 0019). Each source's terms are still checked for in-app and offline use; anything they forbid is left out and reported | M3 (not blocked) |
| Offline download of recitations | Covered by ADR 0019, subject to the ADR 0012 terms check | M5 |
| A full adhan recording for notifications | Owner wants a full adhan; a source is to be found and recorded like the others (ADR 0019) | Adhan sound in M2 (system sound until then) |
| Scholarly review of all religious content | Scholarly reviewer (owner is arranging) | No longer a condition for the first store release (owner, 13 December 2026, ADR 0023); listings must not claim review |
| Using Expo's hosted build and update services, if ever wanted | Owner | Nothing: local builds are the default |
| Store accounts and test devices | Owner | M2 (iPhone), M8 (stores) |

## Known risks

- **Changing app language:** solved in M0 by setting the direction on the root view, so no reload is needed. If a native component ignores it later, the fallback is a clean reload after the person confirms.
- **Widgets:** these need native code on both platforms. `expo-widgets` was iOS-only and in alpha as of SDK 55 (February 2026).
- **Notification limits:** iOS allows 64 waiting notifications, and Android battery savers can delay alarms. We will not promise a notification arrives on time.
- **Disk space:** the Android SDK and emulator need space this Mac does not comfortably have. A real Android phone is the lighter option.
- **Shared code move (M0):** moving web code into `packages/core` touches the live site. It is done in one step, with the full web test suite and a deploy check.

## Sources for the framework comparison (checked 9 December 2026)

- https://www.groovyweb.co/blog/react-native-vs-flutter-vs-expo-vs-lynx-2026
- https://www.shipnative.dev/blog/expo-vs-flutter-2026
- https://www.pkgpulse.com/guides/react-native-vs-flutter-vs-expo-2026
- https://arxiv.org/html/2603.24946v1 (MobileDev-Bench)
- https://expo.dev/changelog/sdk-55
- https://docs.expo.dev/versions/latest/sdk/audio/
- https://pub.dev/packages/adhan_dart

**10 December 2026 — sky behind the countdown, light by default, new photos.**
- A faint sky behind the next-prayer countdown follows the place's own day from today's times (`packages/core/src/prayer/sky.ts`, shared by the app and the site): dawn, sunrise, the sun on its arc, golden afternoon, sunset, dusk, and a crescent with stars at night. Decorative and hidden from screen readers; still when less motion is asked for.
- The theme is light until the user picks dark (app and site); a saved choice is kept.
- Site photos: the hero is now the Kaaba (Richard Mortel, CC BY 2.0) under a cream veil in the light theme; the adhkar card is an Ottoman carnelian tasbih (Vyacheslav Kirillin, CC BY-SA 4.0). Both are recorded in `web/src/assets/images/credits.json`.
