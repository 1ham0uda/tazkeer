#!/usr/bin/env bash
# Install web/deploy/tazkeer.caddy on the VPS, filling in the review password
# hash from the local .env, then validate and reload Caddy (with backup and
# automatic restore if validation fails).
set -euo pipefail
HOST="${TAZKEER_VPS_HOST:-yommy-vps}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
set -a; . "$ROOT/.env"; set +a
: "${TAZKEER_REVIEW_PASSWORD:?missing in .env}"
HASH=$(ssh "$HOST" 'caddy hash-password --plaintext "$(cat)"' <<< "$TAZKEER_REVIEW_PASSWORD")
[[ "$HASH" == \$2a\$* ]] || { echo "hashing failed" >&2; exit 1; }
sed "s|{REVIEW_PASSWORD_HASH}|$HASH|" "$ROOT/web/deploy/tazkeer.caddy" | ssh "$HOST" 'cat > /tmp/tazkeer.caddy'
ssh "$HOST" 'set -e
TS=$(date -u +%Y%m%dT%H%M%SZ)
sudo cp -p /etc/caddy/tazkeer.caddy /etc/caddy/tazkeer.caddy.pre-$TS
sudo install -m 644 -o root -g root /tmp/tazkeer.caddy /etc/caddy/tazkeer.caddy && rm /tmp/tazkeer.caddy
if sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile 2>&1 | grep -q "Valid configuration"; then
  sudo systemctl reload caddy && echo "Caddy reloaded"
else
  echo "INVALID - restoring"; sudo cp -p /etc/caddy/tazkeer.caddy.pre-$TS /etc/caddy/tazkeer.caddy; exit 1
fi'
