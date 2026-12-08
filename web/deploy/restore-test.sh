#!/bin/sh
# Restores the newest backup into a throwaway database inside the db container,
# compares table row counts with the live database, then drops the copy.
set -eu
DIR="$HOME/apps/tazkeer/backups"
latest="$(ls -1t "$DIR"/tazkeer-*.dump | head -n 1)"
echo "restoring $(basename "$latest")"
run() { docker exec -i tazkeer-db-1 sh -c "$1"; }
run 'dropdb -U "$POSTGRES_USER" --if-exists tazkeer_restore_test && createdb -U "$POSTGRES_USER" tazkeer_restore_test'
run 'pg_restore -U "$POSTGRES_USER" -d tazkeer_restore_test --no-owner' < "$latest"
counts() {
  # $1: database name; empty means the live database.
  docker exec -i -e DB="$1" tazkeer-db-1 sh -c 'psql -U "$POSTGRES_USER" -d "${DB:-$POSTGRES_DB}" -tA' <<'SQL'
select string_agg(t || '=' || n, ' ' order by t) from (
  select 'users' t, count(*) n from users
  union all select 'quran_bookmarks', count(*) from quran_bookmarks
  union all select 'reading_positions', count(*) from reading_positions
  union all select 'schema_migrations', count(*) from schema_migrations) x;
SQL
}
trap 'run "dropdb -U \"\$POSTGRES_USER\" --if-exists tazkeer_restore_test" >/dev/null 2>&1 || true' EXIT
restored="$(counts tazkeer_restore_test)"
live="$(counts "")"
echo "restored: $restored"
echo "live:     $live"
echo "(live counts may differ if accounts changed since the backup)"
