# Environment variables

Values live in the server's `.env` next to the Compose files. Templates: `.env.example` (local) and `.env.production.example` (server). Never commit real values.

| Variable | Required | Purpose |
| --- | --- | --- |
| `APP_ENV` | yes | `staging` or `production` |
| `APP_HOST` | yes | Host Traefik routes to the app: `staging.learn.hyrax.ng`, later `learn.hyrax.ng` |
| `NEXTAUTH_URL` | yes | Public base URL with `https://`; used in emails and Paystack callbacks |
| `APP_PORT` | no | Host port bound to 127.0.0.1 (default 3200) |
| `POSTGRES_PASSWORD` | yes | Password for the new `learnhyrax` database |
| `AUTH_SECRET` | yes | 32+ random bytes; signs session cookies. Different per environment |
| `CRON_SECRET` | Phase 5 | Protects the scheduled reminder endpoint |
| `INTEGRATION_MODE` | yes | `live` on servers. `mock` prints emails to the log (local only) |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | no | Existing Google OAuth client. Add `https://<APP_HOST>/api/auth/callback/google` as an authorised redirect URI |
| `RECAPTCHA_SITE_KEY`, `RECAPTCHA_SECRET_KEY` | no | Existing reCAPTCHA v2 keys; add the host to the key's domains |
| `RESEND_API_KEY` | yes | Existing Resend key |
| `EMAIL_FROM` | yes | Sender, e.g. `Learn Hyrax <noreply@updates.hyrax.ng>` (domain already verified in Resend) |
| `SUPPORT_EMAIL` | yes | Reply-to address and default support contact |
| `PAYSTACK_SECRET_KEY` | yes | Staging: **test** key `sk_test_…`. Production: the existing **live** key. Also verifies webhook signatures |
| `PAYSTACK_PUBLIC_KEY` | no | Paystack public key (not needed for redirect checkout) |
| `UPLOAD_DIR` | yes | Set by Compose to `/data/uploads` on the `uploads` volume |
| `UPLOAD_MAX_MB` | no | Largest upload allowed (default 10) |
| `ADMIN_BOOTSTRAP_EMAIL` | no | The seed promotes this confirmed account to admin |
| `OLD_HOST` | no | Old domain redirected to `APP_HOST` in production (default `ailiteracy.ng`) |

Removed from the old app: `DEEPSEEK_*`, `AI_PERSONALIZATION_ENABLED`, `VAPID_*`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `NEXT_PUBLIC_POSTHOG_*`, `ADMIN_TRIGGER_SECRET`, `SEED_PASSWORD`, `STRIPE_*`, `ALLOW_MOCK_CHECKOUT`, `FREE_ENROLLMENT_ENABLED`, `SHOW_DEMO_CREDENTIALS`, `ADMIN_PREVIEW_ENABLED`, `PAYSTACK_USD_ENABLED`, `LEGACY_HOST`.

## Settings managed in the admin dashboard (not env)

Course price, discounts, Telegram invitation link and message, instructor profile, certificate signatory, live class defaults, email templates and notification switches, support email, refund policy text and site announcement.
