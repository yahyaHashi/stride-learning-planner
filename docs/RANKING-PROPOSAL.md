# Stride ranking rules

Implemented 15 October 2026. The owner approved the daily-target interpretation, peer-Helpful eligibility and first five-calendar-day bonus in the confirmation during this implementation. Provider module synchronization still requires approved access.

## Point values

| Event | XP | Rule |
| --- | ---: | --- |
| Confirmed module | 5 | One stable provider/account/course/module completion. Logged units or a typed topic do not qualify. Corrections remove the associated credit. |
| Daily target reached | 5 | Saved actual minutes across the day's sessions reach the target. Once per day, not per session or per extra minute. |
| Helpful contribution | 8 | Another member of that study group marks a question, reply or resource Helpful. No self-marks. Additional marks do not add points. Removing all marks or deleting the source removes its award. Re-marking restores the same award, not a second one. |
| First five consecutive study days | 15 | Once, credited on day five. Actual saved study or a confirmed module qualifies a day. A rest day is not a replacement study day; day six earns no extra streak bonus. |

Daily XP = module XP + daily target XP + Helpful contribution XP + the first five-day bonus. No course-completion bonus, per-minute points, weekly/monthly multiplier or extra voting bonus is added. The existing habit display can preserve an allowed rest day; this bonus requires five actual consecutive calendar study days.

## Selected days and boundaries

- XP counts on the learner's selected study days. If none are selected, every day is eligible. Activity on another day remains saved as learning/evidence, with no ranking XP. Weekly, monthly and all-time totals sum these same eligible daily awards.
- First scored activity freezes that account's ranking timezone. First activity on each day snapshots the target, selected days and eligibility. Later preference changes do not rewrite that day's awards. Planner/profile timezone remains editable independently.
- Today uses each participant's ranking timezone. Weeks begin Monday. Current month uses calendar-month boundaries; partial weeks are not counted twice. All-time starts at the current rule activation, not at an invented historical date.
- The first five-day source is unique per account. Correcting/deleting its underlying learning can remove or relocate that first valid milestone. It cannot create multiple simultaneous first-five-day awards.

## Sources, attribution and corrections

- Private `ranking_days` preserve scoring settings and actual study totals; private `ranking_awards` hold one source award; `ranking_award_history` records award state changes.
- Clients cannot insert/edit awards or mark themselves Helpful. Server triggers handle completion, deletion and trusted module/correction events atomically.
- Course field is an optional explicit course setting. Future session completions snapshot it. The target award belongs to the course field of its crossing session. Confirmed modules use their mapped course field. Helpful contributions use the group's field. Streak bonuses and unspecified fields remain in All fields; profile interests do not multiply a score.
- By group ranks its members' Helpful contribution XP from that chosen group. Unrelated private study is excluded. Access requires current group membership.
- Equal scores share a rank (1, 2, 2, 4). Display ordering between tied learners uses ID only for stable pagination and grants no score advantage.

## Participation and history

Ranking participation is optional and defaults off. Join rankings publishes display name, aggregate XP and field standings to signed-in learners. Course titles, notes, email, detailed sessions and raw award history remain private. Leave rankings removes the public standing while retaining private progress/awards.

The new rules have an activation instant saved in the database. No historical study session was converted into a provider-confirmed module or retrospectively scored against a guessed old target. Previous 10-per-session plus 5-per-unit XP is available in the private rules explanation as a previous-rules reference, excluded from current standings. Original study records remain intact. Dashboard, own profile and session outcomes now read the shared scoring summary rather than those independent formulas.

Module sync is not active. Google authentication does not grant Coursera progress access. Manual study time remains learner-reported; Helpful is a peer signal, not an independent academic review. These points measure recorded activity, not equivalent course difficulty or professional expertise.

## Verification

88 Node/PostgreSQL checks passed, including the new target/snapshot, first-fifth/sixth-day, rest-gap, Helpful retry/unmark/delete, opt-in/ties/private-group, period-boundary and verified-module bridge cases. Hosted rolled-back QA confirmed one 5-point target plus one 8-point contribution = 13, repeated marks add nothing, group scope excludes personal study, opting in controls visibility and unmark restores the total to 5. Follow-up counts confirmed zero QA awards/history/marks persisted.

Browser checks cover real-rule copy, Helpful persistence/self-mark prevention, period/field/group navigation, private route/mutation guards, session-history regression and shared XP UI. Layouts with isolated API fixtures were inspected at 320, 768 and 1440 pixels; the temporary QA route was removed before building. See REAL-APP-READINESS.md for deployment and the exact test scope/remaining provider limitation.
