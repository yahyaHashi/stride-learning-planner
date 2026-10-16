# Stride deployment runbook

Prepared 14 October 2026. Hosting target: Vercel, with the existing Supabase development project. The first production deployment is live at **https://stride-chi-plum.vercel.app** in `yahyahashis-projects/stride` (Hobby). Project ID: `prj_HyaFPf9WeNRwAx572LLZ4DqZv5pB`. The owner authenticated Vercel CLI and approved `yahyeabdihashi189@gmail.com` as the public support/privacy contact. This is a hosted release candidate; the owner confirmed production Google sign-in and the existing course; the owner now reports Google Audience **In production**. Privacy Policy and Terms version 1.0 are published, with the owner-approved 18+ eligibility and operator identity. Fresh-account hosted signup remains to be verified.

## 1. Build and environment

- Use Node.js **22.x**, framework **Next.js**, project root **app/**. For CLI deployment, run from this `app/` directory; do not upload the workspace root, design references or legacy scaffold.
- Install with `npm ci`; build with `npm run build`. `vercel.json` records these settings. This app needs server rendering, API routes and cookies; do not use static export.
- Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to Vercel's Production environment before building. These two values are intended for browser use. Never add the Google client secret, database password or Supabase service-role/secret key to public variables.
- Set `APP_URL` to the chosen stable HTTPS origin and `STRIDE_SUPPORT_EMAIL` to the owner-approved public contact. `APP_URL` is used by the release checker; Auth routes derive callbacks from the incoming request origin and retain same-origin mutation checks.
- `.env.local` is ignored by Git and Vercel. Configure environment values through the Vercel dashboard or secure CLI input; never paste them into chat or command arguments. Rebuild after changes to public environment variables.

Run TypeScript, relevant browser checks and `npm run build`. With production values available to the local environment, run `npm run release:check`. That command is read-only and does not certify hosted settings, legal approval or real sign-in.

## 2. Link the intended Vercel account

CLI checked for this setup: `npx --yes vercel@64.0.2`. First inspect `--help` for any command before use.

1. Run `vercel login` and let the owner complete the browser/device login.
2. Run `vercel whoami` and verify the intended account/team.
3. From `app/`, link/create the Stride project in that account. Inspect the returned project and root directory before deployment. Keep `.vercel/` untracked.
4. Configure production environment variables. Make a preview deployment for inspection; do not treat its generated URL as a finalized production callback.
5. After environment, policies and authentication settings are reviewed, deploy to Production. Record the real URL and deployment ID here. Do not use an unclaimed temporary deployment for the app's real accounts.

The project has a private GitHub repository at `yahyaHashi/stride-learning-planner`. GitHub Actions verifies pushes, while the current Vercel project still uses the CLI upload flow. If Vercel Git integration is enabled later, set its repository root to `app/`; GitHub Actions succeeding does not deploy the app. Keep `.env.local`, reference archives and tool state out of both Git and deployments.

## 3. Supabase redirect configuration

For the chosen stable origin `https://YOUR-HOST`, set **Authentication → URL Configuration → Site URL** to that origin. Add these exact callback entries:

```text
https://YOUR-HOST/auth/callback
https://YOUR-HOST/auth/callback?method=google
https://YOUR-HOST/auth/callback?method=recovery
```

Invitation sign-in/signup includes a validated relative `next=/invite/UUID`. Supabase's redirect matcher must also allow that query variant on the **same selected host**, for example:

```text
https://YOUR-HOST/auth/callback?method=google&next=**
https://YOUR-HOST/auth/callback?next=**
```

Review matching in the live provider and verify the invite journey; keep the wildcard confined to this query, not an arbitrary production host/path. Preserve local callback entries for development. Do not allow all `*.vercel.app` deployments against the real database.

These dashboard settings are independent of `.env.local` and Vercel. See [Supabase redirect guidance](https://supabase.com/docs/guides/auth/redirect-urls).

## 4. Google access

The existing OAuth callback at Google remains the Supabase callback:

```text
https://ptotwaxizoqsnoayffoj.supabase.co/auth/v1/callback
```

Before broad public access, review production versus development project separation, Branding, authorized domains/origins and Audience. Google's production guidance calls for separate testing and production projects and a descriptive public homepage on a verified domain; the existing Stride client was configured for local testing. Publish the reviewed homepage, privacy and terms URLs as required. An External app left in Testing is not proof that arbitrary new Google users can sign in. Confirm the configured scopes are only `openid profile email`, review Google's current production/verification requirements, and verify a fresh account outside the test list after the intended public rollout. Do not promise immediate brand verification or change scopes without need.

Google secrets remain in Supabase provider settings. See [the app's Google guide](GOOGLE-AUTH.md) and [Google production guidance](https://support.google.com/cloud/answer/13461325).

## 5. Policies and honest release scope

`/privacy` and `/terms` publish version 1.0, effective 14 October 2026. They are accessible without sign-in and linked from both auth screens and Settings → Help. The owner approved adults aged 18+ and Yahye Abdi Hashi as operator, with the approved support email. The pages explain actual visibility, providers, storage, retention, manual copy/deletion requests, moderation and updates. The corresponding [manual operations runbook](PRIVACY-OPERATIONS.md) records the process and its limits. There is no DOB collection or verified age check. These documents have not undergone professional legal review.

Do not promise email/push study reminders, automatic Coursera completion sync, self-service account deletion/export or untested mail delivery. In-app notifications and manually saved learning records are implemented. Root metadata and robots currently discourage search indexing of this account workspace; this is not a substitute for authentication/RLS.

## 6. Live acceptance checks

Use the stable production origin in all checks:

- Confirm HTTPS, production identity, assets, no error overlays and no horizontal overflow on desktop, iPhone Safari and Android Chrome. Test the on-screen keyboard and bottom navigation.
- `/api/health` must return 200, but this proves app liveness only. Unauthenticated `/api/profile` and notification requests must remain unauthorized. Preview routes and `/dev/foundation` must return 404 in the production build.
- Complete Google sign-in in the browser, refresh, navigate to courses, then logout and confirm private routes require login. Test a genuinely new account's onboarding and separation from existing account data.
- If email signup/recovery will be offered publicly, verify actual delivery and callback completion with the configured mail provider, including expired/used links. Supabase's default mail service limits must be considered; no production SMTP is currently claimed. See the recovery acceptance steps below.
- Share a real group invite across two devices/accounts, explicitly join, verify group access and private-course isolation. Do not add fake members/progress to real accounts.
- Schedule an actual future session and observe its in-app reminder. Do not log study completion unless study actually occurred.

Record results, provider configuration date, deployment ID and open limitations in `../../docs/REAL-APP-READINESS.md`. Stage 6 stays incomplete until the required live checks and owner inputs are resolved.

Google production reference: [OAuth policy compliance](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance).

### Password recovery acceptance — 16 October 2026

The current flow is `/forgot-password` → `/check-email` → emailed Supabase PKCE link → `/auth/callback?method=recovery` → `/reset-password` → `/password-updated` → login.

- Open the email link in the same browser that requested it; PKCE requires its verifier cookie. A different browser or expired/used link offers a new-link action.
- Callback, reset page and reset mutation require a verified `recovery` authentication-method claim for the authenticated account/session, less than 15 minutes old. OAuth/password login alone cannot authorize this recovery endpoint. Refreshing a token does not extend the recovery timestamp.
- Matching passwords of 8–128 characters are required. Reusing the existing password receives a retryable message. Successful reset requests global sign-out and clears the pending-recovery cookie; existing access JWTs can remain valid until their expiry under Supabase session semantics.
- Same-email repeat/resend requests are held for 60 seconds in the current browser, in addition to Supabase rate limits. This browser cookie is not a substitute for provider-wide abuse controls. The pending email cookie is HttpOnly, SameSite=Lax, scoped to `/api/auth`, HTTPS-only in production, and expires after 10 minutes. Responses are private/no-store; browser localStorage does not store recovery credentials.
- Automated coverage uses an isolated in-memory Auth fixture through the real SDK/route handlers: `npx playwright test --config playwright.recovery.config.ts`. It never sends mail or accesses hosted learner data. Do not run it while another app dev server occupies port 3000.

**Hosted owner acceptance:** on 16 October 2026 the owner confirmed that the email arrived and reset worked. For future acceptance runs, request a link for an owned email/password account, confirm inbox delivery, open the link in the same browser, choose a new Stride password privately, then verify the new password logs in and the old one fails. The owner's report did not separately confirm the old-password rejection check. This does not change a Google account password. Do not share passwords, codes or recovery URLs in chat.

Public email delivery remains a launch gate. [Supabase's default SMTP](https://supabase.com/docs/guides/auth/auth-smtp) is intended for testing, restricted to project-team addresses and currently limited to two messages/hour. A custom SMTP provider is needed for general user delivery; no provider/domain purchase or SMTP setup has been performed in this task.

Recovery release: `dpl_29yVSCGWjrWfoCf2PiRHzpc8Xx2D` (READY), `https://stride-1b98l9d2g-yahyahashis-projects.vercel.app`, stable alias `https://stride-chi-plum.vercel.app`. Owner inbox/reset acceptance was subsequently confirmed; this does not establish public email deliverability.

Mismatch feedback UI follow-up: `dpl_FCnx6gLHcCHQJLxsvvio9EzYX7SW` (READY), `https://stride-lpgh7255o-yahyahashis-projects.vercel.app`, same stable alias. Replaced overlapping absolute-positioned feedback with readable flow spacing, hid irrelevant new-link navigation for mismatch, and refined field focus/error states. Ten recovery browser checks passed; the final focus-color adjustment passed two responsive checks again. No Auth configuration, database schema or real account credentials were changed.

Image quality follow-up: `dpl_DKYoCKonfL3HvCGJeGM6N7U2tvgV` (READY), `https://stride-jfbuqv46m-yahyahashis-projects.vercel.app`, same stable alias. Recovery state/accent artwork now uses native SVG and buttons use CSS surfaces. Low-resolution screenshot crops across Dashboard, Study and Community were replaced with available larger source artwork, retaining aspect ratios. Seventy local route/viewport states were inspected; thirteen regression cases passed with one intentional duplicate-project skip. Live public recovery screens were verified at desktop DPR2/phone DPR3 with correct assets and no runtime errors/overflow. No real account data was changed.

Sources: [Vercel Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [environment variables](https://vercel.com/docs/environment-variables), [Supabase redirects](https://supabase.com/docs/guides/auth/redirect-urls).


## Current deployment record

Stable origin: https://stride-chi-plum.vercel.app. Latest verified release: `dpl_4R3v8awzHsV3Mhbc71Pefztw2zLE` (16 October 2026) (production READY). Node 22.x and Next.js are set in the Vercel project as well as repository config. The owner reported saving the Supabase Site URL/redirects. The HTTPS native handoff, Secure PKCE cookie attributes, signed-out protection and live legal/support pages were checked. The owner confirmed Google consent → Dashboard and the existing Google UX course on this host. The owner subsequently checked Google Audience and reported **In production**. A genuinely new-account hosted signup remains unverified; the version 1.0 policies are now published. See the readiness document for exact evidence and remaining launch work.


On 15 October, the owner reported mobile Google sign-in working after the URL configuration correction. A new cookie-preserving anonymous OAuth cancellation confirmed return to the public app callback instead of 127.0.0.1. The latest release also adds profile-photo crop/zoom before the existing authenticated upload. See readiness evidence for tests and remaining checks.

The latest release additionally opens the existing saved profile photo for crop/zoom from the avatar hover/focus/touch Edit control, on both own-profile views. Existing authenticated Storage access is unchanged.

My Courses now uses the approved softer sans-serif/navy/lilac treatment, scoped to the library listing. Course details and account behavior are unchanged. Published 15 October 2026 as `dpl_B3nTkJYGZtp3bXswPfL916bcv4Cv` (READY); see readiness evidence for layout and flow checks.

Session details now use natural document scrolling and more room between session actions, course links and metadata. Published 15 October 2026 as `dpl_3uGuNsdKJjqM3us88BMSJG1unBm2` (READY).

Session details now have an always-visible Radix Scroll Area rail for dragging, wheel, keyboard and touch scrolling, with the previous content spacing preserved. Published 15 October 2026 as `dpl_4BRVqBb6KCGk7ioug3vUyShiGk82` (READY).

The persistent session scrollbar was moved to the session card’s own right edge, with the header and supporting column outside its viewport. Published as `dpl_8KrT1FJPfjsMThzxcQtyPAgzBpFa` (READY), 15 October 2026.

Open Sans now supplies heading and UI typography throughout the app, with a locally hosted variable file and license. The logo keeps its wordmark face. Font-related wrapping and dashboard content flow were corrected. Published 15 October 2026 as `dpl_67LXJUmh5GHTJakjL8MS6vmaGWyy` (READY).

Learning integration groundwork published 15 October 2026 as `dpl_Xg8eaYjetBx2HxMn1c21oxX2rZj7` (READY), immutable URL `https://stride-tff5d6dkx-yahyahashis-projects.vercel.app`. Settings → Learning platforms explains manual progress and provider access requirements. Owner-private module evidence, server-only ingestion and idempotent +5/-5 XP events are deployed in Supabase; no external connector or ranking migration is active. See [the contract](LEARNING-INTEGRATION-CONTRACT.md) and root readiness record for exact checks and access dependencies.

Shared XP rules and live rankings published 15 October 2026 as `dpl_FaRF41n3vGcQ5kf21ANsfkp6ktHq` (READY). Privacy/Terms version 1.1, optional participation, peer Helpful controls, private award audit and server-side period/group/field scoring are included. Existing learning history is retained; new rankings start at the rule activation. Module synchronization still depends on approved provider access. Exact tests and the subsequent resolution of the broader reference-test failures are recorded in the root readiness document.

Study/reference UI follow-up published 15 October 2026 as `dpl_DczvrjeYsC8LamL7vSAmCPa3PZ1m` (READY), immutable URL `https://stride-p58kjgdug-yahyahashis-projects.vercel.app`, stable alias unchanged. Study side-column typography/artwork now fit Open Sans and mobile summary notes have content-driven height. All five previously failing reference checks passed in the final focused run (one intentional duplicate skip). TypeScript, targeted ESLint and local/Vercel production builds passed. Stable health/login and shipped CSS verified; private study redirects signed-out visitors and preview remains 404. See root readiness follow-up for exact browser coverage.


Security review release: `dpl_4R3v8awzHsV3Mhbc71Pefztw2zLE` (**READY**), 16 October 2026, immutable `https://stride-izug2tfrq-yahyahashis-projects.vercel.app`, stable alias unchanged. Compatible production dependency fixes, baseline security headers and hosted migration `20261016150526_security_function_boundaries` are included. All 23 public tables use RLS and eleven privileged RPC implementations are private behind authenticated invoker wrappers. Final 91 Node/PostgreSQL tests, eight serial auth/recovery browser checks, TypeScript, targeted ESLint and builds passed. Live health/login, private API denial/no-store, production route protection, headers and Google PKCE handoff passed. Free-plan leaked-password protection and one unpatched development-tool advisory remain documented in [SECURITY-REVIEW.md](SECURITY-REVIEW.md). No production learner records changed; Git backup is next.
