# Store form answers — App Store Connect and Play Console

Draft, 13 December 2026. These answers follow the owner's decisions in ADR 0023 and what the app does today (`docs/18_STORE_RELEASE_STUDY.md` §4 and §6). Check each against the form on the day: the stores reword their questions.

## Common

| Field | Value |
|---|---|
| Bundle ID / package | `app.tazkeer` (both stores) |
| Version | 1.0.0 (iOS build 1, Android versionCode 1) |
| Price | Free, no in-app purchases |
| Category | App Store: Lifestyle (primary), Reference (secondary). Google Play: Lifestyle |
| Website | https://tazkeer.app |
| Support URL | https://tazkeer.app/ar/contact (English listing: https://tazkeer.app/en/contact) |
| Privacy policy | https://tazkeer.app/ar/privacy (English: https://tazkeer.app/en/privacy) |
| Account deletion | https://tazkeer.app/ar/account/delete (English: https://tazkeer.app/en/account/delete) |
| Copyright (Apple) | `2026 <your name as on the developer account>` |
| Languages | Arabic (primary) and English |
| Countries | All (owner may narrow) |
| Contact email | An address the owner reads; it is shown on Google Play |

## App Store Connect

**Encryption:** answered in the build (`ITSAppUsesNonExemptEncryption = false`): HTTPS only.

**EU Digital Services Act:** not a trader (ADR 0023).

**Age rating questionnaire:**
- Answer "None" or "No" to every content question: violence, sexual content, profanity, horror, drugs, gambling, contests, medical advice.
- Unrestricted web access: **No** (links open in Safari, not in an in-app browser).
- User-generated content shown to others: **No** (contact messages are private).
- Messaging or chat: **No**.
- Expected result: **4+**.

**App Privacy** ("Data used to track you": none; "Tracking": No):

| Data type | Collected | Linked to the user | Used for |
|---|---|---|---|
| Contact info: email address | Yes (only with an account) | Yes | App functionality |
| Contact info: name | Yes (only with an account) | Yes | App functionality |
| Location: coarse location | Yes (the chosen city, rounded to about 1 km, only with an account) | Yes | App functionality |
| Sensitive info (the worship tracker) | Yes (only with an account) | Yes | App functionality |
| User content: other user content (bookmarks, reading place, counters, listening time) | Yes (only with an account) | Yes | App functionality |
| Identifiers: user ID | Yes (the account ID) | Yes | App functionality |
| Usage data: product interaction (the name of the section opened, ADR 0026) | Yes (unless turned off in the app's settings) | **No** | Analytics |
| Diagnostics | No (no crash or analytics library; Apple's own reports are not "collected" by the app) | — | — |

**Sign in with Apple:** not required. The app has only its own email accounts, no third-party sign-in.

**Notes for App Review** (English; fill in the demo account when it is created on the server, and delete it after review):

> Tazkeer is a free, non-profit Islamic companion with no ads, no third-party analytics and no tracking (it counts anonymously which section is opened, and Settings can turn that off). It works without an account.
>
> Location: used only while the app is open, on the device, to calculate prayer times and the Qibla direction. A city can be chosen by hand instead (Prayer tab → choose a city).
>
> Adhan alarm: on iOS 26 and later, the person can choose to have the adhan ring as a full-screen alarm at each prayer time (AlarmKit). More → Settings → Prayer notifications → "Full-screen alarm". On earlier iOS versions the adhan is a local notification. No remote push is used.
>
> Background audio: used for Quran recitation playback (Listen tab), with Lock Screen controls.
>
> Content: Quran text, tafsir, translation, hadith, adhkar and recitations are downloaded from our own server (tazkeer.app) on first use, then work offline. The source of each text is named on the Sources screen (More → Sources).
>
> Account (optional, for syncing with tazkeer.app): demo account — email: `<demo email>`, password: `<demo password>`. Account deletion: More → My account → Delete account.

## Play Console

**App access:** "All or some functionality is restricted" → the account features, with the same demo account as above.

**Ads:** No ads.

**Content rating (IARC):**
- Category: reference, news or educational. Answer No to violence, sexual content, language, controlled substances and gambling.
- "Users can interact or exchange content": **No**.
- "Shares the user's current physical location with other users": **No**.
- "Allows users to purchase digital goods": **No**.
- Expected result: **Everyone / PEGI 3**.

**Target audience and content:** ages **13 and over** (13–15, 16–17, 18+). Choosing under 13 brings in the Families policy and parental consent for accounts. The app is not designed for children, and the store listing does not target them.

**News app:** No. **Government app:** No. **Health app:** No. **Financial features:** None.

**Data safety:**
- Is data encrypted in transit? **Yes** (HTTPS).
- Can users request deletion? **Yes** — in the app and at https://tazkeer.app/en/account/delete.
- Is data shared with third parties? **No.** Account emails go through Brevo as a service provider; Google does not count a service provider as "sharing".
- Data collected (all **optional**, only when the person creates an account; processed for **App functionality** and **Account management**; not ephemeral):

| Category → type | Collected |
|---|---|
| Personal info → Name, Email address, User IDs | Yes |
| Personal info → **Religious or political beliefs** (the worship tracker) | Yes |
| Location → Approximate location (chosen city, rounded) | Yes |
| App activity → Other user-generated content (bookmarks, reading place, counters, listening time) | Yes |
| App activity → App interactions (name of the section opened, no identifier; **Analytics**; the person can turn it off) | Yes |
| Location → Precise location | **No.** Precise location is used on the phone only and never sent |
| App info and performance (crash logs, diagnostics) | No |

**Sensitive permissions and declarations:**
- **Full-screen intent** (`USE_FULL_SCREEN_INTENT`): "alarm" functionality, meaning the adhan alarm the person sets for each prayer. Attach a short recording: More → Settings → Prayer notifications → "Full-screen alarm" → the full-screen adhan rings at the time with a Stop button. If Google refuses, the app asks for the permission in the system settings.
- **Foreground service** (`FOREGROUND_SERVICE_MEDIA_PLAYBACK`): type **Media playback**. Use: Quran recitation keeps playing when the app is in the background or the screen is off, with media controls. Attach a short recording of playback continuing from the notification controls.
- **Exact alarms** (`SCHEDULE_EXACT_ALARM`): no declaration. The person allows it in "Alarms & reminders"; without it the app uses ordinary notifications.
- **Location:** foreground only; no background location (blocked in the manifest).

**Closed test (personal account):** at least 12 testers opted in for 14 days in a row before applying for production access. Create the closed test track as soon as the first signed `.aab` exists.

## Screenshots

See `docs/store/screenshots/README.md` for the sizes made and how they were produced.
