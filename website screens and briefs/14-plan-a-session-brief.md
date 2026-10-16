# 14 — Plan a session

Visual: [14-plan-a-session.png](14-plan-a-session.png).

Design only; built-in Image Gen. Visually checked course, date/time, 30-minute selection, optional focus, repeat control, schedule/cancel, preview consistency and app shell. Example Wednesday 7 Oct 2026, 7:00–7:30 PM, Africa/Mogadishu UTC+3; no event has been created. Course title is illustrative learner-supplied data.

UI intent: select saved course, local date/time, duration and optional focus; schedule or cancel back to Planner. Repeat is a proposed control with Does not repeat selected; recurrence and timezone behavior remain for later logic review. Production UI should use the existing lilac code thumbnail instead of the generated blue C icon for visual consistency. Empty course list needs Add a course. Date validation, repeats, conflicts, persistence, reminders and scoring remain undecided. Only this scheduling screen was designed.

## Final generation prompt

Use case: ui-mockup. Generate ONE polished 1536x1024 desktop Stride website screen "Plan a session". Input Planner is the exact app-shell and brand reference. Keep same orange geometric Stride logo, 267px white sidebar with Planner selected peach/orange; Dashboard, My Courses, Community, Rankings; bottom Settings and Your account. Top breadcrumb "Planner / Plan a session", bell and neutral avatar. Navy editorial serif headings, readable sans labels, orange buttons, white base, pale peach/lilac accents, thin borders and moderate rounded corners. No browser chrome, modal overlay or collage.
Main top small back link "Back to Planner". Large navy serif heading "Plan your next session." Subtitle "Choose a time that works for you."
Two-column main content: ~740px wide bordered white form card left, ~430px wide preview/support area right.
Left form label "Course"; dropdown populated "Introduction to Python", smaller "Coursera" beneath within control, chevron. Next row date and time inputs side by side, labels "Date" and "Start time". Example date "7 Oct 2026" with calendar icon. Time "7:00 PM" with clock icon. Under time row small helpful text "Times shown in Africa/Mogadishu (UTC+3)".
Next label "Session length"; four segmented choices "15 min", "30 min" selected peach/orange, "45 min", "60 min".
Next label "Session focus (optional)"; text input with example typed value "Practise Python basics".
Next label "Repeat"; dropdown selected "Does not repeat".
Footer orange primary button "Schedule session", text link "Cancel". Do not add reminders, permission switches, course completion, XP or extra settings.
Right upper pale lilac preview card heading "Your session at a glance", lilac code icon and title "Introduction to Python", platform "Coursera". Three readable icon rows: "Wednesday, 7 Oct 2026"; "7:00–7:30 PM"; "30 minutes". Small separated line "Practise Python basics". Preview exactly matches form, no save-success state.
Right lower pale peach small support card original five-point orange STAR clay Spark in round navy glasses holding lilac notebook, calm cheerful expression; navy serif caption "Give curiosity a place in your day." Simple generous spacing, uncluttered.
Single accurate screen, all labels/buttons fit comfortably within desktop viewport. No real calendar event created; example details are illustrative. Adult-friendly gamification, no invented study results, integrations or scoring. Render English text clearly and exactly.
