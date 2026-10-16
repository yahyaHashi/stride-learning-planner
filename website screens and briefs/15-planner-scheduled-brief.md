# 15 — Planner with a scheduled session

Visual: [15-planner-scheduled.png](15-planner-scheduled.png).

Design only, built-in Image Gen. Inspected: one Wednesday event, date headers and weekly range, next-session details match screen 14, timezone, success message and view/edit controls. The displayed save confirmation is illustrative; no real session was scheduled.

Example: Introduction to Python, Coursera, Wednesday 7 Oct 2026, 7:00–7:30 PM Africa/Mogadishu, focus Practise Python basics. Today is the example Tuesday 6 Oct. Calendar cards abbreviate the course to Python; the full title appears in Up next.

UI intent: select event or View session to open planned-session details; Edit session opens scheduling with saved fields. Add another through Plan a session; Today and arrows navigate the week. Success notice is dismissible and temporary. Implementation, persistence, reminders, recurrence and rewards remain deferred. This screen shows planned activity, not completion.

## Final generation prompt

Use case: ui-mockup. Create ONE polished 1536x1024 Stride desktop screenshot, Planner after saving its first planned session. Image 1 is the exact Planner layout/brand reference, image 2 supplies the session data. Preserve Image 1 logo, 267px white sidebar with Planner selected, same nav/bottom items, typography, colors, header, borders, spacing, two-column weekly-calendar/Up-next composition and original orange STAR Spark. No browser chrome, modal or collage.
Main header "Make room for learning." / "Plan sessions that fit your week." and orange "+ Plan a session". Top bar Planner, bell, neutral avatar.
Summary strip now "1 session planned", "Your daily target: 30 minutes", link "Edit target".
A slim unobtrusive save confirmation near calendar top: check icon "Session scheduled" with a small dismiss X.
Left weekly calendar card title "5–11 Oct 2026", navigation chevrons and Today button, Week dropdown. Seven equal columns headers "Mon 5", "Tue 6", "Wed 7", "Thu 8", "Fri 9", "Sat 10", "Sun 11". Tue 6 softly peach with Today label. Show only ONE event on Wed 7: compact lilac card with orange left edge, readable text on short lines "7:00 PM", "Python", "30 min". Do not put long course title in narrow column. Position event within column, no overflowing text or unasked fake sessions. Remove empty-state calendar message. Below grid small helper "Select a session to view or edit it." Small timezone text "Africa/Mogadishu (UTC+3)".
Right upper Up next card populated: heading "Up next", lilac code icon, course title "Introduction to Python", "Coursera", small Scheduled status. Clearly aligned icon/text rows "Wednesday, 7 Oct", "7:00–7:30 PM", "30 minutes". Focus text "Practise Python basics". Orange outlined button "View session", small link "Edit session". This is scheduled for tomorrow, so no Start now button.
Right lower pale peach Spark card same identity with navy glasses holding lilac calendar/notebook, small friendly illustration, caption "A little space for curiosity." / "Your plan can change with you."
All session times consistent with input image 2. One course and one planned session, no completed sessions, XP, streak, progress awards or calendar integrations. Keep all text legible inside 1536x1024 viewport. Design concept only; precise English copy and tasteful adult gamification.
