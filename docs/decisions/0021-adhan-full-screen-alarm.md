# 0021 — Adhan as a full-screen alarm (iOS AlarmKit)

- Status: Approved by the project owner (10 December 2026: "موافق"). Device tests are still to come (see "Not done yet").
- Date: 2026-12-10

## Context

The owner asked for the adhan to appear "like a phone call" at the prayer time. A notification banner can only play a sound of 30 seconds or less (iOS), so the whole adhan is never heard unless the person opens the app.

- iOS has no call-style screen for apps other than calling apps: CallKit is for real calls, and App Review rejects it for other uses.
- iOS 26 added AlarmKit. It lets an app schedule alarms that the system shows like the Clock app's alarms: full screen, sounding through silent mode and Focus, until the person stops them. They are scheduled on the phone, need no server, and work when the app is closed. The person allows them once, in a system prompt.
- Android has full-screen notifications (a full-screen intent). Since Android 14 that permission is meant for calling and alarm apps, and Google Play reviews it.

## Decision

- iOS 26 and later: a new choice in the prayer notifications, "At the prayer time: notification / full-screen alarm". The alarm plays the whole adhan of the chosen muezzin. Fajr uses its Fajr recording, so its wording is correct. The alarm stops when the person presses Stop. Reminders before the prayer stay notifications.
- Permission is asked when the alarm is picked (point of need). If it is refused, the screen says so and links to Settings.
- Alarms for about four days are kept waiting (at most 20) and renewed whenever the app opens, like the notifications.
- Code: our own small local Expo module, `mobile/modules/tazkeer-alarm`. It is Swift with the AlarmKit framework weak-linked, so the app still runs on iOS 16.4 and later, where the choice is not shown.
  - Several AlarmKit packages exist on npm. All are new, personally maintained, and wider than this need. The AlarmKit calls used here are few: authorisation, schedule, cancel and list.
- The alarm sounds are the whole adhan as CAF (IMA4) files, copied into the app bundle by the module's config plugin. Their sources and licences are in docs/03 §4.7.
- No extra buttons yet (no "open the app" action). Custom buttons need App Intents compiled into the app target, which comes later if wanted.

## Android (added 10 December 2026, owner asked to start it) — Approved by the project owner (10 December 2026); not built or run yet

- Same choice and same JavaScript API, in the same local module (`mobile/modules/tazkeer-alarm/android`, Kotlin, no new dependency).
- At the prayer time an exact alarm (`AlarmManager.setAlarmClock`) posts an alarm notification. Its channel plays the whole adhan through the alarm stream, so it is heard on silent. It opens a full-screen page over the lock screen with the prayer name and a Stop button. There is one channel per recording, because a channel's sound is fixed. The adhan plays once, without looping.
- Permissions, all asked for when the alarm is picked:
  - notifications;
  - "Alarms & reminders" (`SCHEDULE_EXACT_ALARM`). Android has no prompt for it, so the app opens the system page and checks again on return. `USE_EXACT_ALARM` is not used, because Google Play keeps it for alarm-clock and calendar apps.
  - Full screen (`USE_FULL_SCREEN_INTENT`): since Android 14, Play grants it by default only to calling and alarm apps. If it is off, the adhan still rings in full as a notification, and the screen offers a link to allow full screen. The Play Console declaration for this permission must be filled in before release.
- The waiting alarms are kept on the phone and set again after a restart, an app update, or when the exact-alarm permission is given back.
- The full adhan files are copied into `res/raw` by the module's config plugin (`androidSounds` in app.json).
- **Not built or run yet.** There is no Android SDK on the development Mac (Android testing deferred, see docs/16). Needs: a first build, then a test on an Android 14+ phone (locked and unlocked, silent mode, Do Not Disturb, after a restart).

## Checked

- 10 December 2026, iPhone simulator (iOS 27.2): a test alarm (`tazkeer://dev-alarm`, development builds only) fired at its time with the lock screen on. The owner heard the whole adhan and confirmed it works.

## Not done yet

- Android: written, not yet built or tested (see the Android section).
- Tests on real iPhones: alarms when the app has been closed for days, after a restart, and after a time-zone change. Also: how AlarmKit treats a sound longer than the alert, whether it repeats or stops when the file ends.

## Consequences

- Each recording adds about 2–3 MB (about 13 MB for the five alarm sounds).
- A native rebuild is needed for the module and sounds. Builds without them keep using notifications, because the module is optional at runtime.
