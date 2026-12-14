#!/usr/bin/env bash
# Read-only checks to run on the server before the cutover (docs/rebuild/DEPLOYMENT.md).
# Prints PASS/FAIL per check and exits non-zero if anything must be fixed first. Never prints secret values.
# Usage (from the new app checkout):  scripts/ops/preflight.sh
set -uo pipefail
cd "$(dirname "$0")/../.."
ENV_FILE="${ENV_FILE:-.env}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3200/api/health}"
BACKUP_DIR="${BACKUP_DIR:-/home/vincent/backups/learnhyrax}"
OLD_BACKUPS="${OLD_BACKUPS:-/home/vincent/backups}"
fails=0
pass() { printf 'PASS  %s\n' "$1"; }
fail() { printf 'FAIL  %s\n' "$1"; fails=$((fails + 1)); }
warn() { printf 'WARN  %s\n' "$1"; }

[ -f "$ENV_FILE" ] || { echo "FAIL  $ENV_FILE not found"; exit 1; }
# Read values without sourcing (the file may contain characters a shell would interpret).
val() { grep -E "^$1=" "$ENV_FILE" | tail -1 | cut -d= -f2- | sed -E 's/[[:space:]]+#.*$//; s/^"(.*)"$/\1/; s/^'"'"'(.*)'"'"'$/\1/'; }

perm="$(stat -c %a "$ENV_FILE")"
[ "$perm" = 600 ] && pass ".env is private (600)" || fail ".env permissions are $perm; run chmod 600 $ENV_FILE"

[ "$(val APP_HOST)" = learn.hyrax.ng ] && pass "APP_HOST is learn.hyrax.ng" || fail "APP_HOST must be learn.hyrax.ng"
[ "$(val NEXTAUTH_URL)" = https://learn.hyrax.ng ] && pass "NEXTAUTH_URL is https://learn.hyrax.ng" || fail "NEXTAUTH_URL must be https://learn.hyrax.ng"
[ "$(val APP_ENV)" = production ] && pass "APP_ENV is production" || fail "APP_ENV must be production"
[ "$(val INTEGRATION_MODE)" = live ] && pass "INTEGRATION_MODE is live" || fail "INTEGRATION_MODE must be live"

for k in POSTGRES_PASSWORD AUTH_SECRET CRON_SECRET; do
  v="$(val $k)"
  if [ -z "$v" ] || [[ "$v" == replace-with* ]]; then fail "$k is not set"
  elif [ "${#v}" -lt 24 ]; then fail "$k is shorter than 24 characters"
  else pass "$k is set"; fi
done

case "$(val PAYSTACK_SECRET_KEY)" in sk_live_*) pass "Paystack secret key is a LIVE key";; sk_test_*) fail "Paystack secret key is a TEST key";; *) fail "PAYSTACK_SECRET_KEY is missing";; esac
case "$(val PAYSTACK_PUBLIC_KEY)" in pk_live_*) pass "Paystack public key is a LIVE key";; *) fail "PAYSTACK_PUBLIC_KEY must be the live pk_live_ key";; esac
case "$(val RESEND_API_KEY)" in re_*) pass "Resend key is set";; *) fail "RESEND_API_KEY is missing";; esac
for k in AUTH_GOOGLE_ID AUTH_GOOGLE_SECRET RECAPTCHA_SITE_KEY RECAPTCHA_SECRET_KEY; do
  [ -n "$(val $k)" ] && pass "$k is set" || warn "$k is empty (the feature it powers stays off)"
done

if git grep -qE '(sk|pk)_live_[A-Za-z0-9]{10,}' 2>/dev/null; then fail "a live Paystack key is committed to git"; else pass "no live keys in tracked files"; fi

body="$(curl -sS -m 10 "$HEALTH_URL" 2>/dev/null)"
if echo "$body" | grep -q '"status":"ok"'; then
  pass "new app is healthy at $HEALTH_URL"
  echo "$body" | grep -q '"warnings":\[\]' || warn "health warnings: $(echo "$body" | grep -o '"warnings":\[[^]]*\]')"
else fail "new app is not healthy at $HEALTH_URL: ${body:-no answer}"; fi

ls -d "$OLD_BACKUPS"/academy-before-rebuild-*/database.dump >/dev/null 2>&1 \
  && pass "old site backup exists ($(ls -d "$OLD_BACKUPS"/academy-before-rebuild-* | tail -1))" \
  || warn "no old site backup yet (cutover step 1 makes it)"

latest="$(ls -d "$BACKUP_DIR"/20*Z 2>/dev/null | tail -1)"
[ -n "$latest" ] && pass "latest new-app backup: $latest" || warn "no new-app backup yet; run scripts/ops/backup.sh once"
crontab -l 2>/dev/null | grep -q "scripts/ops/backup.sh" && pass "nightly backup is in crontab" || warn "nightly backup is not in crontab yet"
crontab -l 2>/dev/null | grep -q "/api/cron/run" && pass "class reminder job is in crontab" || warn "class reminder job is not in crontab yet"

free_gb="$(df -Pk / | awk 'NR==2 {print int($4/1048576)}')"
[ "$free_gb" -ge 5 ] && pass "disk space free: ${free_gb} GB" || fail "only ${free_gb} GB free on /"

echo
if [ "$fails" -eq 0 ]; then echo "Ready: no blocking problems."; else echo "$fails problem(s) to fix before cutover."; exit 1; fi
