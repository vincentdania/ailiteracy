# Learn Hyrax architecture

Learn Hyrax runs one flagship course, the **Personal AI Agents Masterclass**. It is a single Next.js application with a PostgreSQL database, deployed with Docker Compose on the existing Hetzner server behind Coolify's Traefik.

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| App | Next.js 15 App Router, React 19, TypeScript | Server-rendered pages and server actions; one deployable unit |
| Data | PostgreSQL 16 + Prisma 6 | Relational model with migrations, constraints and indexes |
| Cache | Redis 7 | Rate limits (falls back to memory when unset) |
| Auth | Auth.js v5: email + password (bcrypt, cost 12), Google | Already configured on the live site |
| Payments | Paystack (NGN) | The existing gateway, kept as is |
| Email | Resend | The existing provider |
| Files | Private Docker volume at `UPLOAD_DIR` | Cheapest option; served only through authorised routes |
| UI | Tailwind CSS 4, Fraunces + Public Sans, lucide icons | Hyrax design rules in `AGENTS.md` |

## Source layout

```
prisma/schema.prisma          the whole data model
prisma/migrations/            SQL migrations (fresh baseline 20261214000000_init)
prisma/seed.ts                creates the course and four weeks; safe to re-run
src/app/(public)/             marketing site
src/app/(auth)/               sign-up, sign-in, email confirmation, password reset
src/app/(student)/            signed-in student area
src/app/admin/                staff area (admins and instructors)
src/app/actions/              server actions; every one re-checks the user
src/lib/auth.ts               Auth.js configuration and session checks
src/lib/guards.ts             requireUser / requirePermission / assertPermission
src/lib/permissions.ts        role → permission map
src/lib/settings.ts           admin-editable settings with schemas and defaults
src/lib/email/                templates, rendering and the email outbox
src/components/ui/            design-system primitives
src/components/layout/        public, student and admin shells
```

## Security model

- **Sessions** are signed JWT cookies. On every request the `jwt` callback re-reads the user row: a suspended account, a deleted account or a changed `sessionVersion` ends the session immediately. Password changes, password resets, role changes and suspensions bump `sessionVersion`.
- **Authorisation** is enforced on the server in every page (`requireUser`, `requirePermission`) and every action (`assertPermission`). Middleware only redirects signed-out visitors early. Staff URLs return 404 to students.
- **Roles:** Student, Instructor (reviews work, runs live classes, answers feedback), Admin (everything, including payments, pricing, settings and roles). Admins cannot change their own role or suspend themselves, and an admin must be demoted before suspension.
- **Accounts:** email confirmation is required before password sign-in. Confirmation and reset links are random 256-bit tokens stored only as SHA-256 hashes, valid for 1 hour, single use (claimed atomically), and older links are revoked when a new one is sent. Sign-in, sign-up, reset and resend are rate limited. Unknown emails get the same responses and timing as known ones.
- **Audit log:** role changes, suspensions, reinstatements and password changes are recorded with actor, target and IP. Later phases add content, pricing, payment and certificate actions.
- **Money** is stored as integer kobo with database check constraints (`amountKobo = listPriceKobo - discountKobo`, non-negative prices, valid discounts).
- **Secrets** live only in the server `.env`. `/api/health` refuses to report healthy in production until required settings are present.

## Payments (Phase 3)

The Paystack flow keeps the live site's proven design: our server creates a PENDING order with a unique reference, the browser is sent to Paystack, and access is granted only by the signed webhook (`x-paystack-signature`, HMAC-SHA512 with the secret key) followed by a server-to-server `transaction/verify` call that must match the order's reference, amount and currency. A conditional `PENDING → SUCCESS` update makes duplicate and concurrent webhooks harmless. The callback page only shows status. The URLs stay `/api/webhooks/paystack` and `/api/payments/paystack/callback`, so the Paystack dashboard needs no change at cutover.

## Data model summary

- People: `User`, `EmailVerificationToken`, `PasswordResetToken`, `AuditLog`
- Content: `Course → Module (weekNumber 1–4) → Lesson`, `Resource`
- Assessment: `Quiz → QuizQuestion → QuizOption`, `QuizAttempt`, `QuizRetakeGrant`, `Assignment (PRACTICAL | FINAL_PROJECT) → Submission → SubmissionFile`
- Learning: `Enrollment` (lifetime access, one per student and course), `LessonProgress`
- Commerce: `Order`, `PaymentEvent`, `Discount`
- Live learning: `LiveClass`, `Suggestion`, `SuggestionVote`
- Certificates: `Certificate` (public ID plus snapshot of name, course and signatory)
- Platform: `Setting`, `EmailTemplate`, `EmailMessage` (outbox and log), `FileUpload`

All times are stored in UTC and shown in Africa/Lagos (WAT, UTC+1, no daylight saving).
