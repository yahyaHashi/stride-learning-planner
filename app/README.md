# Stride learning workspace

Next.js App Router, TypeScript and Supabase, with Vercel as the production hosting target. The real app supports Google/email sign-in, onboarding, courses, Planner, study summaries/history, study groups, resources, rankings, profile photos and in-app notifications. Desktop and responsive phone layouts are implemented.

## Run locally

Use Node.js 22.x. From `app/`:

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000. Existing local configuration lives in ignored `.env.local`. On a fresh checkout, copy `.env.example` to `.env.local` and set the Supabase project URL and **publishable** key. Never use a service-role/secret key in a `NEXT_PUBLIC_*` variable.

The root folder also forwards `npm run dev` to this application. Production assets are already present in `public/`; `npm run assets:sync` refreshes them from the workspace asset kit when needed.

## Current backend

The connected development project uses Supabase Auth, PostgreSQL with row-level security, private Storage and a reminder scheduler. Personal learning records belong to their account. Signed-in learners can see community-facing profiles and rankings; group content follows membership rules. Saving actual study minutes is explicit: expired plans earn no credit.

```sh
npm run backend:check
npm test
npm run typecheck
npm run build
```

`backend:check` is read-only and checks Auth reachability, not migrations, mail delivery or all permissions. SQL migrations are in `supabase/migrations/`; use the installed Supabase CLI and review `npm run db:plan` before applying changes to another project. Do not reset the hosted development database.

## Deployment and release

The hosted release candidate is [stride-chi-plum.vercel.app](https://stride-chi-plum.vercel.app). The owner completed Google sign-in there and confirmed Dashboard and the existing Google UX course. Follow [the deployment runbook](docs/DEPLOYMENT.md). Vercel must use `app/` as its project root and Node.js 22.x. A deployable build still requires production environment variables, Supabase callback configuration, Google public-access configuration and a real browser sign-in check.

```sh
npm run release:check
```

This read-only preflight requires a public HTTPS `APP_URL`, an approved `STRIDE_SUPPORT_EMAIL`, and Supabase public configuration. It intentionally fails if the deployment target is localhost or the contact is missing. It does not certify legal review or a successful deployment.

Privacy Policy and Terms version 1.0 are published at `/privacy` and `/terms`, effective 14 October 2026. The owner approved an 18+ audience and operator name Yahye Abdi Hashi. Signup states the age requirement; both auth screens and Settings → Help link the policies. Manual privacy, deletion and moderation handling is documented in [the operator runbook](docs/PRIVACY-OPERATIONS.md). Publication does not claim professional legal review.

## Verification and limits

- [Six-stage readiness and live-check evidence](../docs/REAL-APP-READINESS.md)
- [Google OAuth setup and verification](docs/GOOGLE-AUTH.md)
- [Supabase integration lesson, Af-Soomaali](../docs/SUPABASE-INTEGRATION-SO.md)
- [Historical implementation checkpoints](docs/IMPLEMENTATION-HISTORY.md) — older availability claims are superseded by readiness notes.

In-app notifications work; email/push study reminders do not. Self-service account deletion/export and direct account email/password changes are not available; password recovery is implemented. The owner reports Google Audience is In production; a genuinely new-account signup on the hosted URL remains to be checked. Actual phone Safari/Android checks and a two-device invitation journey remain to be exercised on the hosted URL.

Development-only `/preview/*` flows use isolated local fixtures and never create real accounts or earned progress. `/preview/*` and `/dev/foundation` return 404 in normal production builds. GitHub Actions sets `STRIDE_E2E_ROUTES=1` only for its disposable test build so browser checks can run against `next start`; do not deploy that build. Browser checks use `npm run test:e2e`; Playwright supports desktop and phone Chromium projects. `/api/health` reports application liveness only.

Profile photo selection opens a crop/zoom editor before Save photo uploads it. See the readiness document for verification; no extra database migration or image-editor dependency is required.
