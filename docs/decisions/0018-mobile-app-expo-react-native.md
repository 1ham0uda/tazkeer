# 0018 — Mobile app: Expo (React Native) with TypeScript

- Status: Approved by the project owner (9 December 2026: after the comparison, "ماشي حط خطه للتنفيذ").
- Date: 2026-12-09
- Replaces: the proposed Flutter + Drift mobile stack in `docs/05_TECHNICAL_ARCHITECTURE.md` §2 and `docs/07_IMPLEMENTATION_PLAN.md` Phase 4, and the proposed NestJS backend.

## Context

The owner decided that the mobile app offers everything the website has, plus what only a phone can do (adhan notifications, compass, offline content, widgets, background audio). The website is Next.js and TypeScript, and about 30 of its modules are plain logic with no UI: prayer calculation (`adhan` 4.4.6), country defaults, Qibla, Hijri (Umm al-Qura table), the tracker contract and statistics, khatma plans, settings merge, state parsing, listening data and reminder rules. AGENTS.md §2 asks web and mobile to share feature definitions so they cannot drift apart.

Options compared on 9 December 2026: Flutter (Dart), Expo / React Native (TypeScript), fully native (Swift + Kotlin). Sources are listed in the conversation record and in `docs/16_MOBILE_APP_PLAN.md`.

## Decision

- **Framework:** Expo (React Native) with TypeScript, pinned to the stable SDK current when the scaffold is made.
- **Shared code:** a `packages/core` workspace package holds the logic used by both clients. The web app imports it instead of its own copies. Prayer times, Hijri dates, Qibla, tracker rules and settings merging therefore give the same results on web and mobile, checked by one shared test suite.
- **Backend:** the existing Next.js API on the VPS (ADR 0004, 0007) serves the app too. NestJS is not used. The API gains token sessions for the app; cookie sessions stay for the browser.
- **On-device data:** SQLite through `expo-sqlite`, not Drift.
- **Builds:** local builds with Xcode and Android Studio by default. Expo's hosted services (EAS Build, EAS Update over-the-air updates) are third-party SaaS and are not used unless the owner approves them later (AGENTS.md §5).
- **Notifications:** local notifications only, scheduled on the device. No remote push service.

## Consequences

- The web build must include `packages/core`; the Docker build context changes from `web/` to the repository root.
- Some features still need native code in any framework: home-screen widgets (Swift/Kotlin extensions or a library), exact alarms on Android, and lock-screen media controls.
- Switching the app between Arabic (RTL) and English (LTR) independently of the phone's language needs an app reload in React Native. This is a known limitation to design around, not a blocker.
- Each library is checked for licence, maintenance and fit before it is added, and recorded in the plan.
