# 0022 — Home-screen widgets, haptics and app shortcuts (stage M7)

- **Status:** Proposed (owner asked for the M7 items on 10 December 2026; the library choice below needs owner approval)
- **Date:** 10 December 2026

## Decision

Use three libraries, all MIT licensed and checked on npm on 10 December 2026:

| Library | Version (pinned) | Maintainer | Use |
|---|---|---|---|
| `expo-widgets` (+ `@expo/ui`) | 58.0.32 (+ 58.1.1) | Expo | Home-screen and Lock Screen widgets on iOS, home-screen widgets on Android |
| `expo-haptics` | 58.0.8 | Expo | A light tap on each tasbih and adhkar count; a stronger one when a round or a dhikr is done |
| `expo-quick-actions` | 6.0.2 | Evan Bacon (Expo team), updated May 2026 | The app icon's long-press menu: prayer times, Qibla, continue reading |

## Widgets

- **Next prayer:** its name, a live countdown and its time (iOS: small, medium, Lock Screen rectangular and inline). The app writes a timeline for the next three days, so the widget moves on to the next prayer by itself; opening the app renews it.
- **Khatma portion:** today's portion from the khatma plan with a progress bar, or the next page and the percentage when there is no plan. A tap opens the reader at that page. A second timeline entry at midnight starts the new day's portion.
- Android has no timeline in `expo-widgets`: the app refreshes a snapshot each time it runs, and the prayer widget shows the time instead of a live countdown.
- Everything is computed on the phone from the saved place and the tracker; nothing is sent to the server. The data passes to the widget through the app group `group.app.tazkeer` (iOS).

## Status of testing

- Typecheck and Metro bundles for iOS and Android pass, and the widget layouts are converted for each platform.
- **iOS simulator build (10 December 2026):** builds and runs with the widget extension inside. Built with a local simulator signature (`CODE_SIGN_IDENTITY="-"`), so the app group works; the app wrote both widget timelines into `group.app.tazkeer` (next prayers with their times, today's khatma portion). Not yet seen: the widgets on the home screen (adding them needs a hand on the simulator), the haptics (the simulator has none) and the icon shortcuts.
- Android: not built (no Android SDK on this Mac).
- Haptics and shortcuts have no effect without a rebuilt app (the libraries do nothing when their native part is missing); the widget code loads only when the widget module is present, so older builds keep working.
- A real iPhone needs the app group registered with the Apple developer account (owner).
