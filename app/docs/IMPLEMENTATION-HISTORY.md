# Historical implementation notes

Archived 14 October 2026. These notes describe earlier checkpoints, not current service availability. Use `README.md` and `../docs/REAL-APP-READINESS.md` for current status. References here use the original app README paths.

# Stride — learning application

Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, React Hook Form, Zod and Supabase. Production hosting target: Vercel. All 51 reference screens have local interface routes, covering authentication and recovery, onboarding, Dashboard, Courses, study timer/summary, Planner, Community, rankings, profile and settings. Some services and controls remain explicitly unavailable until their backend rules or delivery systems are ready. Desktop fidelity comes first; mobile refinement is deferred.

## Run locally

Requires Node.js 22.13+ and npm. From this directory:

```sh
npm ci
npm run assets:sync
npm run dev
```

The scripts use Webpack because Turbopack could not spawn its local process in this execution environment. Next.js App Router functionality is retained.

Open http://127.0.0.1:3000. The development-only `/dev/foundation` route demonstrates shared tokens, form validation and asset loading. It is unavailable in production. The homepage opens sign up. Use `/preview/sign-up` for the development-only learning flow while Supabase is unavailable. Preview learning choices are stored in this browser; email and password are never persisted, and no account or mail is created. Production returns 404 for preview routes.

## Connect Supabase

Start with [the Somali integration lesson and walkthrough](../docs/SUPABASE-INTEGRATION-SO.md). From the workspace root, `npm run backend:check` checks configuration and Supabase Auth connectivity without writing data. It does not verify database migrations or email delivery.


Copy `.env.example` to `.env.local` and fill in the project URL and **publishable** key from Supabase Dashboard → Project Settings → API. Do not use a service-role/secret key in `NEXT_PUBLIC_*` variables. No credentials are committed or fabricated.

For a fresh hosted project, use the installed CLI to apply the migration files and maintain migration history:

```sh
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npm run db:plan
npm run db:push
npx supabase migration list
```

Set Auth → URL Configuration → Site URL to `http://127.0.0.1:3000` for local development and add `http://127.0.0.1:3000/auth/callback` and `http://localhost:3000/auth/callback` to Redirect URLs. Add the production callback after selecting the domain. The local screen brief currently defers email confirmation: the local config matches it; configure hosted confirmation deliberately before testing signup. If confirmation/recovery emails are enabled, configure SMTP and exercise delivery and expired-link behavior.

Auth infrastructure uses separate browser/server clients and cookie refresh in `proxy.ts`. `/auth/callback` exchanges a PKCE code and allows only same-origin relative destinations. Signup, login and recovery forms are wired to Supabase. Successful login resumes the incomplete setup step or opens Dashboard; email confirmation and recovery exchange a PKCE code. Live account and mail behavior cannot be verified until a Supabase project is connected.

Both signup and login also include **Continue with LinkedIn**, wired to Supabase's LinkedIn (OIDC) provider with PKCE. Configure the LinkedIn app, provider credentials and both callback URLs using [the LinkedIn setup guide](docs/LINKEDIN-AUTH.md). No LinkedIn secret belongs in this app's environment or browser bundle. The development preview explains the connection requirement instead of creating a pretend LinkedIn account.

## Optional full local backend

Install and run Docker first; it is required by the Supabase CLI and is not installed by this project.

```sh
npm run db:start
npm run db:reset
npm run db:types
```

Use the local URL/key displayed by Supabase in `.env.local`. `db:types` writes the type file only after successful generation. The checked-in schema contract includes the current migrations; regenerate after schema changes.

## Database boundaries

- Profiles, courses, study sessions and rest days are private to their owner.
- Auth signup creates an empty learner profile with Africa/Mogadishu as the default timezone.
- Courses and sessions share a composite ownership foreign key.
- Completed session fields can be written only through `complete_session`, which checks ownership, locks rows, prevents over-credit and is idempotent on repeat submission. The learner's timezone determines the completion date.
- `record_rest_day` allows one recorded date per Monday–Sunday week. Streak calculations retain the prior learning rules; scoring/ranking rules still require a feature specification.
- Public circles are discoverable to signed-in learners; posts/resources remain members-only. Private circles cannot be joined by guessing an ID. Owner-generated UUID invite links expire seven days after creation and require sign-in and explicit acceptance. Moderation and email invitation delivery are deferred.
- Both storage buckets are private: `avatars` uses `user_id/filename`; `circle-resources` uses `circle_id/user_id/filename`. Use signed URLs for downloads. Shared avatar visibility is deferred until public-profile work.
- `GET/PATCH /api/profile` verifies the real user; PATCH validates its body and origin. `/api/health` reports application liveness only, not backend connectivity.
- Group plans have member-only persistence. Rankings show labeled examples until scoring rules are specified. Notification preferences can be saved, but delivery is not connected. Email changes, photo upload, direct password changes and account deletion are not implemented.

## Assets and styles

`npm run assets:sync` copies the production SVGs, illustration PNGs and per-screen copy from `../assets`. The 51 entries are indexed at `/assets/screens.json`. Full-screen references and archives remain outside the app bundle. Screens 07, 10–12, 17–21 include reviewed original illustration regions. Community artwork excludes source text and controls; the screen 20 banner crop uses an explicit clip/mask to exclude a tiny source-text fragment at its upper-left edge. Rerun the command if the kit changes.

`app/globals.css` maps reference colors into Tailwind/shadcn tokens; `app/dashboard.css` owns the consolidated screen 07 layout. Primary action orange is darker for readable white labels; `brand` retains the source orange. DM Serif Display and Manrope are downloaded, licensed and bundled locally through next/font/local after glyph comparisons with the design references. Exact original-font identity is unconfirmed because the generated PNGs do not name a typeface. Automatic dark mode is deferred until it has a designed reference.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

Playwright may require `npx playwright install chromium` once. Tests exercise PostgreSQL migrations and RLS with PGlite, including cross-user access, membership, private storage policies and duplicate session completion. PGlite uses small Auth/Storage table contracts; it does not test Supabase's actual Auth service, object upload API, mail, Realtime, PostgREST or concurrent hosted requests. Browser tests cover desktop/mobile rendering, asset availability, validation and explicit unconfigured-backend behavior. Test artifacts are written to `/tmp`.

## Deploy to Vercel

Import the repository, set Root Directory to **app**, and use its Next.js preset. Add the two Supabase environment variables and `APP_URL` for the production origin. Apply migrations to the hosted Supabase project first. `vercel.json` declares install/build commands. Deployment has not been performed as part of stack setup.

The previous Sites/Vinext foundation is preserved under `legacy/sites` and excluded from active checks/deployment.

## Setup verification — 2026-10-08

Dependency installation and Supabase CLI 2.120.0 were verified. TypeScript, ESLint, production build, 22 Node/PostgreSQL tests and 4 Playwright checks passed. Browser preview was inspected at desktop 1280×720 and mobile 390×664 CSS pixels, including form error/success, loaded logo and no horizontal overflow or app console errors. Browser plugin was not available; the project Playwright runner was used. Hosted account flows, actual Storage uploads, Realtime and deployment remain unverified until the Supabase project is connected and hosted services are available.

## First seven screens — implementation status

- Shared logo, illustrated split layout, fields, password reveal, choice cards, action buttons and accessible dialogs use the supplied SVG/PNG assets. Product pages use semantic HTML, not screenshot backgrounds.
- Onboarding saves interests, learning goal, optional daily target and optional first course. Skip to course bypasses the remaining preferences and opens the optional course form; I’ll add a course later opens Dashboard. Back, refresh and custom platform work. The `save_onboarding` RPC locks the profile, enforces sequence and creates the first course once. An absent URL or unit count stays absent.
- Dashboard starts with zero activity. Saved course links open the entered platform URL without awarding credit. Add-course, add-link, daily-target, session planning and manual logging actions work through dialogs; their dedicated screens are the next phase. Community discovery opens its dedicated page; the browser-only preview has explicitly labeled example circles.
- Manual records separate actual minutes from units. The existing provisional score is 10 XP per completed session plus 5 XP per unit; level progression and rankings are deferred. The interface keeps Level 1 in this phase. Streaks count unique study dates and respect recorded rest dates.
- Recovery screens 48–51 now have their dedicated layouts and assets. Terms/Privacy links open explicit development drafts; final policies need review before public registration.
- Fonts now use locally bundled DM Serif Display and Manrope, selected after comparing seven candidates with the original PNG letterforms. No runtime Google Fonts request is needed; exact original-font identity is unconfirmed. Auth/onboarding illustration assets are supplied reconstructions and may differ from the generated screen pixels. Dashboard uses its reviewed original artwork region and reference-based native SVG badges/icons. Auth/onboarding action orange is darker for white-text contrast; Dashboard retains its reference orange with large bold labels.

The hosted Auth, PostgREST, email and Storage services remain unverified because the Supabase project is not ready. No deployment was performed.

Latest verification after local-font integration: TypeScript, ESLint and the production build passed; 25 Node/PostgreSQL tests and 11 browser checks passed. One duplicate mobile matrix case is intentionally skipped because the matrix already covers mobile. All seven screens were visually inspected at the reference's 1536×1024 viewport and responsive widths of 1280, 1024, 768 and 390. See `../docs/FIRST-PHASE-VERIFICATION.md` for fidelity evidence and remaining differences.

## Viewport presentation — 2026-10-09

The requested single-screen presentation is implemented in `app/viewport.css`, replacing the fixed 1024px minimum. Auth and setup forms are centered within the viewport; illustration height, type and spacing adapt to the available space. Dashboard overview rows share the available height. Repeated helpers and unavailable navigation entries are hidden, and mobile community access uses the main navigation instead of duplicated overview cards. On very short phones, the optional onboarding course-link field is deferred to the existing Dashboard add-link action. Essential inputs, validation, Back/Skip and primary actions remain available. Dialogs can scroll when their entry forms or saved lists require it.

Browser checks assert no page scrolling and fully visible primary form actions across all seven screens at 1536×1024, 1280×720, 1024×768, 768×1024, 390×844, 375×667 and 320×568. Empty Dashboard, custom-platform validation, signup validation and missing-backend notices were additionally inspected at desktop and phone sizes.


## Recovery and courses — 2026-10-09

Thirteen designed screens are now implemented: the first seven, My Courses (08), Course details (09), and recovery (48–51). Recovery uses the supplied mailbox, envelope, key and success assets. The small peach accent is anchored at the top right, clear of the logo, following the latest visual correction. Desktop is the current priority; further mobile polish is deferred at the user’s request.

My Courses includes search, platform/status filters, one-card pagination, course details, editing, optional unit totals, and reversible archive/restore. Details show actual manually logged minutes, units and sessions. Planning and logging select the current course. An unset daily target stays unset in the session form. Archiving preserves history; migration `20261009000100_course_archive.sql` adds its column, and the foundation’s existing total-units trigger prevents lowering the total below completed units.

Recovery validates email and matching passwords, supports independent password reveal, and shows invalid/expired-link recovery. Real requests use Supabase PKCE, a short-lived HttpOnly recovery-request cookie for resend, server and UI resend cooldowns, and authenticated password update followed by sign-out. Signup confirmation has separate copy from password recovery. Browser preview never sends email, updates an account password, or stores recovery credentials.

Allow `/auth/callback?method=recovery` as a redirect in Supabase Auth, configure the production origin, apply all seven migrations, and verify mail delivery, expired/used links, resend limits and password update on a disposable hosted test account before launch. PKCE must complete in the browser that requested the link. See [Supabase recovery documentation](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail).

Desktop QA evidence and accepted design differences are recorded in [design-qa.md](../design-qa.md). Hosted Auth/email, PostgREST and deployment are still unverified because Supabase is not connected.

Latest recovery/courses verification: 4 targeted desktop checks passed, covering 24 route/viewport combinations and the recovery/course workflows; 29 Node/PostgreSQL checks, ESLint, TypeScript and production build passed. Source comparisons are saved under `../docs/verification/recovery-courses/`.

## Study sessions — screens 10–12

Open My Courses → View course → Study session. A due planned session also offers Start study session and reuses its existing record. Choose duration and an optional intention, open the saved external course URL, then start. The timer supports pause/resume, editing the intention, early end and automatic end at the target.

A single open draft per preview/account is stored locally with its session ID, elapsed time, running start timestamp and optional reflection. Wall time is recomputed on each tick and after reload; paused time is excluded. Opening another course offers Return to session. Internal navigation resolves an open timer or unsaved summary. Leaving an active timer open lets it keep running. Closed/background tabs also count as timer time until paused, capped at the planned duration; this is not verified learning.

Summary Save session explicitly records elapsed whole minutes (rounded down), planned duration and optional reflection. At least one full minute is required. No completed course units are inferred from timer duration. `complete_session` already supports reflection and idempotent completion; no new migration is needed. Planned sessions are completed in place, and repeat submission cannot add another record or award. Discard removes the draft without removing the pending plan. Plan next session resolves the summary and selects the same course. Browser preview persists locally; hosted auth/database still requires configured Supabase credentials and end-to-end verification.

Desktop verification includes source/implementation comparisons for each state, four viewport sizes without document scrolling, timer drift/pause/refresh, early and automatic end, reflection persistence, save/discard/navigation and planner integration. Evidence lives in `../docs/verification/study/` and `../design-qa.md`.


## Community — screens 17–20

Community → Create a community → Invite friends → Community home now follows the original desktop designs. Search, the eleven field filters and My circles work. Creation captures course/certificate context and starts with the owner as the only member. Communities start private; Manage allows the owner to edit name, description and visibility. Public circles support explicit joining. Discussion/question posts persist across refresh. Example preview circles are clearly labeled and remain read-only.

Community data uses its own `stride-community-v1` browser-preview key, separate from learning records. No example groups, members or activity enter real accounts. Apply `20261010000100_community_journey.sql` after the existing four migrations for program fields, question posts, owner-readable newly created circles and authenticated invite RPCs. The owner can copy a seven-day UUID invite link; recipients sign in and explicitly accept it. Only the name/topic is visible through the invite lookup before membership. Login/signup/LinkedIn preserve valid local invite destinations.

Email address validation is present, but Send invitations reports that delivery is not connected and sends nothing. Local preview cannot create a real shareable invitation. Hosted Supabase Auth/PostgREST and invite redemption still require a connected project and live verification. Post detail/replies, resource creation and group plans belong to the following screens.

**Scrolling:** the single-viewport requirement applies to the approved early authentication/onboarding screens. Community and later pages with substantial content may scroll normally. Community scales by desktop width rather than height, keeps controls readable, and uses document scrolling for long lists/posts. Original desktop source composition is retained at 1536×1024; shorter screens scroll instead of compressing the interface. Mobile polish remains deferred. Source Serif 4 headings, Manrope controls and Source Sans 3 supporting copy are bundled locally. Exact source font identity remains unconfirmed.

Source/implementation pairs are under `../docs/verification/community/`. SQL tests cover ownership, member-only posts and invitation creation/expiry/acceptance. Browser checks cover all four screens at four desktop sizes, create/manage/post persistence, truthful disconnected-service states, safe invite destinations and long-list document scrolling. See `../design-qa.md` for final verification results and visual limits.


## Posts and replies — screens 21–22

From a community you have joined, choose Question or Discussion. The dedicated composer includes a title, details, basic Markdown formatting (bold, italic, lists and safe web links), reference writing tips and the reviewed original drafting illustration. Switching type preserves the fields and adapts the prompt/action. Empty posts and replies cannot submit; Cancel protects unsaved changes. Drafts are not retained across a browser reload.

Published posts open a dedicated thread with private Save/unsave bookmarks, oldest/newest reply order, an empty state and the reply composer. The author can edit the root post through its options menu. Reload preserves saved posts/replies/bookmarks. Repeat submit uses the same UUID until successful to avoid duplicates. Posts do not award study time or XP. Shared public profiles, reply editing and moderation remain later work; other authors currently show a neutral avatar and Member.

Migration `20261010000200_community_posts.sql` adds titles, root-only same-circle replies, immutable thread/author identity and private per-user bookmarks. All six migrations pass the PostgreSQL/RLS test harness. Real routes use Supabase RLS; the development preview stores data only in this browser. Hosted Auth/PostgREST still require the Supabase project before live verification.

Screens 21–22 use the existing Community document-scrolling layout, with width-based scaling and readable controls across four desktop sizes. Long reply threads remain full-height document content. The original source images remain unchanged; screenshot comparisons and the final QA report are in `../docs/verification/posts/` and `../design-qa.md`.


## Shared resources — screens 23–28

Members can share safe web links, formatted notes or private PDF/image/text files (up to 20 MB). The library supports type filters, title/content search and chronological sorting. Notes have author-only editing and private bookmarks. File resources open the actual uploaded file, with a clear error if unavailable. Resource sharing adds no study minutes, units or XP.

Development preview stores resource metadata in `stride-community-v1` and file blobs in IndexedDB `stride-resource-files`; files persist across reload in the same browser. Authenticated routes use the private `circle-resources` bucket, ownership-bound upload paths, member-only RLS and short-lived signed URLs. Apply migration `20261011000100_community_resources.sql` after the preceding six. Uploaded bytes/type are checked through Storage before saving metadata; hosted Storage/Auth verification still needs the user's Supabase project.

Original reference comparisons, desktop captures and measurements are in `../docs/verification/resources/`; see `../design-qa.md`. Capture fixtures are isolated and never inserted into real accounts or the user's browser.

## Rankings, profile and settings — screens 37–47

Rankings have weekly and all-time tabs for global and joined-circle views. Global standings are labeled examples; joined-circle views reflect actual membership and begin empty. No points or positions are awarded until scoring rules are defined. The account sidebar item and avatar open the learner profile; its icon and label match Settings in size. Profile editing saves display name, bio and interests. The profile's recent activity and circle membership use actual learner records.

Settings save the daily goal, weekly target, preferred study days/time, timezone and notification choices. The notification inbox has an honest empty state. Saving a notification choice does not send notifications. Account email is read-only; email updates, photo upload and direct password change explain their unavailable state. Password recovery remains the available password route.

Apply `20261012000100_profile_details.sql` and `20261012000200_learning_preferences.sql` after the earlier migrations. The local PostgreSQL test harness now applies every migration in filename order. Browser preview persists profile and settings in this browser; hosted Supabase behavior still needs connected-project verification. These screens were inspected at 1536×1024 and checked for navigation, saving/reloading preferences and console errors. Mobile refinement remains open.
