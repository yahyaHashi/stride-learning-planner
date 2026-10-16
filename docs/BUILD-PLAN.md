# First release plan

## The product promise

Know what to learn next, make time for it, and keep going with other learners.

Stride is a companion to course platforms. It helps turn an intention to learn into a manageable routine. Learners still watch lessons, take assessments, and earn certificates on the original platform.

## Core journeys

### Start your learning space

Explore a clearly labeled sample → sign in → choose a display name and weekly learning goal → add a course link → schedule the first session.

The actual account begins empty. Demonstration courses, minutes, streaks, and circle members never become the learner's records.

### Make progress today

Open Today → choose the next session → open the course on its platform → study → log actual minutes, completed learning units, and an optional reflection → see course progress and the daily streak update.

The progress log should remain usable even if the learner studied without a timer. Completing a session is a deliberate confirmation, rather than something that happens merely because a tab was open.

### Plan a realistic week

Add a course → split it into manageable learning units → choose dates, times, topics, and session lengths → inspect the weekly agenda → reschedule unfinished sessions as life changes.

Sessions can be short. Weekly progress compares actual minutes with the learner's chosen goal. Missed sessions remain visible and actionable.

### Learn with a circle

Discover or create a topic-based circle → join → share this week's goal → post a learning check-in or question → read fellow members' updates.

Show real member counts and posts only. Keep course history private. The first community version is small study circles rather than a global feed or competitive leaderboard.

## Release boundaries

First release: course links, manual progress, scheduling, session logs, actual minutes, streaks, one rest day per week, milestones, persistent accounts, and circles with goals/check-ins.

Later, after real use: reminders and timezone-aware notifications, circle host moderation, accessibility and language refinements, and supported course integrations if the platforms offer appropriate access.

Before broad community access: review member privacy, circle moderation/reporting, account deletion/data export, and the hosting audience. These are release requirements, not claims that the current scaffold implements them.

## What success looks like

- A new learner can schedule a first session without needing instructions.
- Returning learners immediately see their next useful step.
- Logging a session correctly updates minutes, units, and one daily streak credit.
- Refreshing or changing devices retains the learner's saved plan.
- One learner cannot read or edit another's personal courses or sessions.
- Members can read a circle's check-ins; nonmembers cannot read the post feed.
- A circle is useful with two or three real learners, without invented activity.
- The main journeys work at mobile widths and with keyboard navigation.

## Current workspace state

The Next.js/TypeScript/Tailwind/Supabase foundation is prepared in `app/`, with production asset mappings for all 51 screen references. Previous Sites/D1 files are archived in `app/legacy/sites`. See `app/README.md` for environment configuration, database migrations, tests and Vercel setup. The actual product screens, real Supabase account journeys and deployment remain the next implementation phase.
