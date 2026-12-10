# Running the app on Windows (Android emulator)

Written 10 December 2026 for continuing work from a Windows machine. The Mac remains the iOS machine.

## 1. What GitHub does not hold

Everything is in the repository except these, which are git-ignored on purpose:

| Path | What | Needed for |
|---|---|---|
| `mobile/content/` | The app's content packs (Quran, adhkar, hadith, names, search, fonts) | **Running the app** |
| `web/content/`, `web/public/content/` | The website's content exports, and the source of the packs above | The website, rebuilding the packs |
| `web/.env.local` | Website secrets | The website only; copy it by hand, never into git or a shared archive |

They come from the local content database on the Mac (`scripts/export_web_content.py`, `scripts/export_web_sections.py`, then `pnpm --dir mobile packs`). Religious datasets stay out of git (AGENTS.md section 3; ADR 0002, 0009, 0019).

The Mac made a copy of the three content folders: `tazkeer-content-2026-12-10.zip` (on the Mac's Desktop). Move it privately (USB or a private drive), not through git or a public link. Unzip it at the repository root; the paths inside already match.

## 2. Tools on Windows

- Git, Node.js 22 LTS, and pnpm 10 (`corepack enable`, then `corepack prepare pnpm@10.17.1 --activate`).
- Android Studio, with an Android SDK, a recent system image and a virtual device (AVD). Set `ANDROID_HOME` to the SDK folder and add `platform-tools` to `PATH`.
- Java comes with Android Studio (its JBR); set `JAVA_HOME` to it if Gradle cannot find Java.

## 3. First run

```powershell
git clone https://github.com/1ham0uda/tazkeer.git
cd tazkeer
# unzip tazkeer-content-2026-12-10.zip here (creates mobile/content, web/content, web/public/content)
pnpm install
cd mobile
npx expo prebuild --platform android
npx expo run:android      # builds, installs on the running emulator, starts Metro
```

## 4. Later sessions

```powershell
git pull
pnpm install              # when package.json or pnpm-lock.yaml changed
cd mobile
npx expo run:android      # after native changes (app.json plugins, modules/, new native libraries)
npx expo start            # JavaScript-only changes: start Metro and open the installed app
```

If the content changed on the Mac, a new content zip is needed.

## 5. What to test first on Android (not yet built anywhere)

- The full-screen adhan (ADR 0021): exact-alarm permission, the full-screen permission on Android 14+, ringing on silent, the Stop button, alarms coming back after a restart of the emulator.
- The widgets (ADR 0022): "Next prayer" and "Khatma portion" on the home screen.
- Haptics on the tasbih and adhkar counters, and the icon shortcuts (long press on the app icon).
- Arabic (RTL) and English (LTR), light and dark.
