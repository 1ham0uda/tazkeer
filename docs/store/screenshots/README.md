# Store screenshots

Made 14 December 2026 (the prayer screens, light and dark, retaken 15 December) from a **Release build** of version 1.0.0 on iOS simulators. Each image puts a real screen of the app under a caption in our colours. The captions (`scripts/store-shots/shots.json`) claim only what the listing text claims (`docs/store/listing-*.md`).

| Folder | Size (px) | For |
|---|---|---|
| `app-store-iphone-6.9/{ar,en}/` | 1320 × 2868 | App Store, iPhone 6.9" (required; smaller iPhones are scaled from it) |
| `app-store-ipad-13/{ar,en}/` | 2064 × 2752 | App Store, iPad 13" (required: the app supports iPad) |
| `google-play-phone/{ar,en}/` | 1284 × 2568 | Google Play phone screenshots (2:1, the longest the Play Console allows) |
| `google-play/icon-512.png` | 512 × 512 | Google Play app icon (no alpha) |
| `google-play/feature-graphic-{ar,en}.png` | 1024 × 500 | Google Play feature graphic |

Eight screens per language, in this order:
1. prayer times;
2. the Mushaf;
3. prayer notifications (adhan and alarm);
4. morning adhkar;
5. the Hijri calendar;
6. listening;
7. hadith;
8. the prayer screen in dark mode.

**Not included:**
- **The Qibla compass.** The simulator has no compass, so the screen shows "no compass on this phone". Add it later from a real phone.
- **The home-screen widgets.** Adding them needs a hand on the device.

**Google Play.** The Play images also show iOS screens, under a caption with the status bar visible. Replace them with Android screens after the first Android run (`docs/17`), using the same captions.

## How they were made

1. Build the app for the simulator in Release (`docs/16`: local signature, `-configuration Release`), and install it on the iPhone 18 Pro Max and iPad Pro 13-inch (M5) simulators.
2. Copy the data of a set-up simulator into each one (`Documents/` and `Library/` of the app's data container: city, downloaded hadith book, reciter downloads, bookmarks).
3. Take the raw screens:
   ```
   scripts/store-shots/capture.sh <udid> iphone <raw-dir> ar en
   ```
   The script sets the language, the theme and the first screen in the app's settings store before each launch.
   - It uses `tazkeer.launchRoute`, read once by `mobile/src/features/nav/LaunchRoute.tsx`.
   - It cannot use `tazkeer://` links, because iOS asks "Open in Tazkeer?" each time a link is opened from outside.
   - The status bar is set to 9:41 with full signal and battery.
4. Compose the store images with headless Chrome:
   ```
   node scripts/store-shots/compose.mjs <raw-dir> docs/store/screenshots
   ```
