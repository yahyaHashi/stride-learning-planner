# Stride hosted Supabase verification

Date: 13 October 2026 (Africa/Mogadishu).

## Connected project

- Organization: TheTriers (Free).
- Project: Stride Development.
- Reference: ptotwaxizoqsnoayffoj.
- Region: eu-west-2 (London).
- API URL: https://ptotwaxizoqsnoayffoj.supabase.co
- [Project dashboard](https://supabase.com/dashboard/project/ptotwaxizoqsnoayffoj).
- Publishable key saved only in ignored app/.env.local; no secret/service-role key used.

## Confirmed

- 17 migrations applied through the Supabase plugin, in dependency order.
- Local migration filenames match the hosted migration versions so later CLI pushes do not replay setup.
- TypeScript types generated from the actual hosted schema. Application loaders validate narrowed profile preferences/community data at the read boundary.
- All 15 public application tables have RLS enabled.
- Auth settings endpoint accepts the publishable key; email confirmation is enabled.
- Site URL: http://127.0.0.1:3000. Callback allowlist contains exact 127.0.0.1 and localhost /auth/callback URLs.
- Hosted transaction test: an authenticated test identity can write its own course and bio; another identity cannot read those private rows; the public profile RPC returns only the intended public profile fields.
- Transaction rolled back: no QA users or courses persisted. This SQL test checks database behavior; it does not exercise Supabase Auth sign-in/session issuance.
- Local PostgreSQL suite: 37 tests passed after fixing profile update column permissions.
- Real confirmation email received in the corrected Gmail mailbox. Hosted Auth now contains one confirmed account with a recorded sign-in; the authenticated `/account/edit` page renders in Firefox. Logout/session refresh and the full course journey still need separate checks.
- Profile-photo upload is now implemented at `/api/profile/photo`: authenticated, same-origin POST, bounded multipart body, JPG/PNG/WebP signatures, maximum 5 MB. The API derives the Storage path from the verified session, never from a caller-supplied user ID.
- Hosted `avatars` bucket verified private with a 5 MB limit and owner-only SELECT/INSERT/UPDATE/DELETE policies. Existing policies suffice; no new grants or public access were added.
- Three photo validation/body-limit tests and four desktop profile/API tests passed. Typecheck passed; lint has zero errors and one existing unused-variable warning in `scripts/capture-management.mjs`. Browser plugin is not available; repository Playwright was used for isolated automated checks, and native Firefox for the real authenticated UI.
- User uploaded a real PNG (298,057 bytes). Storage metadata confirms one saved avatar. Native Firefox refresh of `/account` displays that photo in the profile and sidebar, and retains the saved name/bio/interests. Photo replacement remains to be exercised. The user selected and uploaded the personal photo.

## Security advisor review

The advisor reports warnings for 10 authenticated SECURITY DEFINER RPCs, not missing-RLS errors. They deliberately support onboarding, session completion, group membership/invites, member directory and public profile reads. These functions are unavailable to anonymous callers and have identity, ownership or membership checks appropriate to their operation. The SQL suite tests unauthorized calls and access isolation.

[Advisor explanation and remediation](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable). Moving privileged implementation into private functions with invoker wrappers is a possible later hardening step; changing to invoker blindly would break operations whose underlying direct writes are intentionally forbidden.

## Learning journey checks — 13 October 2026

- 52 local database/learning/planner/timer tests passed.
- Six desktop journey tests passed: course creation/platform filtering, schedule/edit/cancel/refresh, invalid plan protection, repeats, timer pause/resume/save, and continuing from a due session to the next plan.
- The configured-backend route-guard test also passed. Removed its outdated expectation that signup always fails without configuration; it now checks an unsigned course mutation and foreign-origin rejection without sending signup emails.
- Hosted rollback transaction passed under the confirmed user's authenticated database role: create course, plan a session with zero earned progress, edit plan, complete once, retry with different minutes without duplicate credit, timezone-based completion date, archive and restore without losing history. Every QA write was rolled back. This validates hosted database rules, not an authenticated browser timer save.
- Read the user's current Coursera course directly from native Firefox: **Start the UX Design Process: Empathize, Define, and Ideate**, Google, four modules. Added it through the authenticated Stride form with the observed Coursera module-1 link and edited the total to four units (one unit per completed module). The live database confirms persistence, and the real course page survives refresh with zero sessions.
- User chose tonight, 13 October, 8:00–9:00 PM Africa/Mogadishu. Saved one 60-minute plan through the authenticated UI for Module 1. Hosted query confirms `scheduled_at = 2026-10-13 17:00:00+00`, local start 20:00 and end 21:00, with no completion, actual minutes or units awarded. No completed session or XP has been fabricated or imported from Coursera.
- Fixed timer completion to accept optional completed units (default 0 for older drafts/clients). The summary saves units, actual minutes and reflection on the same session, using the existing idempotent RPC. Preview applies the same course-total cap. Invalid fractional/negative counts cannot erase the timer draft. The combined save/reload/over-credit test passed, along with timer regression and four-desktop-viewport checks; TypeScript and lint passed (existing script warning only).
- Summary preview with test data: `docs/verification/learning/timer-units.png`. It is not a real completed session.
- Fixed quick-plan datetime conversion to use the profile timezone (matching the full Planner), instead of the browser/device timezone. The targeted browser regression and typecheck passed.

## Remaining real-account checks

- Logout, repeat login and session refresh; initial confirmation/sign-in are observed above.
- Repeat-login persistence; real course creation/edit/refresh and planner save/display are verified above.
- A real timer session completion after actual study, including saved minutes and units. Automated preview and hosted rollback checks pass; no real completion has been claimed.
- Two real accounts joining groups, reading shared posts/resources and viewing saved profiles.
- Password recovery email and redirect handling.
- Shared resource file uploads; owner avatar upload/download is verified above.

Email configuration and database tests do not prove email delivery or the complete account journey. In-app notifications were added in stage 4; no deployment, SMTP setup, email/push reminders or scoring rules were added.

## Real-app stage 4 — 14 October 2026

- Applied `20261014182705_notifications_core.sql`, `20261014182828_notifications_scheduler.sql`, and `20261014184014_weekly_recap_copy.sql` to the hosted Stride Development project. Local filenames match hosted migration versions. `public.notifications` has RLS, owner-only reads, and a read-time-only client update grant; clients cannot insert notifications. Private database functions create reply, group and due-session updates. The `stride-due-notifications` pg_cron job is active every minute; the three most recent checked runs succeeded.
- A hosted rollback transaction created a future personal session for an existing account, called the scheduler twice, asserted exactly one reminder, and checked that a different authenticated account could not read it while the owner could. A second rollback transaction verified the Monday weekly recap for one completed session and correct singular copy. Separate queries confirmed both QA reminder counts returned to zero after rollback. The local database suite tests the same behavior plus group/reply recipients and opt-outs.
- Application verification: 69/69 Node tests, TypeScript typecheck, targeted ESLint and production build passed. Unauthenticated `/api/notifications` GET returned 401; a foreign-origin PATCH returned 403. Development preview inbox and settings rendered at desktop and mobile widths with no horizontal overflow; default in-app toggles were ON/ON/ON/OFF. Preview contains no generated notifications.
- The inbox and unread bell use authenticated routes; notifications persist while the page is closed and appear on the next visit. Email, push and system notifications are not configured. The hosted advisor has no new notification RLS findings; existing SECURITY DEFINER RPC and leaked-password-protection warnings remain documented above.

## Real-app stage 1 — 14 October 2026

- The user confirmed they did not study the 13 October planned session. A hosted read confirmed planned_minutes=60, actual_minutes=0, completed_units=0 and completed_at=null. Its saved end instant is in the past; expiration is computed without a database write or any awarded XP.
- Added Session history, Scheduled/Ready/Expired/Completed status logic and saved session summaries. Planning again creates a new record while keeping the expired plan.
- Real-route rankings and public learner-profile loaders no longer fall back to sample people; preview fixtures remain separate.
- Existing 63 Node/database checks passed; the new expiration-boundary unit check also passed. Eleven desktop course/planner/study checks passed, and two dedicated history/plan-again checks passed.
- Actual Google login returned to the existing account. Real dashboard retained zero XP and zero course progress. Real Planner displayed the user's 8:00–9:00 PM plan as Expired and excluded it from upcoming plans.
- No real completed session was created, because no actual study was reported. Real completion remains unclaimed until the user studies and saves it.

## Real-app stage 3 — 14 October 2026

- Hosted Supabase transaction tested three existing account identities under the authenticated role. The owner created a private group, a discussion and an invite token. Before accepting the token, the invited account could read the invitation metadata but not the group or discussion. After accepting, it could read and post; accepting twice left only one membership. An unrelated account could not read the private group or posts.
- The transaction rolled back; `circles` contained zero groups with the QA name afterward. No sample group or post was left in a real account.
- Local database group/RLS suite: 39 checks passed. Desktop community checks: all 11 passed across the main and focused reruns. TypeScript and targeted ESLint passed.
- The UI no longer offers an email-send action that only displayed an error. Group owners can create and copy a seven-day invite link, then share it in their usual email or chat app. On a localhost site, the invite page warns that another device cannot open the link until a public Stride address exists.
- A two-browser, real-account invite acceptance remains for the public deployment stage. Hosted policy and isolated browser-flow checks do not establish cross-device delivery or access from a public domain.
