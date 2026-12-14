# Deploying the rebuild: pre-launch check, cutover and rollback

The old Academy keeps running untouched at `/home/vincent/apps/ailiteracy-next` (Compose project `ailiteracy-next`) until cutover. Its cron job auto-deploys `main` every 5 minutes, so **the rebuild lives on the `rebuild` branch and must not be merged into `main` before cutover**.

## 1. Private pre-launch check (no staging site)

Vincent decided on 2026-12-14 not to run a public staging site. Instead, the new app is started on the server **without a public route** and checked through an SSH tunnel before cutover. The base `docker-compose.yml` listens only on `127.0.0.1:3200`, so nobody outside the server can reach it.

```bash
ssh hetzner-vincent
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

## 2. Cutover (needs Vincent's go-ahead)

Do this at a quiet time. Expected downtime: about one minute.

1. **Back up the old app** and verify the dump:
   ```bash
   cd /home/vincent/apps/ailiteracy-next
   TS=$(date -u +%Y%m%dT%H%M%SZ); B=/home/vincent/backups/academy-before-rebuild-$TS; mkdir -p $B
   docker compose -p ailiteracy-next exec -T db pg_dump -U ailiteracy -d ailiteracy -Fc > $B/database.dump
   pg_restore --list $B/database.dump > /dev/null && sha256sum $B/database.dump > $B/SHA256SUMS
   cp .env $B/old.env && chmod 600 $B/old.env
   git rev-parse HEAD > $B/old-commit.txt
   ```
2. **Stop the old auto-deploy:** comment out the `academy-deploy.sh` line with `crontab -e`.
3. **Prepare production:** the checkout from step 1 is already running privately. Make sure `.env` has `APP_HOST=learn.hyrax.ng`, `NEXTAUTH_URL=https://learn.hyrax.ng` and the **existing live** Paystack, Resend, Google and reCAPTCHA values copied from the old `.env`.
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

Nightly: `pg_dump -Fc` of the `learnhyrax` database and a tar of the `uploads` volume to `/home/vincent/backups/learnhyrax/`, keeping 14 days. The script and cron line arrive with Phase 7.
