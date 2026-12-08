#!/usr/bin/env bash
# Publish the website to the project VPS.
# Usage: scripts/deploy-web.sh          (requires a clean, pushed main branch)
#        ALLOW_DIRTY=1 scripts/deploy-web.sh
set -euo pipefail

HOST="${TAZKEER_VPS_HOST:-yommy-vps}"
REMOTE_DIR="apps/tazkeer/web"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ -z "${ALLOW_DIRTY:-}" && -n "$(git status --porcelain -- web)" ]]; then
  echo "web/ has uncommitted changes; commit first or set ALLOW_DIRTY=1" >&2
  exit 1
fi
TAG="$(git rev-parse --short HEAD)"

echo "==> Local checks"
(cd web && pnpm test && pnpm typecheck && pnpm lint)

echo "==> Upload web/ ($TAG) to $HOST:$REMOTE_DIR"
ssh "$HOST" "mkdir -p $REMOTE_DIR"
rsync -az --delete \
  --exclude node_modules --exclude .next --exclude '*.tsbuildinfo' --exclude 'next-env.d.ts' --exclude '.env*' \
  web/ "$HOST:$REMOTE_DIR/"

echo "==> Build and start"
ssh "$HOST" "cd $REMOTE_DIR && TAZKEER_WEB_TAG=$TAG docker compose -f deploy/compose.yaml up -d --build --remove-orphans"

echo "==> Wait for health"
for _ in $(seq 1 30); do
  state="$(ssh "$HOST" "docker inspect -f '{{.State.Health.Status}}' tazkeer-web-1" 2>/dev/null || true)"
  [[ "$state" == "healthy" ]] && break
  sleep 2
done
echo "container health: ${state:-unknown}"
[[ "$state" == "healthy" ]] || { ssh "$HOST" "docker logs --tail 50 tazkeer-web-1"; exit 1; }

# Keep the three newest tazkeer-web images (for rollback); touch nothing else on the shared host.
ssh "$HOST" "docker images tazkeer-web --format '{{.Tag}}' | tail -n +4 | xargs -r -I{} docker rmi tazkeer-web:{} >/dev/null 2>&1 || true"
echo "==> Published $TAG"
