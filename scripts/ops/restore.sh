#!/usr/bin/env bash
# Restore a backup made by backup.sh. REPLACES the current database and uploads.
# Usage:  scripts/ops/restore.sh /home/vincent/backups/learnhyrax/<timestamp> --yes
set -euo pipefail
cd "$(dirname "$0")/../.."
SRC="${1:?usage: restore.sh <backup dir> --yes}"
[ "${2:-}" = "--yes" ] || { echo "This replaces the live database and uploads. Re-run with --yes to confirm." >&2; exit 2; }
COMPOSE="${COMPOSE:-docker compose -p learnhyrax -f docker-compose.yml}"

(cd "$SRC" && sha256sum -c SHA256SUMS)

echo "[restore] safety backup of the current state first"
BACKUP_DIR="${SAFETY_DIR:-$(dirname "$SRC")/before-restore}" KEEP_DAYS=3650 COMPOSE="$COMPOSE" scripts/ops/backup.sh

echo "[restore] stopping app"
$COMPOSE stop app
trap '$COMPOSE start app' EXIT

echo "[restore] database"
$COMPOSE exec -T db pg_restore -U learnhyrax -d learnhyrax --clean --if-exists --no-owner --single-transaction < "$SRC/database.dump"

echo "[restore] uploads"
$COMPOSE run --rm --no-deps -T --entrypoint sh app -c 'find /data/uploads -mindepth 1 -delete && tar -C /data/uploads -xzf -' < "$SRC/uploads.tar.gz"

echo "[restore] done; app restarting"
