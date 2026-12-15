#!/bin/sh
# Every 5 minutes from the server's crontab (installed by scripts/deploy-web.sh):
# e-mails the administrators when the whole website stops answering, which the
# site itself cannot report (ADR 0026). Two failed looks in a row count as down,
# so a deploy does not. Maintenance mode is not a fault. Nothing is printed
# unless something changed, and no secret is written anywhere.
set -eu
umask 077
APP="$HOME/apps/tazkeer"
STATE="$APP/watchdog.state"
URL="https://tazkeer.app/ar"
body="$(curl -sS -m 20 -w '\n%{http_code}' "$URL" 2>/dev/null || printf '\n000')"
code="$(printf '%s' "$body" | tail -n 1)"
fails=0; told=0
[ -f "$STATE" ] && read -r fails told < "$STATE" || true
if [ "$code" = 200 ] || { [ "$code" = 503 ] && printf '%s' "$body" | grep -q Maintenance; }; then ok=1; else ok=0; fi

send() { # subject, text
  [ "$(docker exec tazkeer-db-1 sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc "select value from admin_settings where key = '"'alerts'"'"' 2>/dev/null || true)" = false ] && return 0
  key="$(sed -n 's/^BREVO_API_KEY=//p' "$APP/secrets/web.env")"
  to="$(sed -n 's/^TAZKEER_ADMIN_EMAILS=//p' "$APP/secrets/web.env" | tr ',' '\n' | sed -n 's/^ *\([^ ]*@[^ ]*\) *$/{"email":"\1"}/p' | paste -sd, -)"
  [ -n "$key" ] && [ -n "$to" ] || return 1
  # The key goes through stdin, never on a command line.
  printf 'header = "api-key: %s"\n' "$key" | curl -sS -f -m 20 -o /dev/null -K - -H 'content-type: application/json' \
    -d "{\"sender\":{\"email\":\"no-reply@tazkeer.app\",\"name\":\"Tazkeer تذكير\"},\"to\":[$to],\"subject\":\"$1\",\"textContent\":\"$2\"}" https://api.brevo.com/v3/smtp/email
}

if [ "$ok" = 1 ]; then
  if [ "$told" = 1 ]; then
    send "تذكير — الموقع رجع للعمل" "موقع tazkeer.app يعمل الآن من جديد." && echo "$(date -u +%FT%TZ) up again" || { echo "$(date -u +%FT%TZ) up again, e-mail failed"; exit 0; }
  fi
  echo "0 0" > "$STATE"
else
  fails=$((fails + 1))
  if [ "$fails" -ge 2 ] && [ "$told" = 0 ]; then
    if send "تذكير — الموقع متوقف" "موقع tazkeer.app لا يرد منذ أكثر من ٥ دقائق (الرد: $code). سنرسل لك عندما يرجع للعمل."; then told=1; echo "$(date -u +%FT%TZ) down ($code), e-mailed"; else echo "$(date -u +%FT%TZ) down ($code), e-mail failed"; fi
  fi
  echo "$fails $told" > "$STATE"
fi
