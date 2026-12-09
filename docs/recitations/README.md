# Recitation audio: how it works and how to add reciters

This is the runbook for Quran recitation audio. Anyone, person or AI agent, who is asked to "add these reciters" should follow it exactly. If you do, the new reciters appear on the website, and later in the app, with every feature the existing ones have, and no code changes are needed.

**Read first:**

- `docs/decisions/0012-owner-decision-recitation-audio.md`: the owner decision, the provider's terms, and what is still open.
- `docs/recitations/survey-2026-12-08.md`: every recording the provider offers, with sizes.
- `AGENTS.md` §3–§4: audio is never edited, and every recording needs its own rights and review records.

## The pieces

| Piece | Where | What it does |
|---|---|---|
| Registry | `data/recitations/reciters.json` (in git) | Every known reciter, including candidates. Only `status: "active"` is downloaded and shown. |
| Fetch script | `scripts/fetch_recitations.py` | Standard-library Python. See below. |
| Audio on the server | `~/apps/tazkeer/audio/<id>/<n>.mp3`, `n` = 1..6236 | Mounted read-only into the web container at `/app/audio` (`web/deploy/compose.yaml`). Never in git, never in the Docker image. |
| Server code | `web/src/server/audio.ts`, `web/src/app/api/audio/…` | Reads `index.json`, re-reading it when it changes, and serves the files with byte ranges. |
| Player | `web/src/features/audio/` | The pure playback order is in `model.ts` and tested in `web/tests/audio.test.ts`. The shared player is `player.ts`; the bottom bar is `AudioDock.tsx`. |
| Pages | `web/src/app/[locale]/listen/…` | The listening section: by reciter, by surah, and surah with reciter. |

**What the fetch script does:**

- downloads all 6236 per-ayah files of each active reciter;
- checks that each one is a readable MP3 of the advertised size, and at least 0.3 s long;
- writes `<id>/manifest.json`, with the size, sha256 and duration of every file, plus the gaps;
- writes `<id>/durations.json`;
- rewrites `index.json`. That file is what the site reads to know which reciters exist.

## Add reciters (for example, after the server gets more storage)

1. **Choose them.** Candidates are in `data/recitations/reciters.json` with `status: "candidate"`. More are in the survey. Prefer per-ayah editions; see "Surah-only recordings" below.

2. **Add a registry entry if the reciter is new.** Take the `edition` and `bitrate` from the survey. Choose a lowercase `id`; it never changes once active. Fill in `nameAr`, `nameEn`, `style` (`murattal`, `mujawwad` or `muallim`), `riwaya`, and `riwayaReviewed: false`. Only a scholarly reviewer may set `riwayaReviewed` to true.

3. **Check the riwaya.** The site shows the Hafs Mushaf. A recording in another riwaya (for example Qaloon or Warsh) must not be published until the owner and the scholarly reviewer decide how to present it.

4. **Check the space.** Run `ssh yommy-vps 'df -h /'`. Add up the `estimatedGB` of the new reciters. The script refuses to start if less than 3 GB would remain free.

5. **Set `status` to `"active"`.** Commit and push. Running `scripts/deploy-web.sh` copies the script and registry to `~/apps/tazkeer/tools/`. Without a deploy, copy them with `scp scripts/fetch_recitations.py data/recitations/reciters.json yommy-vps:apps/tazkeer/tools/`.

6. **Download on the server.** It takes about an hour per reciter at the provider's pace, and can be resumed: files already verified are skipped.
   ```sh
   ssh yommy-vps 'cd ~/apps/tazkeer/tools && nohup python3 -I fetch_recitations.py \
     --registry reciters.json --out ~/apps/tazkeer/audio --only new-id-1,new-id-2 > fetch.log 2>&1 &'
   ssh yommy-vps 'tail -5 ~/apps/tazkeer/tools/fetch.log'
   ```
   A reciter with more than 20 missing or unreadable files is not published. The log says so; report it to the owner rather than filling the gaps from another source.

7. **Check the result.** Look at `index.json` on the server and at `https://tazkeer.app/ar/listen`. The new reciters appear without a restart.

8. **Record it.** Update the reciter's row in the survey (status and date) and the table in ADR 0012 if the owner changed the selection. Then commit.

**Other operations:**

- **Remove a reciter:** set `status` back to `"candidate"` and run the script with `--reindex`. The files can then be deleted from `~/apps/tazkeer/audio/<id>`.
- **Change quality:** a new `bitrate` for the same id downloads the files again, because the script sees a different source.

## Rules

- **Never** re-encode, trim, join, normalise or otherwise change a file.
- **Never** fill a missing ayah with another reciter's recording or another source.
- Only the per-ayah numbering 1..6236 is used. The basmala before each surah (except al-Fatiha and at-Tawba) is played from the same reciter's file 1, al-Fatiha 1:1.
- Listening history stays in the browser (see ADR 0012).
- New providers, meaning anything other than the Al Quran Cloud CDN, need their own entry in `docs/03_RELIGIOUS_DATA_SOURCES.md` and an owner decision first.

## Surah-only recordings

About 150 recitations are offered only as one file per surah. Examples: Mustafa Ismail, Al-Banna, Al-Tablawi, Yasser Al-Dossari, Nasser Al-Qatami.

- **What they can do:** play a whole surah, nothing more. With these files the site cannot highlight ayahs, repeat a passage or start from an ayah.
- **What adding them takes:**
  - a second file layout, for example `<id>/surah/<n>.mp3`;
  - a `granularity: "surah"` field in the registry;
  - a switch in the player to disable the per-ayah features for such reciters.

  None of this is built yet.
- **What to check first:** some of these files are unusually small, about 0.1–0.6 GB for a whole Quran. Measure the durations before publishing them.

## Known source defects

| Reciter | Defect | Handling |
|---|---|---|
| Ajamy (`ajamy`) | 556 of 6,236 files (mostly where a recording segment starts, such as 1, 8, 15…) carry a VBR header claiming a much longer length (file 1: header 39.2 s, real 2.5 s). Browsers report the false length; Safari may wait in silence until it runs out. | Files are left as downloaded. The player reads the real lengths (`durations.json`, from the MP3 frames) through `/api/audio/reciters/<id>/lengths` and moves on when the real audio ends, only for files whose reported length is over a second too long. |

Recordings cut while the voice still sounds (last 20 ms at -15 to -38 dBFS: Sudais, Ajamy, often Maher) leave an audible break between ayahs when each file plays in its own audio element. The player therefore joins ayahs through Web Audio by default ("continuous playback", `web/src/features/audio/continuous.ts`): each file is decoded in memory, the next starts on the exact sample where the current ends, edges that are digital silence are passed over, and an 8 ms fade removes the click at each join. It applies to every reciter. The speed setting was removed at the owner's request (9 December 2026), so playback is always at normal speed. Listeners can switch continuous playback off in the player settings, which falls back to the audio-element player.

Silence at the start and end of ayah files (measured 9 December 2026, median of a sample): Husary about 1.5 s per ayah change, Minshawi about 1 s, Abdul Basit about 0.9 s, Alafasy about 0.2 s, Ajamy about 0.09 s, Maher about 0.04 s, Sudais under 0.01 s.

## Requested but not offered by the source

| Reciter | Checked | Result |
|---|---|---|
| Saad Al-Ghamdi (سعد الغامدي) | 9 December 2026 | Not in Al Quran Cloud at all: neither the per-ayah list (`by-ayah/info.json`, 37 editions) nor the per-surah list (`by-surah/info.json`, 155 editions) nor the API edition list. Adding him needs a different source, with its own rights check and an owner decision (AGENTS.md §3–4). |
| Islam Sobhi (إسلام صبحي) | 9 December 2026 | Not in Al Quran Cloud: absent from the 190 audio editions of `api.alquran.cloud/v1/edition/format/audio` and from the 2026-12-08 survey of both CDN lists. Same route as above if wanted. |

## For the mobile app

The app should use the same contract:

| Endpoint | What it returns |
|---|---|
| `GET /api/audio/reciters` | `{reciters: [{id, nameAr, nameEn, style, riwayaReviewed, missing: [[from, to], …]}]}` |
| `GET /api/audio/<id>/<n>.mp3` | One ayah, `n` = 1..6236. Supports byte ranges. |

The playback order (basmala, repeats, passages, gaps) is defined in `web/src/features/audio/model.ts`. Port it together with its tests.
