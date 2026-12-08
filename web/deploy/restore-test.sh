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
q='select string_agg(t || ''='' || n, '' '' order by t) from (select ''users'' t, count(*) n from users union all select ''quran_bookmarks'', count(*) from quran_bookmarks union all select ''reading_positions'', count(*) from reading_positions union all select ''schema_migrations'', count(*) from schema_migrations) x'
restored="$(run "psql -U \"\$POSTGRES_USER\" -d tazkeer_restore_test -tAc \"$q\"")"
run 'dropdb -U "$POSTGRES_USER" tazkeer_restore_test'
echo "restored: $restored"
echo "(live counts may be higher if accounts changed since the backup)"
live="$(run "psql -U \"\$POSTGRES_USER\" -d \"\$POSTGRES_DB\" -tAc \"$q\"")"
echo "live:     $live"
