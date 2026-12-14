# Learn Hyrax

The platform behind [learn.hyrax.ng](https://learn.hyrax.ng): one flagship course, the **Personal AI Agents Masterclass**. Students pay ₦20,000 once through Paystack and learn to deploy, personalise and put Hermes Agent to work, following a recommended four-week pathway at their own pace.

> This is the `rebuild` branch. Production still runs the previous Academy from `main` until cutover. See [deployment](docs/rebuild/DEPLOYMENT.md).

- [Architecture](docs/rebuild/ARCHITECTURE.md)
- [Environment variables](docs/rebuild/ENVIRONMENT.md)
- [Pre-launch check, cutover and rollback](docs/rebuild/DEPLOYMENT.md)
- [Design rules](AGENTS.md)

## Local development

Needs Node 22, pnpm, PostgreSQL 16 and (optionally) Redis.

```bash
cp .env.example .env        # INTEGRATION_MODE=mock prints emails to the console
pnpm install
pnpm prisma migrate deploy
pnpm db:seed
pnpm dev
```

To make yourself admin locally, sign up, open the confirmation link shown on screen, set `ADMIN_BOOTSTRAP_EMAIL` to your address and run `pnpm db:seed` again.

## Checks

```bash
pnpm lint && pnpm typecheck
pnpm test                                    # unit tests
TEST_DATABASE_URL=postgresql://…/learnhyrax_test pnpm test   # plus integration tests (the database is emptied)
pnpm build
# Browser tests on phone and desktop sizes, against a running `pnpm start` that uses E2E_DATABASE_URL.
# Payments go to a local mock Paystack (started by Playwright), so start the app with
# PAYSTACK_API_BASE=http://127.0.0.1:4010 PAYSTACK_SECRET_KEY=sk_test_e2e_mock INTEGRATION_MODE=mock.
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 E2E_DATABASE_URL=postgresql://…/learnhyrax_e2e pnpm test:e2e
```

The browser tests include an accessibility scan (axe, WCAG 2.1 AA) of public, student and admin pages that fails on serious or critical problems.

## Operations

`scripts/ops/backup.sh`, `scripts/ops/restore.sh` and `scripts/ops/preflight.sh` back up, restore and check the production server. See [docs/rebuild/DEPLOYMENT.md](docs/rebuild/DEPLOYMENT.md).
