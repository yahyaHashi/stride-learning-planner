# Stride

A learning workspace for Yahye and people who enjoy learning. Working name; changeable.

## Agreed direction

- Personal planning and community in the first version.
- Any course platform, with Coursera as the main focus.
- Open directly on a useful learning workspace.

## First version

1. **Today:** the next session, today's schedule, learning minutes, and streak.
2. **My courses:** add a course title, platform, link, and number of learning units; track completed units manually.
3. **Weekly planner:** schedule dated study sessions with a duration and topic; reschedule or remove pending sessions.
4. **Study circles:** create or join a circle, share a weekly goal, and post check-ins visible to circle members.
5. **Your progress:** study history, actual learning minutes, earned milestones, and a configurable weekly goal.

Every learner owns their courses and sessions. Circles share only deliberately posted check-ins; private course progress and email addresses are not shared. Persistent state uses a database and server-enforced ownership. Sign-in uses Supabase Auth with email/password. The app runs on Next.js with PostgreSQL persistence and Vercel as the hosting target.

## Habit rules

- Log actual learning minutes and completed units separately.
- A day with at least one completed study session earns one streak day. Multiple sessions do not inflate the streak.
- One rest day per calendar week may be explicitly recorded. It preserves an existing streak but does not add a learning day, minutes, or points.
- Keep timestamps and date boundaries in each learner's selected timezone; start with Africa/Mogadishu.
- Points reward completed sessions and units. They carry no financial value.
- Sample-workspace progress is explicitly labeled and never imported into a real account.

## Platform boundaries

Course links open the actual platform. Course progress is manually recorded; this version does not log into Coursera, synchronize enrollments, verify certificates, or provide paid course access. Sample topics and scheduled sessions are illustrative learner plans, not official curricula.

Development starts locally. Real community participation requires configured Supabase accounts and a deployed app; private circle content is restricted by membership policies. Publishing remains a separate step.

## Research

- Coursera Learner Help Center lists course deadlines and calendar support: https://www.coursera.support/s/learner-help-center-quizzes-assignments?language=en_US
- Duolingo describes streak freezes as flexibility for habit building: https://blog.duolingo.com/how-duolingo-streak-builds-habit/
- Sample course: https://www.coursera.org/learn/learning-how-to-learn
- Sample specialization: https://www.coursera.org/specializations/python

Course-content providers and organizations offering learner access are different categories. This version does not imply scholarship eligibility or partner access.
