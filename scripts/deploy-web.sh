#!/usr/bin/env bash
# Publish the website to the project VPS.
#   public copy  -> tazkeer.app (never contains religious content)
#   review copy  -> password-protected preview, built only if the git-ignored
#                   export from scripts/export_web_content.py is present
# Usage: scripts/deploy-web.sh            (requires committed web/ changes)
#        ALLOW_DIRTY=1 scripts/deploy-web.sh
set -euo pipefail

HOST="${TAZKEER_VPS_HOST:-yommy-vps}"
APP_DIR="apps/tazkeer"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ -z "${ALLOW_DIRTY:-}" && -n "$(git status --porcelain -- web)" ]]; then
  echo "web/ has uncommitted changes; commit first or set ALLOW_DIRTY=1" >&2
  exit 1
fi
TAG="$(git rev-parse --short HEAD)"
REVIEW=0
[[ -f web/content/quran/manifest.json ]] && REVIEW=1

echo "==> Local checks"
(cd web && pnpm test && pnpm typecheck && pnpm lint)

COMMON_EXCLUDES=(--exclude node_modules --exclude .next --exclude '*.tsbuildinfo' --exclude next-env.d.ts --exclude '.env*')

echo "==> Upload public copy ($TAG)"
ssh "$HOST" "mkdir -p $APP_DIR/web $APP_DIR/web-review"
rsync -az --delete --delete-excluded "${COMMON_EXCLUDES[@]}" --exclude /content --exclude /public/content web/ "$HOST:$APP_DIR/web/"

SERVICES="web"
if [[ $REVIEW == 1 ]]; then
  echo "==> Upload review copy (with content export)"
  rsync -az --delete "${COMMON_EXCLUDES[@]}" web/ "$HOST:$APP_DIR/web-review/"
  SERVICES="web review"
fi

echo "==> Build"
ssh "$HOST" "cd $APP_DIR/web && TAZKEER_WEB_TAG=$TAG docker compose -f deploy/compose.yaml build $SERVICES"

echo "==> Check the public image has no religious content"
ssh "$HOST" "docker run --rm --entrypoint sh tazkeer-web:$TAG -c 'test ! -e /app/public/content && ! grep -rqs \"CHANGING IT IS NOT ALLOWED\" /app/.next /app/public && test \"\$TAZKEER_EDITION\" = public'" \
  || { echo "Public image contains review content; not starting it" >&2; exit 1; }

echo "==> Start"
ssh "$HOST" "cd $APP_DIR/web && TAZKEER_WEB_TAG=$TAG docker compose -f deploy/compose.yaml up -d --no-build --remove-orphans $SERVICES"

echo "==> Wait for health"
for svc in $SERVICES; do
  name="tazkeer-$svc-1"
  state=""
  for _ in $(seq 1 30); do
    state="$(ssh "$HOST" "docker inspect -f '{{.State.Health.Status}}' $name" 2>/dev/null || true)"
    [[ "$state" == "healthy" ]] && break
    sleep 2
  done
  echo "$name: ${state:-unknown}"
  [[ "$state" == "healthy" ]] || { ssh "$HOST" "docker logs --tail 50 $name"; exit 1; }
done

# Keep the three newest images of each kind for rollback; touch nothing else on the shared host.
ssh "$HOST" "for r in tazkeer-web tazkeer-web-review; do docker images \$r --format '{{.Tag}}' | tail -n +4 | xargs -r -I{} docker rmi \$r:{} >/dev/null 2>&1 || true; done"
echo "==> Published $TAG (review copy: $([[ $REVIEW == 1 ]] && echo yes || echo no))"
