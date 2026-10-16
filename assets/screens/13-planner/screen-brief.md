# 13 — Planner

Visual: [13-planner.png](13-planner.png).

Design only, generated with built-in Image Gen. Visually inspected sidebar selection, week columns, empty schedule, Plan a session, target edit and Up next empty state. Tuesday highlight is illustrative. Week dates must be displayed in an implemented planner so previous/next navigation has clear context; this mockup uses weekday labels only. The 30-minute target comes from the example onboarding.

UI intent: choose a day or Plan a session to open session scheduling; Edit target adjusts the personal target. Up next lists the next planned session after creation. No appointments are fabricated. A skipped target needs Set target instead. Calendar accessibility, timezone, reminders and scheduling logic remain future decisions. The image omits the optional rest-day footer from the prompt; no penalties are implied.

## Final generation prompt

Use case: ui-mockup. Generate ONE polished 1536x1024 desktop Stride website screen "Planner", initial empty planned-sessions state. Reference image supplies exact brand and app shell: preserve orange geometric Stride logo, 267px white sidebar, dark navy serif headings, readable sans UI, orange buttons, pale peach/lilac colors, thin cool-gray borders, moderate rounded corners, no heavy shadows. No browser/device chrome.
Sidebar: Dashboard, My Courses, Planner selected peach/orange, Community, Rankings; bottom Settings and Your account. Top bar "Planner", bell and neutral avatar.
Main header large navy serif "Make room for learning." Subtitle "Plan sessions that fit your week." Upper right orange button "+ Plan a session".
Below header slim pale peach summary strip with calendar icon "0 sessions planned", divider then "Your daily target: 30 minutes", small link "Edit target" at right.
Next main two columns: weekly planner ~800px wide left, ~375px right.
Left bordered calendar card: title "This week", previous/next chevrons and compact "Today" button, small "Week" view dropdown. Seven equal day columns labeled "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun". Use weekday names only, NO numeric dates or year. Highlight Tue very pale peach, small label "Today". Below each header show subtle blank planning area with light separators, no hourly rows, no fake scheduled sessions. Inside center calendar area clean empty state outline calendar icon, bold "Your week is open.", small "Choose a day to plan your first session." Leave ample room for future event cards. Under grid a small helper "Select a day to add a session."
Right upper white card heading "Up next", empty state "Nothing scheduled yet", body "Your next planned session will appear here." Tiny lilac clock icon.
Right lower pale peach card original orange five-point STAR clay Spark with round navy glasses holding a lilac calendar/notebook, cheerful thoughtful expression, modest illustration. Caption "A little space for curiosity." supporting text "Your plan can change with you."
Below calendar small neutral text "Rest days belong in your week, too."
All content fits viewport, purposeful airy editorial layout. No streak punishment, XP forecast, completion percent, study history, invented appointments, reminder permissions, notifications settings or extra screens. Exactly one Planner screen with empty schedule. Logic remains deferred. Legible exact English UI.
