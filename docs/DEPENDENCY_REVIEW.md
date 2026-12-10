# Dependency review

Direct dependencies of the website (`web/`), shared core (`packages/core/`) and mobile app (`mobile/`), with licence and review date. Versions are pinned exactly in each `package.json`; the root `pnpm-lock.yaml` fixes everything below them.

Each entry needs: licence (from the package metadata and its LICENSE file), maintenance state, and why it is needed. Add a row before adding a library. A code licence covers the code only, never religious content, fonts or audio (AGENTS.md section 3).

## Shared core (`packages/core`)

| Package | Version | Licence | Why | Reviewed |
|---|---|---|---|---|
| adhan | 4.4.6 | MIT | Prayer-time and Qibla calculation (ADR 0003) | 2026-12-10 |
| typescript (dev) | 6.0.3 | Apache-2.0 | Type checking | 2026-12-10 |

## Website (`web/`)

| Package | Version | Licence | Why | Reviewed |
|---|---|---|---|---|
| next, eslint-config-next | 16.5.1 | MIT | Web framework (ADR 0004) | 2026-12-10 |
| react, react-dom | 19.3.1 | MIT | UI | 2026-12-10 |
| pg | 8.23.1 | MIT | PostgreSQL client for accounts (ADR 0007) | 2026-12-10 |
| server-only | 0.0.1 | MIT | Stops server code reaching the browser | 2026-12-10 |
| vitest, eslint, typescript, @types/* (dev) | see package.json | MIT / Apache-2.0 | Tests, lint, types | 2026-12-10 |

## Mobile app (`mobile/`, ADR 0018)

All are the versions Expo SDK 58 lists in its `bundledNativeModules.json`, so they are tested together. Expo and React Native are actively maintained by Expo and Meta.

| Package | Version | Licence | Why | Reviewed |
|---|---|---|---|---|
| expo | 58.1.2 | MIT | App runtime and native build tooling | 2026-12-10 |
| react, react-dom | 19.3.0 | MIT | UI (react-dom is a peer of Expo Router) | 2026-12-10 |
| react-native | 0.88.2 | MIT | Native UI | 2026-12-10 |
| expo-router | 58.0.35 | MIT | Screens and navigation | 2026-12-10 |
| expo-linking, expo-constants | 58.0.17, 58.0.16 | MIT | Required by Expo Router | 2026-12-10 |
| react-native-screens, react-native-safe-area-context | 4.31.0, 5.11.1 | MIT | Native screens, notch and home-bar spacing | 2026-12-10 |
| react-native-reanimated, react-native-worklets, react-native-gesture-handler | 4.7.1, 0.13.0, 3.3.0 | MIT | Peers of Expo Router; pinned to the SDK's tested versions | 2026-12-10 |
| expo-sqlite | 58.0.18 | MIT | On-device database and settings store | 2026-12-10 |
| expo-localization | 58.0.5 | MIT | Device language for the first launch only | 2026-12-10 |
| expo-splash-screen, expo-status-bar, expo-system-ui | 58.0.15, 58.0.6, 58.0.7 | MIT | Launch screen and system colours in light and dark | 2026-12-10 |
| expo-location | 58.0.24 | MIT | Location for prayer times and Qibla (asked only when the person taps "use my location" or turns on the compass) and the compass heading. Foreground only; background location is blocked in the app config | 2026-12-10 |
| react-native-svg | 15.16.0 | MIT | Qibla dial and line icons | 2026-12-10 |
| expo-notifications | 58.1.11 | MIT | Prayer notifications scheduled on the phone. Local only: remote (push) notifications are disabled in the app config, so no push service or token is used | 2026-12-10 |
| expo-font | 58.0.12 | MIT | Loads the Amiri Quran and Amiri fonts (SIL OFL 1.1, the website's files, checked by sha256 in `scripts/build_mobile_packs.mjs`) | 2026-12-10 |
| expo-crypto | 58.0.9 | MIT | sha256 of downloaded hadith files, checked against the pack manifest before storing and when opening (native, no network use) | 2026-12-10 |
| expo-keep-awake | 58.0.4 | MIT | Keeps the screen on while a Quran or hadith reading screen is open; already part of the Expo SDK (a dependency of `expo`), now listed directly | 2026-12-10 |
| expo-secure-store | 58.0.4 | MIT | Keeps the account session token in the Keychain / Keystore (ADR 0020); nothing else is stored there | 2026-12-10 |
| expo-audio | 58.0.12 | MIT | Recitation playback in the app (M5): the system playlist (AVQueuePlayer / ExoPlayer) joins ayahs, background audio and lock-screen controls. Chosen over react-native-track-player 4.1.2 (last release 2024, new-architecture support unclear on RN 0.88). Playback only: no microphone permission | 2026-12-10 |
| expo-file-system | 58.0.17 | MIT | Stores recitations downloaded for offline listening and checks each file's sha256 natively | 2026-12-10 |
| @react-native/metro-config (dev) | 0.88.2 | MIT | Matches React Native 0.88 (avoids a newer auto-installed peer) | 2026-12-10 |

No analytics, crash reporting, push service, ads or remote config SDKs are included (AGENTS.md section 5).

## Build-time tools not in the repository

| Tool | Version | Licence | Use | Reviewed |
|---|---|---|---|---|
| @resvg/resvg-js | 2.6.2 | MPL-2.0 | One-off render of the v2 logo SVGs into the app icon and splash PNGs in `mobile/assets` | 2026-12-10 |
