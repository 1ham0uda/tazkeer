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
