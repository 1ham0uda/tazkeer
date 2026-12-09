# Mobile app plan (Expo / React Native)

**Status:** Proposed, 10 December 2026. Framework approved in ADR 0018; this plan needs owner approval before the scaffold is created.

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
| Apple Developer Program account (paid yearly) | Testing on a real iPhone beyond 7 days, TestFlight, App Store | Before stage M2 (notifications need a real device) |
| Google Play Console account (one-time fee) | Internal testing and Play Store | Before stage M8 |
| An Android phone for testing, or space for the Android emulator | This Mac has Xcode and the iPhone simulator, but no Android SDK; about 21 GB of disk is free, and the SDK plus an emulator need about 10–15 GB | Stage M0 |
| A real iPhone for testing | Compass, notifications and background audio cannot be tested properly in a simulator | Stage M1 |
| Rights decisions for offline use (see "Gates") | The website decisions cover display on the web; storing content in the app and downloading it for offline use are separate uses | Before stage M3 |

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

### M1 — Prayer times, Qibla, Hijri (offline, no account)
- Location is asked for only when needed, with an explanation. Manual city search is the alternative.
- Prayer times, countdown and settings (method, madhab, high latitude) come from `packages/core`. The same test cases as the web prove identical times.
- Qibla: compass from the phone's heading sensor, calibration guidance, accuracy note, and the bearing as a number when there is no sensor.
- Hijri date with the ±2 day adjustment and upcoming seasons.
- **Done when:** times match the web for the test cities, and the compass has been tested on a real phone.

### M2 — Adhan notifications (phone only)
- A switch for each prayer, an optional reminder before the prayer, silent or sound.
- Scheduled on the phone for the coming days. iOS keeps at most 64 waiting notifications, so the schedule is a rolling window, refreshed when the app opens or runs in the background, and recalculated when the city or settings change.
- Android: exact-alarm permission and battery-saver guidance, explained at the point of need.
- Sound: the system sound by default. A full adhan recording needs a cleared source first (see Gates).
- Clear wording that the phone's system can delay notifications.
- **Done when:** tested over several days on a real iPhone and Android phone, including after a restart and a time-zone change.

### M3 — Content on the phone (works with no connection)
- Content packs are built by the same export scripts as the website, each with a version and a sha256 checksum. They are verified before use and kept with the previous version for rollback (`docs/05_TECHNICAL_ARCHITECTURE.md` §8).
- Each pack is either inside the app or downloaded once, as its rights allow.
- Quran by surah and by page with the Amiri Quran font, text sizes, bookmarks and last place. The text is shown exactly as stored. Rendering is checked on real iPhone and Android screens.
- Tafsir and translation notes, adhkar with counter, tasbih, the Names of Allah, and hadith (downloadable pack).
- Search on the phone through a separate search index, never by changing the stored text.
- **Done when:** everything above works in airplane mode, and a damaged or partial pack is detected and replaced.

### M4 — Account and sync
- Same accounts as the website. The API gets token sessions for the app, kept in the phone's secure storage; browser cookies are unchanged.
- The same documents and rules as ADR 0008, 0010 and 0015: tracker, counts, tasbih, fasting, prayer choices (location rounded to about 1 km), settings, listening time and bookmarks.
- Changes made with no connection are queued and sent later.
- Sign-out clears the private data on the phone, as on the web.
- **Done when:** a change on the phone appears on the website and the other way round, including after time offline.

### M5 — Recitation audio
- Streaming from the project server, plus per-surah downloads for offline listening, where the terms allow it (ADR 0012).
- Plays in the background, with lock-screen controls. On Android, without lock-screen controls, playback stops after a few minutes.
- Ayah highlighting and page turning in the Mushaf; repeat and speed.
- Library choice (expo-audio or react-native-track-player) is made at the start of this stage, after checking both against these needs.
- **Done when:** a whole surah plays with the screen locked on both platforms, and downloaded surahs play offline.

### M6 — Tracker and plans
- Tracker screens, khatma plans with today's portion, fasting and qada, and listening statistics.
- Optional local reminder for the day's khatma portion, with the same gentle rules as the reminder emails (ADR 0017), on the phone instead of by email.
- **Done when:** the same record shows the same numbers on the phone and on the website.

### M7 — Phone-only extras
- Home-screen widgets: next prayer with countdown, and today's khatma portion.
  - iOS: `expo-widgets` if it is stable by then, otherwise a small Swift extension.
  - Android: a Kotlin widget or a maintained library.
- Small conveniences: haptic feedback on the tasbih and counter, and app shortcuts (prayer times, Qibla, continue reading).
- Wearables and car integration stay for later (P2).

### M8 — Release
- Accessibility with VoiceOver and TalkBack.
- Privacy labels for the App Store and the Play Store, matching what the app really does.
- Store listings in Arabic and English, and screenshots.
- TestFlight and Play internal testing.
- Crash reports come only from the stores' own tools: no analytics or tracking libraries.
- Store descriptions must claim only what works.
- **Done when:** the owner approves the store builds.

## Gates (need people, not code)

| Gate | Who | Blocks |
|---|---|---|
| Rights for storing each text in the app and for offline download: Quran text, Amiri Quran font, QuranEnc tafsir and translation, adhkar, hadith collections, Names of Allah | Owner decision now; rights reviewer later | M3 |
| Offline download of recitations (ADR 0012: "a separate check against the same terms") | Owner / rights reviewer | M5 downloads (streaming is not blocked) |
| An adhan recording for notifications | Owner: choose a source with clear rights | Adhan sound in M2 (system sound is not blocked) |
| Scholarly review of all religious content | Scholarly reviewer (owner is arranging) | Public store release (M8) |
| Using Expo's hosted build and update services, if ever wanted | Owner | Nothing: local builds are the default |
| Store accounts and test devices | Owner | M2 (iPhone), M8 (stores) |

## Known risks

- **Changing app language:** switching between RTL and LTR inside the app needs a reload in React Native. The plan is a clean reload after the person confirms the change.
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
