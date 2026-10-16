# 07 — New learner dashboard

Visual: [07-new-user-dashboard.png](07-new-user-dashboard.png).

Design only, generated with built-in Image Gen. Inspected: five navigation entries, welcoming Spark, Level 1 / 0 XP / no streak, zero course progress, 0 of 30 minutes, course and community actions. Example assumes the learner added Introduction to Python on Coursera and chose 30 minutes. Course title is illustrative user-entered data, not verified catalog data.

## Interaction requirements

- Start learning opens the learner's saved course URL on its platform. If no URL was entered, offer Add course link instead; do not invent a destination.
- Log progress opens manual logging. Starting or opening a course does not award XP or automatically record time.
- Plan a session opens Planner with the course and daily target available.
- If first-course setup was skipped, replace My course with an empty state and Add a course. If study time was skipped, show Set a learning target instead of assuming 30 minutes.
- Explore community opens the matching topic view; suggestions do not imply existing groups, memberships or member counts.
- Rankings is a separate screen. Account name/photo setup remains optional later.

## Final generation prompt

Use case: ui-mockup. Create ONE premium desktop website screenshot, 1536x1024 landscape, for Stride's NEW USER DASHBOARD after onboarding. Input reference is the onboarding screen; preserve its exact orange geometric Stride logo, navy serif typography, warm white/peach/lilac colors and ORIGINAL orange STAR-shaped clay Spark with navy round glasses. Adapt composition to a real dashboard, not a split onboarding form. This is a design concept only.
Composition: white sidebar 240px wide with thin gray right border, generous spacious main content on warm white, no browser/device frame. Main content arranged with strong editorial hierarchy, aligned cards, minimal subtle borders, no heavy shadows, no gradients. Headings navy serif, UI clean sans, orange actions.
Sidebar: logo top. Five distinct nav rows with outline icons: "Dashboard" selected pale peach/orange, "My Courses", "Planner", "Community", "Rankings". Bottom "Settings", then simple neutral circular avatar with "Your account"; no invented username or photo.
Top main bar small "Dashboard" label left, quiet notification bell and neutral avatar right.
Welcome panel across main content, pale peach, height ~220px: large serif heading "Welcome to Stride." subtitle "Your learning journey starts today." small helper "You’re ready. Choose your first learning session." On the right of the panel original orange five-point STAR Spark joyfully waving, cheerful returning-brand identity, glasses. Illustration takes modest space; not gigantic.
Below welcome, three equal small progress summaries: "Level 1" / "Your starting point"; "0 XP" / "Earn XP by logging your learning"; "No streak yet" / "Complete your first study day". Use tasteful outline badge, sparkle, flame icons. NO invented rank, earned badge, streak, progress or completed sessions.
Next row: larger left card "My course" with small "View all" link; course "Introduction to Python", small "Coursera" text badge and simple lilac code-symbol thumbnail, "Not started" status, empty progress track labeled "0% logged". Orange primary "Start learning" with small external-link icon. Supporting text "Opens your course on Coursera." Secondary text link "Log progress". Treat this as illustrative learner-added course, no Coursera logo, partner badge or invented modules/certification.
Right card "Today’s learning goal" with prominent "0 / 30 min" and empty circular progress ring, "Your daily target: 30 minutes", secondary button "Plan a session". No assumed automatic tracking.
Bottom row, full width section "Learn with others" with small helper "Find people who share your interests." Two compact side-by-side community suggestion cards: "Technology learners" / "Explore skills together"; "Design learners" / "Share ideas and keep learning". Each "Explore community" link. No fake member counts, people names, leaderboard, feeds or activity.
Everything fits inside single 1536x1024 screenshot with clear breathing room and legible text. Maintain adult-friendly gamification, tasteful peach highlights and restrained lilac accents. Only this dashboard screen. No onboarding step labels, no signup fields, no screenshot collage or multiple state variants.

