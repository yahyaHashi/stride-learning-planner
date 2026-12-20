<div align="center">
  <img src="assets/01-stride-logo/stride-logo.svg" alt="Stride" width="230" />
</div>

<h1 align="center">Make room for learning.</h1>

<p align="center">
  Stride is a study planner and learning community for courses on any platform.<br />
  Plan focused sessions, track real progress, and learn alongside a circle.
</p>

<p align="center">
  <a href="https://stride-chi-plum.vercel.app"><strong>Live app ↗</strong></a> &nbsp;·&nbsp;
  <a href="#what-is-stride"><strong>What is Stride?</strong></a> &nbsp;·&nbsp;
  <a href="#features"><strong>Features</strong></a> &nbsp;·&nbsp;
  <a href="#a-look-inside"><strong>Screens</strong></a> &nbsp;·&nbsp;
  <a href="#tech-stack"><strong>Stack</strong></a> &nbsp;·&nbsp;
  <a href="#run-locally"><strong>Run locally</strong></a>
</p>

<p align="center">
  <a href="https://stride-chi-plum.vercel.app">
    <img src="docs/verification/dashboard/07-dashboard-1536.png" alt="Stride dashboard showing the next study session, daily learning goal, streak and active course" width="860" />
  </a>
</p>

<p align="center">
  <sub>Next.js 16 · React 19 · TypeScript · Supabase · Tailwind CSS · Vercel</sub>
</p>

## What is Stride?

Stride brings the parts of learning that usually live in separate apps into one calm workspace. Add a course from **any platform** — Coursera is the main focus — schedule study sessions around your week, log real learning time, and join a **study circle** to ask questions, share resources, and plan group sessions together.

| Plan | Focus | Together |
| :--- | :--- | :--- |
| Turn a goal into dated sessions that fit your week. | Start a timer, protect your attention, and keep a note of what you learned. | Study with a circle through discussions, shared resources, and group sessions. |

## Features

- **Dashboard & habits** — see what's next, today's schedule, your daily goal, learning minutes, streak, and level.
- **Courses from any platform** — save a title, platform, link, and number of learning units; track progress manually; keep in-progress, completed, and archived courses organized.
- **Weekly planner** — schedule dated study sessions with a course, time, duration, and focus; move or cancel plans when your week changes.
- **Study timer & history** — run a countdown for a session, pause and resume, end with an optional reflection, and revisit saved summaries.
- **Study circles** — discover circles by field, create your own, invite friends with a link, and manage members and roles.
- **Discussions & resources** — post questions and discussions with replies; share links, notes, and files with your circle.
- **Group sessions** — build a shared study plan, schedule group sessions with a meeting link and time zone, and see who's attending.
- **Rankings & profiles** — track XP on leaderboards, view learner profiles, and set a cropped profile photo.
- **Accounts & settings** — Google or email/password sign-in, guided onboarding, password recovery, learning preferences, notification settings, and an in-app inbox.

## A look inside

| Weekly planner | Focus mode |
| :---: | :---: |
| <img src="docs/verification/planner/15-planner-scheduled.png" alt="Stride weekly planner with a scheduled study session" width="420" /> | <img src="docs/verification/study/11-active-study-session.png" alt="Active study session timer in Stride" width="420" /> |
| **Plan the week.** Schedule dated sessions with a course, time, duration, and focus — and adjust them when things change. | **Protect the focus.** Run a session timer, pause when needed, and save a reflection when you're done. |

| My Courses | Study circle home |
| :---: | :---: |
| <img src="docs/verification/recovery-courses/08-my-courses-desktop.png" alt="My Courses page with a Coursera course" width="420" /> | <img src="docs/verification/community/20-community-home.png" alt="A Stride study circle home with discussions, resources and study plan tabs" width="420" /> |
| **Any course, one place.** Bring courses from any platform, track units, and open the course on its home platform. | **Learn together.** A circle keeps discussions, resources, study plans, and members in one home. |

| Shared resources | Group study session |
| :---: | :---: |
| <img src="docs/verification/resources/25-resources-populated.png" alt="Study circle resources including links, notes and files" width="420" /> | <img src="docs/verification/study-plan/31-group-session-details.png" alt="Group study session details with date, time zone, focus and attendees" width="420" /> |
| **Share what helps.** Keep links, notes, and files in one searchable place for the circle. | **Plan together.** Schedule group sessions with a focus, meeting link, and attendee list. |

<details>
<summary><strong>More screens</strong> — discover circles, discussions, and session summary</summary>

<br />

<p align="center">
  <img src="docs/verification/community/17-community.png" alt="Discover study circles by field" width="420" />
  &nbsp;&nbsp;
  <img src="docs/verification/posts/22-post-details-replies.png" alt="A study circle discussion thread with replies" width="420" />
</p>
<p align="center">
  <img src="docs/verification/study/12-session-summary.png" alt="Session summary with planned and actual study time" width="420" />
</p>

</details>

## Tech stack

| Layer | Built with |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router), React 19, TypeScript 5.9 |
| **Interface** | Tailwind CSS v4, shadcn/ui components on Base UI + Radix primitives, Lucide icons, DM Serif Display & Manrope |
| **Auth** | Supabase Auth + `@supabase/ssr` — Google OAuth, email/password, password recovery |
| **Data & security** | Supabase PostgreSQL, 22 SQL migrations, Row Level Security |
| **Storage** | Supabase Storage for profile photos and private shared resources |
| **Forms** | React Hook Form + Zod |
| **Testing** | Node test runner, PGlite, Playwright (desktop and phone Chromium) |
| **Hosting** | Vercel — project root `app/`, Node.js 22.x |

### How it fits together

```mermaid
flowchart LR
  B["Learner's browser"] --> N["Next.js App Router<br/>on Vercel"]
  N --> A["Supabase Auth<br/>Google + email/password"]
  N --> D[("PostgreSQL<br/>Row Level Security")]
  N --> S[("Supabase Storage<br/>private buckets")]
```

Every course, session, and study record is scoped to its learner. Row Level Security and server-side ownership checks enforce that in the database and API; circle content follows membership rules, uploads sit in private storage, and only profiles and posts a learner chooses to share are visible to others.

## Run locally

**Prerequisites:** Node.js 22.x and a Supabase project.

```sh
npm --prefix app ci
cp app/.env.example app/.env.local   # add your Supabase URL and publishable key
npm run dev
```

Then open <http://127.0.0.1:3000>.

- `.env.example` lists the required variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `APP_URL`, and `STRIDE_SUPPORT_EMAIL`. Only the **publishable** key goes in `NEXT_PUBLIC_*` — never a service-role/secret key.
- SQL migrations live in `app/supabase/migrations/`. With the Supabase CLI linked to your project, review changes with `npm --prefix app run db:plan` and apply them with `npm --prefix app run db:push`. Don't reset a hosted database.

```sh
npm --prefix app run typecheck
npm --prefix app run lint
npm --prefix app test
npm --prefix app run test:e2e
npm --prefix app run build
```

## Project layout

```text
app/                         Next.js application (the live product)
  app/                       Routes, API handlers, and UI
  supabase/migrations/       SQL schema, functions, and RLS policies
  tests/                     Node tests and Playwright end-to-end checks
  docs/                      Deployment, auth, and operations notes
assets/                      Brand assets and the 51-screen design kit
website screens and briefs/  Product screen references
docs/                        Product brief, stack decisions, readiness log
```

## Status & scope

Stride is a working release candidate at [stride-chi-plum.vercel.app](https://stride-chi-plum.vercel.app). Google and email/password accounts, onboarding, courses, the planner, study sessions and summaries, circles, resources, group sessions, rankings, profiles, and in-app notifications are connected to Supabase.

- Course progress is logged manually; Stride opens courses on their home platform and does not sync with Coursera or verify certificates.
- Notifications are in-app only — email and push study reminders are not built yet.
- Desktop and phone layouts are implemented.

## Learn more

- [Product brief](docs/PRODUCT.md)
- [Technical decisions](docs/TECH-STACK.md)
- [Readiness and verification log](docs/REAL-APP-READINESS.md)
- [Application setup & notes](app/README.md)
- [Deployment runbook](app/docs/DEPLOYMENT.md)
- [Supabase integration lesson (Af-Soomaali)](docs/SUPABASE-INTEGRATION-SO.md)
- [Design references](website%20screens%20and%20briefs/00-screen-order.md)

## Built by

**Yahye Abdi Hashi** — Software Engineer

[GitHub](https://github.com/yahyaHashi) · [LinkedIn](https://www.linkedin.com/in/yahyahashi/) · [yahyeabdihashi189@gmail.com](mailto:yahyeabdihashi189@gmail.com)
