#!/bin/sh
# Daily dump of the Tazkeer account database (ADR 0007). Keeps 14 days.
# Installed in the server user's crontab by scripts/deploy-web.sh.
set -eu
umask 077
DIR="$HOME/apps/tazkeer/backups"
mkdir -p "$DIR"
f="$DIR/tazkeer-$(date -u +%Y%m%dT%H%M%SZ).dump"
docker exec tazkeer-db-1 sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$f.tmp"
mv "$f.tmp" "$f"
find "$DIR" -name 'tazkeer-*.dump' -mtime +13 -delete
echo "$(date -u +%FT%TZ) backup ok $(basename "$f") $(wc -c < "$f") bytes"
