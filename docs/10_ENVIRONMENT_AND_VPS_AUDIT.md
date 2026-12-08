# Environment and VPS Audit

**Status:** Initial, read-only VPS audit completed 8 December 2026. Local build-tool audit is tracked separately and was previously performed.
**Purpose:** Record only operational facts needed to plan Tazkeer hosting. No credentials, private keys, environment values, or private user data are recorded.

## Confirmed project hosting direction

The project owner confirmed that all self-hosted Tazkeer services should run on the owner's VPS: the public website, backend/API, databases, admin dashboard, and project-owned content delivery/storage. The mobile applications themselves are installed and run on user devices; their backend and content services remain self-hosted on this VPS. Core calculations and already installed mobile content must still work without a server connection.

## VPS snapshot

Read-only SSH inspection completed. No configuration, containers, files, firewall rules, DNS records, or running projects were changed.

| Item | Observed |
|---|---|
| Operating system | Ubuntu 24.04 |
| Docker Engine | 29.8.0 |
| CPU | 6 cores |
| Memory | 11 GiB total; 4.1 GiB available at inspection |
| Root filesystem | 96 GiB total; 76 GiB used; 21 GiB free at inspection |
| Existing workload | Multiple Docker Compose projects and existing services are running |
| Web ingress | TCP ports 80 and 443 are listening; existing reverse-proxy routes/configuration need review before adding a hostname |
| Access | SSH access and Docker inventory commands succeeded in batch/read-only mode |

These are a point-in-time snapshot, not a capacity guarantee. In particular, the filesystem was about four-fifths used during the inspection. Recheck free storage, memory, backup capacity and workload headroom before choosing database/content retention or enabling media downloads.

## Deployment implications

- Keep Tazkeer in a dedicated, isolated Compose project with its own network, database, credentials, volumes and backup/restore procedure. Do not reuse another project's database, secrets or storage.
- Use the existing public ingress/reverse proxy after its management and routing conventions are confirmed. Do not bind application or database ports publicly or modify existing routes without an explicit deployment plan.
- Estimate application images, database growth, content releases, audio/media, logs and backups against current free disk space before selecting retention or bundling policy.
- Verify backup destinations and perform a restore test for Tazkeer data; a running database container is not a backup.
- Preserve current projects and services. Any deployment or infrastructure change should be planned as a separate, reviewable step and checked for port, storage and resource conflicts.
- The domain `tazkeer.app` is owner-reported purchased. DNS, TLS issuance, registrar control and the existing reverse-proxy arrangement have not been independently audited here.

## Not inspected

This initial audit did not read service environment variables, secrets, private compose files, database contents, user data, domain credentials, or application logs. It did not verify backups, firewall policy, DNS records, TLS renewal, provider limits, service health beyond Docker's reported running/health status, or performance under load.

## Next audit items before deployment

1. Confirm how the existing reverse proxy accepts new site routes and certificates without exposing unrelated configuration or secrets.
2. Inspect sanitized resource/volume allocation and backup capacity for a proposed isolated Tazkeer deployment.
3. Record ownership for deploys, updates, monitoring, restore operations and incidents.
4. Recheck local web/mobile build tools and select the stack before creating production scaffolds.

## Website deployment (8 December 2026, owner-requested)

The owner asked to publish the website on the VPS and the `tazkeer.app` domain, with every update published.

| Item | Value |
|---|---|
| Compose project | `tazkeer` in `~/apps/tazkeer/web` (`web/deploy/compose.yaml`), its own networks; account database since 8 December 2026 (below) |
| Container | `tazkeer-web-1`, image `tazkeer-web:<git sha>`, non-root, read-only filesystem, all capabilities dropped, 512 MiB / 1 CPU limit, health check on `/ar` |
| Port | `127.0.0.1:13050` only (not public) |
| Reverse proxy | Host Caddy 2.11. Site file `/etc/caddy/tazkeer.caddy` (source: `web/deploy/tazkeer.caddy`), imported at the end of `/etc/caddy/Caddyfile`. Backup taken first as `Caddyfile.pre-tazkeer-<UTC timestamp>`; config validated before a graceful reload. Other sites were checked after reload. |
| Hostnames | `tazkeer.app` (HTTPS, HSTS), `www.tazkeer.app` → apex redirect, preview `tazkeer.148-113-201-16.sslip.io` |
| Access logs | Not enabled for Tazkeer in Caddy; container logs are capped at 3 × 10 MB |
| Publish | `scripts/deploy-web.sh`: runs tests, type check and lint locally, uploads `web/`, builds on the VPS, waits for health, keeps the three newest images for rollback |
| Rollback | `cd ~/apps/tazkeer/web && TAZKEER_WEB_TAG=<older sha> docker compose -f deploy/compose.yaml up -d --no-build` |
| Remove | Delete the `import /etc/caddy/tazkeer.caddy` line and the file, reload Caddy, then `docker compose -p tazkeer down` |

**DNS (done 8 December 2026 by the owner in Spaceship):** `A @` and `A www` → `148.113.201.16`, TTL 30 min, on Spaceship nameservers. Caddy obtained Let's Encrypt certificates for `tazkeer.app` and `www.tazkeer.app` (valid to 8 March 2027, renewed automatically). Verified: `https://tazkeer.app/ar` returns 200 with HSTS, `www` redirects 301 to the apex, pages carry `noindex`.

The site stays `noindex` with `robots.txt` blocking crawlers until the web gates in `docs/08_PUBLIC_WEB_PLAN.md` pass.

### Private review copy (8 December 2026)

ADR 0005 keeps religious text off the public site until the scholarly reviewer signs off, so religious content is served only from a second, password-protected container.

| Item | Value |
|---|---|
| Container | `tazkeer-review-1`, image `tazkeer-web-review:<git sha>`, built with `TAZKEER_EDITION=review` from `~/apps/tazkeer/web-review`, which includes the git-ignored content export |
| Port | `127.0.0.1:13051` only |
| URL | `https://tazkeer.148-113-201-16.sslip.io` (this hostname no longer mirrors the public site) |
| Access | Caddy `basic_auth`, user `tazkeer`. The password is in the owner's local `.env` (`TAZKEER_REVIEW_PASSWORD`, not committed). `scripts/install-caddy-site.sh` hashes it on the VPS and installs the site file. Responses carry `X-Robots-Tag: noindex, nofollow, noarchive`. |
| Safety check | Until 8 December 2026: `scripts/deploy-web.sh` refused to start a public image that contained `public/content` or Tanzil text. Since ADR 0006 it refuses a public image that lacks the published Quran, contains anything under `content/review` or `public/content` other than `fonts`, or was not built as the public edition |

Verified after deploy: `tazkeer.app/ar/quran` returns 404; the review URL returns 401 without the password and 200 with it.

**Since 8 December 2026 (ADR 0006):** the Quran text is on the public site. The review copy is built only when review-only content exists under `web/content/review`; otherwise `scripts/deploy-web.sh` removes the review container, and the review URL returns 502 until it is needed again.

### Account database (8 December 2026, ADR 0007)

| Item | Value |
|---|---|
| Container | `tazkeer-db-1`, image `postgres:17.6-alpine`, volume `tazkeer_db-data`, 512 MiB / 1 CPU limit |
| Network | Internal Compose network `accounts` only: no published port and no internet access. Only `web` (and `review`, when running) can reach it. |
| Secrets | `~/apps/tazkeer/secrets/db.env` and `web.env` (mode 600, folder 700), created once on the server by `scripts/deploy-web.sh` with a random password. They are not in the repository and are never copied back. |
| Schema | Created by the web app on first use (`web/src/server/db.ts`, table `schema_migrations`): `users`, `sessions`, `quran_bookmarks`, `reading_positions` |
| Backups | `web/deploy/backup-db.sh`, run daily at 03:17 server time from the `ubuntu` user's crontab (installed by the deploy script; the existing crontab line is kept). Custom-format `pg_dump` into `~/apps/tazkeer/backups` (mode 700), files older than 14 days deleted. Log: `~/apps/tazkeer/backups/backup.log`. Backups are on the same server: an off-server copy is still open. |
| Restore test | `web/deploy/restore-test.sh` restores the newest dump into a throwaway database in the same container, compares row counts with the live database and drops the copy |
| Full restore | `docker exec -i tazkeer-db-1 sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner' < ~/apps/tazkeer/backups/<file>.dump` |
