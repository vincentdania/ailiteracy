# Deploying the rebuild: pre-launch check, cutover and rollback

The old Academy keeps running untouched at `/home/vincent/apps/ailiteracy-next` (Compose project `ailiteracy-next`) until cutover. Its cron job auto-deploys `main` every 5 minutes, so **the rebuild lives on the `rebuild` branch and must not be merged into `main` before cutover**.

## 1. Private pre-launch check (no staging site)

Vincent decided on 2026-12-14 not to run a public staging site. Instead, the new app is started on the server **without a public route** and checked through an SSH tunnel before cutover. The base `docker-compose.yml` listens only on `127.0.0.1:3200`, so nobody outside the server can reach it.

```bash
ssh hetzner-vincent
ss -ltn | grep -q ':3200 ' && echo "port 3200 is taken: set APP_PORT in .env"
git clone -b rebuild https://github.com/vincentdania/ailiteracy.git /home/vincent/apps/learnhyrax
cd /home/vincent/apps/learnhyrax
cp .env.production.example .env   # fill in: APP_HOST=learn.hyrax.ng, new secrets, live keys copied from the old .env
chmod 600 .env
C="docker compose -p learnhyrax -f docker-compose.yml"
$C up -d --build
$C logs -f migrate app   # wait for "Seeded" and a healthy app
curl -s http://127.0.0.1:3200/api/health
```

From the Mac: `ssh -L 3200:127.0.0.1:3200 hetzner-vincent`, then open `http://localhost:3200`. Check pages, sign-up email, lessons, quizzes, uploads and admin. Do **not** pay through the tunnel: Paystack would send its callback to the live domain. Payments are covered by the automated tests against a mock Paystack and are checked once more right after cutover (step 5).

Make yourself admin: sign up through the tunnel, confirm the email, set `ADMIN_BOOTSTRAP_EMAIL` in `.env`, then `$C run --rm migrate`.

Then run the read-only pre-flight check. It never prints secret values and exits non-zero while anything blocks the cutover (wrong host, test Paystack keys, short secrets, unhealthy app, `.env` not `chmod 600`, low disk). Warnings, such as an empty Google sign-in key, do not block.

```bash
scripts/ops/preflight.sh
```

## 2. Cutover (needs Vincent's go-ahead)

Do this at a quiet time. Expected downtime: about one minute.

1. **Back up the old app** and verify the dump:
   ```bash
   cd /home/vincent/apps/ailiteracy-next
   TS=$(date -u +%Y%m%dT%H%M%SZ); B=/home/vincent/backups/academy-before-rebuild-$TS; mkdir -p $B
   docker compose -p ailiteracy-next exec -T db pg_dump -U ailiteracy -d ailiteracy -Fc > $B/database.dump
   docker compose -p ailiteracy-next exec -T db pg_restore --list < $B/database.dump | grep -E 'TABLE DATA public "?User"? ' \
     && sha256sum $B/database.dump > $B/SHA256SUMS   # must print the User line; otherwise stop here
   cp .env $B/old.env && chmod 600 $B/old.env
   git rev-parse HEAD > $B/old-commit.txt
   ```
2. **Stop the old auto-deploy:** comment out the `academy-deploy.sh` line with `crontab -e`.
3. **Prepare production:** the checkout from section 1 is already running privately. Make sure `.env` has `APP_HOST=learn.hyrax.ng`, `NEXTAUTH_URL=https://learn.hyrax.ng` and the **existing live** Paystack, Resend, Google and reCAPTCHA values copied from the old `.env`, restart it with `$C up -d app`, and run `scripts/ops/preflight.sh`. It must end with "Ready".
4. **Switch traffic:** remove the old app's public router, then start the new one with production routing.
   ```bash
   # Old app: keep it and its database running, but without the learn.hyrax.ng router.
   cd /home/vincent/apps/ailiteracy-next
   docker compose -p ailiteracy-next -f docker-compose.yml up -d app   # base file only = no Traefik labels
   # New app:
   cd /home/vincent/apps/learnhyrax
   docker compose -p learnhyrax -f docker-compose.yml -f docker-compose.production.yml up -d --build
   ```
5. **Check:** `/api/health`, home page, sign-up email, Google sign-in, `GET /api/webhooks/paystack` returns 405, and the Paystack live dashboard webhook URL is still `https://learn.hyrax.ng/api/webhooks/paystack`. No live test charge.
6. **Delete the old site's records (Vincent's decision, 2026-12-14):** only after step 1's backup is verified and the new site passes step 5, drop the old Academy's database (students, orders, progress). The backup in `/home/vincent/backups/academy-before-rebuild-*` stays as the only copy of historical transactions, so keep it. Run `docker compose -p ailiteracy-next down -v` from the old checkout, and do it only once rollback is no longer needed, because rollback needs the old database.
7. Merge `rebuild` into `main` and point the auto-deploy script at the new checkout once stable.

Until step 6, the old app's database stays intact and rollback stays possible. After step 6, historical transactions exist only in the backup.

## 3. Rollback (minutes, no data restore)

```bash
cd /home/vincent/apps/learnhyrax
docker compose -p learnhyrax -f docker-compose.yml up -d app          # drop the new router
cd /home/vincent/apps/ailiteracy-next
docker compose -p ailiteracy-next -f docker-compose.yml -f docker-compose.server.yml up -d app   # restore the old router
# re-enable the old cron line
```

Payments made on the new platform before a rollback stay in the new database and remain valid when it returns.

## Current two-track buyers

Because the old site's records are deleted at cutover (step 6), there is no legacy host. Existing students are not migrated. Before step 6, export from the backup any list Vincent wants, for example the emails of buyers whose 3-month access has not ended, so he can contact them or grant them the new course from the admin.

## Scheduled job (live class reminders and recording emails)

The app sends class reminders and "recording available" emails when `POST /api/cron/run` is called with `Authorization: Bearer $CRON_SECRET`. Add this to the server's crontab after cutover. It runs every 10 minutes and only reaches the app on localhost:

```bash
*/10 * * * * . /home/vincent/apps/learnhyrax/.env && curl -fsS -m 120 -X POST -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:3200/api/cron/run > /dev/null
```

`CRON_SECRET` must be at least 24 characters. Without it the endpoint answers 404 and `/api/health` lists the warning `CRON_SECRET_MISSING`. Overlapping runs are safe, because each class is claimed before anyone is emailed.

## Backups after launch

`scripts/ops/backup.sh` writes `/home/vincent/backups/learnhyrax/<UTC timestamp>/` with:

- `database.dump`: `pg_dump -Fc` of the `learnhyrax` database, checked with `pg_restore --list` (the run fails if the dump has no `User` table data)
- `uploads.tar.gz`: every uploaded file (assignments, final projects, lesson resources)
- `commit.txt` and `SHA256SUMS`

A half-written backup never appears under a timestamp name, and backups older than 14 days are removed (`KEEP_DAYS` changes this). Run `mkdir -p /home/vincent/backups/learnhyrax && scripts/ops/backup.sh` once by hand, then add it to the server's crontab for 02:30 WAT. The line below assumes the server clock is UTC; check with `date` and adjust the hour if not.

```bash
30 1 * * * cd /home/vincent/apps/learnhyrax && scripts/ops/backup.sh >> /home/vincent/backups/learnhyrax/backup.log 2>&1
```

The backups sit on the same server, so they protect against mistakes and bad deploys, not against losing the server. Copy them off it now and then, for example `rsync -a hetzner-vincent:/home/vincent/backups/learnhyrax/ ~/Backups/learnhyrax/` from the Mac.

### Restoring

```bash
cd /home/vincent/apps/learnhyrax
scripts/ops/restore.sh /home/vincent/backups/learnhyrax/<timestamp> --yes
```

It checks the checksums, makes a safety backup of the current state in `backups/learnhyrax/before-restore/`, stops the app, restores the database in a single transaction and replaces the uploads, then starts the app again. Without `--yes` it does nothing.

Both scripts were tested on 2026-12-14 against a copy of the test database: back up, change data and files, restore, and confirm the original data and files returned and stray files were removed.
