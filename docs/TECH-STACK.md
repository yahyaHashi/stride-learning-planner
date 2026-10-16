# Agreed implementation stack — 2026-10-08

The user selected standard Next.js + TypeScript + Tailwind CSS + Supabase with Vercel hosting before implementing the 51 designed screens.

| Responsibility | Technology |
| --- | --- |
| Pages, layouts and server-side application code | Next.js App Router + React |
| Typed application contracts | TypeScript |
| Responsive styles and design tokens | Tailwind CSS + CSS variables |
| Interactive component primitives | Existing shadcn/ui components, customized to the references |
| Forms and validation | React Hook Form + Zod |
| Accounts, cookie sessions, password recovery | Supabase Auth + `@supabase/ssr` |
| Durable data and authorization | Supabase PostgreSQL + SQL migrations + Row Level Security |
| Uploaded images/resources | Supabase private Storage buckets |
| Live updates when needed | Supabase Realtime, feature wiring deferred |
| Deployment target | Vercel, project root `app/` |
| Verification | TypeScript, ESLint, Node tests, PostgreSQL/PGlite, Playwright |

Use stable packages pinned by package-lock.json. Backend operations live in Next.js Route Handlers/Server Actions and Supabase database functions. Add another server or ORM only when a concrete need appears. No localStorage source of truth for account data.

## Existing work

Keep the provided 51-screen design kit as the visual reference and reuse its icons/illustrations. Shared tokens are starting values; original font files were not provided. DM Serif Display and Manrope are now bundled locally with OFL licenses after reference glyph comparisons. Keep sample metrics clearly labeled and outside real account records.

The initial Sites/D1 scaffold is archived. Its existing timezone/streak utilities and tests remain available in the active app. PostgreSQL migrations replace its SQLite schema; no live D1 data transfer has been attempted.

## Implementation order

1. Refine shared design tokens and components against the screen references.
2. Sign up and Log in as alternative entry flows, with real Supabase accounts.
3. Onboarding interests → goal → study time → optional first course; retain progress across refresh.
4. New learner dashboard with empty-account data.
5. Courses, timer, session completion and weekly planner.
6. Circle discovery, membership, discussions, resources and shared planning.
7. Rankings, profiles, settings, notifications and account/recovery flows.
8. Screen-by-screen visual comparisons plus journey, keyboard, mobile and ownership checks.

Backend contracts should be built alongside each journey. A mocked frontend alone is not completion. Ranking rules, invitation permissions and timer pause/resume persistence are feature-level work, not settled by choosing the stack.

## Sources

- Next.js Server/Client Components: https://nextjs.org/docs/app/getting-started/server-and-client-components
- Supabase SSR clients: https://supabase.com/docs/guides/auth/server-side/creating-a-client
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- shadcn/ui: https://ui.shadcn.com/docs
- Tailwind theme variables: https://tailwindcss.com/docs/theme
- Vercel Next.js: https://vercel.com/docs/frameworks/full-stack/nextjs
