#!/usr/bin/env bash
# Nightly backup of the Learn Hyrax app: database (pg_dump custom format) + uploaded files.
# Usage (on the server, from the app checkout):  scripts/ops/backup.sh
# Env:  BACKUP_DIR (default /home/vincent/backups/learnhyrax), KEEP_DAYS (default 14),
#       COMPOSE (default "docker compose -p learnhyrax -f docker-compose.yml")
set -euo pipefail
cd "$(dirname "$0")/../.."
BACKUP_DIR="${BACKUP_DIR:-/home/vincent/backups/learnhyrax}"
KEEP_DAYS="${KEEP_DAYS:-14}"
COMPOSE="${COMPOSE:-docker compose -p learnhyrax -f docker-compose.yml}"

TS="$(date -u +%Y%m%dT%H%M%SZ)"
DEST="$BACKUP_DIR/$TS"
TMP="$BACKUP_DIR/.partial-$TS"
umask 077
mkdir -p "$TMP"
trap 'rm -rf "$TMP"' EXIT

echo "[backup] database"
$COMPOSE exec -T db pg_dump -U learnhyrax -d learnhyrax -Fc --no-owner > "$TMP/database.dump"
# A dump that pg_restore can't list is not a backup.
$COMPOSE exec -T db pg_restore --list < "$TMP/database.dump" > "$TMP/database.toc"
grep -Eq 'TABLE DATA public "?User"? ' "$TMP/database.toc" || { echo "[backup] dump has no User table data" >&2; exit 1; }

echo "[backup] uploads"
$COMPOSE exec -T app tar -C /data/uploads -czf - . > "$TMP/uploads.tar.gz"
tar -tzf "$TMP/uploads.tar.gz" > /dev/null

git rev-parse HEAD > "$TMP/commit.txt" 2>/dev/null || true
(cd "$TMP" && sha256sum database.dump uploads.tar.gz > SHA256SUMS)
mv "$TMP" "$DEST"
trap - EXIT

echo "[backup] pruning backups older than $KEEP_DAYS days"
find "$BACKUP_DIR" -mindepth 1 -maxdepth 1 -type d -name '20*Z' -mtime +"$KEEP_DAYS" -exec rm -rf {} +

echo "[backup] done: $DEST ($(du -sh "$DEST" | cut -f1))"
