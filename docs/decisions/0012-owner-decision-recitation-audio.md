# ADR 0012: Owner decision to host recitation audio from Al Quran Cloud

**Status:** Approved by the project owner on 8 December 2026. This is an owner decision. It is not a rights clearance and not a scholarly approval.

## Decision

The owner directed that Quran recitations be added to the website and, later, the mobile app:

- **Source.** Al Quran Cloud / Islamic Network CDN, one MP3 file per ayah (https://alquran.cloud/cdn).
- **Hosting.** A copy is kept on the Tazkeer server and played only from there. Listeners never contact the provider. The provider asks users to cache the files this way.
- **Reciters.** Six to begin with: Alafasy, Al-Husary, Al-Minshawi, Abdul Basit, As-Sudais and Al-Muaiqly. About 6 GB in total, which fits the space now free on the server.
- **More reciters.** They will be added once the server has more storage. The owner wants as many as is useful. The candidates and the full survey are in `docs/recitations/`.

## Why one file per ayah

A file per ayah allows all of the following. A file per surah allows only the last one:

- playing a single ayah, or starting from any ayah;
- highlighting the ayah being recited and turning the Mushaf page with it;
- repeating an ayah or a passage, for memorisation;
- playing a whole surah, page or juz.

## Terms recorded (checked 8 December 2026, terms last updated 13 November 2026)

**The provider's terms say:**

- "You may stream, embed and download the recitations for personal and educational use."
- "Translations and recitations remain the copyright of their translators and reciters."
- Commercial products may be asked to remove them.

Tazkeer is non-profit and educational. This is the owner's reading of the terms, not a rights clearance.

**How Tazkeer meets them:**

- **Attribution.** The listening pages, the source note and the credits page name the provider, link its terms, and state that the rights stay with the reciters.
- **No changes.** Files are served exactly as downloaded: no re-encoding, trimming or joining. The fetch script records each file's sha256, size and measured duration.
- **No substitution.** If a reciter's file for an ayah is missing, that ayah is skipped and the page says so. Another reciter's recording is never put in its place.

## Privacy

- Listening history is not stored on the server and not linked to accounts. The chosen reciter, the speed and the last place heard stay in the browser (`localStorage`).
- The audio route keeps nothing about requests.
- The reverse proxy's access-log settings follow the existing site policy and are unchanged.

## Still open

- **Rights.** No written permission has been requested from the provider or the reciters, and commercial use is not covered. A designated rights reviewer must assess this.
- **Scholarly review.** The riwaya of each recording is recorded as Hafs but has not been verified (`riwayaReviewed: false`), and neither has the accuracy of the recordings. The site shows a review note.
- **Mobile app.** The app will use the same reciter ids and file numbering. Offline downloads in the app need their own check against the same terms.

## Update — 9 December 2026: listening time in the tracker

At the owner's request the tracker shows listening time: the total, each reciter with the surahs heard from them, and each surah with the reciters heard in it, for all time, this month, the last 7 days or today, plus a "minutes listened" tile in the week/month comparison. Time is wall-clock time while audio actually plays (`web/src/features/audio/listening.ts`). The record stays in the browser's localStorage only and is never sent to the server, even for signed-in users, in line with AGENTS.md §5 (no worship activity on the server by default). Days older than 400 days are folded into one all-time total. Making it follow the account would need a separate owner decision.

## Update — 9 December 2026: continuous playback

The owner heard a break between ayahs with Sudais, Maher and Ajamy. Measurement showed those files end while the voice still sounds, so switching between audio elements leaves a click and a short gap. At normal speed the player now decodes each ayah with Web Audio and schedules the next on the exact sample where the current ends, with an 8 ms fade at the join; only near-digital silence (below about -74 dBFS) at the file edges is passed over. The stored files are unchanged and nothing audible is removed. The owner then asked for it on every reciter and for the speed setting to be removed (Web Audio would change the pitch at other speeds), so playback is always at normal speed. The option is on by default and can be switched off in the player settings; behaviour with the iPhone screen locked has not been tested yet.

## Update — 10 December 2026: the mobile app (stage M5)

- The app plays the same files from the Tazkeer server, with the same reciter ids, numbering and order of play (`packages/core/src/audio/model.ts`).
- **Offline listening.** Users can download single surahs or a reciter's whole Quran to the phone (ADR 0019). This is the owner's reading of the source terms ("stream, embed and download the recitations for personal and educational use"); it is not a rights clearance. Files are stored unchanged and each is checked against the size and sha256 recorded by the fetch script, through `/api/audio/reciters/<id>/surah/<n>`.
- The reciter, "go on to the next surah", "follow the page" and the last place heard follow the account like on the website (ADR 0015). Listening time follows the account the same way: the phone sends only time not yet sent, and the account adds it up.
- The phone adds a speed choice (0.75–1.5×; the system keeps the pitch). The website's "continuous playback" switch is not needed: the system playlist already joins ayahs without a break.
- Still to check on real phones: playback with the screen locked on iOS and Android, lock-screen controls, and joins between ayahs for the reciters whose files end while the voice still sounds.
