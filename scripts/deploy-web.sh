#!/usr/bin/env bash
# Publish the website to the project VPS.
#   public copy  -> tazkeer.app, with the published content exports only:
#                   Quran (ADR 0006, scripts/export_web_content.py) and the
#                   sections in PUBLISHED (ADR 0009, scripts/export_web_sections.py)
#   review copy  -> password-protected preview, built only if review-only
#                   content exists under web/content/review
#   db           -> account database (ADR 0007), secrets created on the server
# Usage: scripts/deploy-web.sh            (requires committed web/ changes)
#        ALLOW_DIRTY=1 scripts/deploy-web.sh
set -euo pipefail

HOST="${TAZKEER_VPS_HOST:-yommy-vps}"
APP_DIR="apps/tazkeer"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

WORKSPACE=(package.json pnpm-lock.yaml pnpm-workspace.yaml .dockerignore packages/core)
if [[ -z "${ALLOW_DIRTY:-}" && -n "$(git status --porcelain -- web "${WORKSPACE[@]}")" ]]; then
  echo "web/ or shared code has uncommitted changes; commit first or set ALLOW_DIRTY=1" >&2
  exit 1
fi
TAG="$(git rev-parse --short HEAD)"
[[ -f web/content/quran/manifest.json ]] || { echo "Quran export missing: run scripts/export_web_content.py" >&2; exit 1; }
# Sections published so far (ADR 0009); each is added when its phase ships.
PUBLISHED=(adhkar hadith names quran-notes quran-search)
CONTENT_INCLUDES=(--include /content/ --include '/content/quran/***')
for section in "${PUBLISHED[@]}"; do
  [[ -f "web/content/$section/manifest.json" ]] || { echo "$section export missing: run scripts/export_web_sections.py $section" >&2; exit 1; }
  CONTENT_INCLUDES+=(--include "/content/$section/***")
done
REVIEW=0
[[ -d web/content/review ]] && REVIEW=1

echo "==> Local checks"
(cd packages/core && pnpm typecheck) && (cd web && pnpm test && pnpm typecheck && pnpm lint)

COMMON_EXCLUDES=(--exclude node_modules --exclude .next --exclude '*.tsbuildinfo' --exclude next-env.d.ts --exclude '.env*')

echo "==> Server secrets and backups"
# Created once on the server; never printed or copied back.
ssh "$HOST" 'set -e; d=$HOME/'"$APP_DIR"'/secrets; mkdir -p "$d"; chmod 700 "$d"
  if [ ! -f "$d/db.env" ]; then
    umask 077; pw=$(openssl rand -hex 24)
    printf "POSTGRES_USER=tazkeer\nPOSTGRES_PASSWORD=%s\nPOSTGRES_DB=tazkeer\n" "$pw" > "$d/db.env"
    printf "DATABASE_URL=postgresql://tazkeer:%s@db:5432/tazkeer\n" "$pw" > "$d/web.env"
    echo "created database secrets"
  fi
  job="47 3 * * * \$HOME/'"$APP_DIR"'/web/deploy/backup-db.sh >> \$HOME/'"$APP_DIR"'/backups/backup.log 2>&1"
  mkdir -p "$HOME/'"$APP_DIR"'/backups"; chmod 700 "$HOME/'"$APP_DIR"'/backups"
  (crontab -l 2>/dev/null | grep -v "tazkeer/web/deploy/backup-db.sh"; echo "$job") | crontab -
  watch="*/5 * * * * \$HOME/'"$APP_DIR"'/web/deploy/watchdog.sh >> \$HOME/'"$APP_DIR"'/backups/watchdog.log 2>&1"
  (crontab -l 2>/dev/null | grep -v "tazkeer/web/deploy/watchdog.sh"; echo "$watch") | crontab -'

echo "==> Upload public copy ($TAG)"
# The Docker build context is a copy of the pnpm workspace (ADR 0018): root
# files, packages/core and web/. Compose and the backup job stay in web/deploy.
ssh "$HOST" "mkdir -p $APP_DIR/web/deploy $APP_DIR/site/web $APP_DIR/site/packages $APP_DIR/site-review/web $APP_DIR/site-review/packages $APP_DIR/audio $APP_DIR/tools"
upload_workspace() { # $1 = target folder on the server
  rsync -az --relative "${WORKSPACE[@]:0:4}" "$HOST:$APP_DIR/$1/"
  rsync -az --delete "${COMMON_EXCLUDES[@]}" packages/core/ "$HOST:$APP_DIR/$1/packages/core/"
  # Other workspace members only need their package.json for the lockfile check.
  for m in mobile; do [[ -f $m/package.json ]] && rsync -az --relative "$m/package.json" "$HOST:$APP_DIR/$1/"; done
  return 0
}
rsync -az --delete web/deploy/ "$HOST:$APP_DIR/web/deploy/"
upload_workspace site
# Recitation audio tooling (ADR 0012); the audio itself is fetched on the server.
rsync -az scripts/fetch_recitations.py data/recitations/reciters.json "$HOST:$APP_DIR/tools/"
rsync -az --delete --delete-excluded "${COMMON_EXCLUDES[@]}" \
  "${CONTENT_INCLUDES[@]}" --exclude '/content/*' \
  --include /public/content/ --include '/public/content/fonts/***' --exclude '/public/content/*' \
  web/ "$HOST:$APP_DIR/site/web/"

SERVICES="db web"
if [[ $REVIEW == 1 ]]; then
  echo "==> Upload review copy (with review-only content)"
  upload_workspace site-review
  rsync -az --delete "${COMMON_EXCLUDES[@]}" web/ "$HOST:$APP_DIR/site-review/web/"
  SERVICES="db web review"
fi

echo "==> Build"
ssh "$HOST" "cd $APP_DIR/web && TAZKEER_WEB_TAG=$TAG docker compose -f deploy/compose.yaml build ${SERVICES#db }"

echo "==> Check the public image: published Quran present, nothing review-only"
ssh "$HOST" "docker run --rm --entrypoint sh tazkeer-web:$TAG -c 'test \"\$TAZKEER_EDITION\" = public && test ! -e /app/web/content/review && test -z \"\$(ls /app/web/public/content | grep -vx fonts)\" && test -f /app/web/public/content/fonts/AmiriQuran.ttf && test -f /app/web/public/content/fonts/Amiri-Regular.ttf && test -f /app/web/.next/server/app/ar/adhkar/morning.html && test -f /app/web/.next/server/app/ar/adhkar/evening.html && test -f /app/web/content/hadith/bukhari/1.json && test -f /app/web/content/hadith/search/bukhari.ar.txt && test -f /app/web/content/quran-search/ar.txt && test -f /app/web/content/quran-search/TANZIL-NOTICE.txt && test -f /app/web/.next/server/app/ar/hadith/bukhari.html && test -f /app/web/.next/server/app/ar/names/99.html && test -f /app/web/.next/server/app/ar/quran/2/tafsir.html && grep -rqs \"CHANGING IT IS NOT ALLOWED\" /app/web/.next/server/app/ar/quran/page'" \
  || { echo "Public image check failed; not starting it" >&2; exit 1; }

echo "==> Start"
ssh "$HOST" "cd $APP_DIR/web && TAZKEER_WEB_TAG=$TAG docker compose -f deploy/compose.yaml up -d --no-build --remove-orphans $SERVICES"

if [[ $REVIEW == 0 ]]; then
  # No review-only content: the review copy is not needed.
  ssh "$HOST" "cd $APP_DIR/web && docker compose -f deploy/compose.yaml rm -sf review >/dev/null 2>&1 || true"
fi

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
# Build leftovers nobody used for three days; they are only a cache, rebuilt when needed.
ssh "$HOST" "docker builder prune -f --filter until=72h >/dev/null 2>&1 || true"
echo "==> Published $TAG (review copy: $([[ $REVIEW == 1 ]] && echo yes || echo no))"
