# First seven screens — verification, 2026-10-08

Scope: sign up, log in, interests, learning goal, daily study target, optional first course and new learner dashboard. Accepted references are `website screens and briefs/01-*.png` through `07-*.png`; supplied production assets and copy are in `assets/`.

The implementation was compared directly with these references using `view_image` on originals and latest browser screenshots. Native comparison viewport: 1536×1024. Responsive widths checked: 1280, 1024, 768 and 390. Browser/IAB was used initially; its tab later became unavailable, so the project Playwright Chromium runner captured and exercised the final implementation.

## Fidelity evidence

| Anchor | Reference and rendered evidence | Result |
| --- | --- | --- |
| Layout | Auth split near x850, onboarding near x882; form and sidebar proportions | Split layout and dashboard regions retained; mobile uses a single column and scrolling navigation. |
| Typography | Heading letterforms, line breaks, captions, fields and controls | Seven font candidates compared; DM Serif Display and Manrope bundled locally. Exact source-font identity remains unconfirmed. |
| Palette | White content area, peach illustration panel, navy headings, lavender details | Reference color roles retained; Auth/onboarding primary action orange darkened for white-label contrast; Dashboard keeps its reference orange with large bold labels. |
| Assets | Supplied logo, interest icons and orange character scenes | Auth/onboarding use supplied production reconstructions. Dashboard now uses the original artwork-only region, supplied code thumbnail/avatar, and native SVG badges and icons. |
| Spacing and controls | Interest grid, goal/time rows, selected states, continue/back controls | Shared components implement these patterns, with keyboard radio navigation and validation. |
| Dashboard | 267px sidebar, welcome panel, three initial activity cards, course/goal/community regions | Same hierarchy; activity begins at zero and saved learner choices determine the content. |

Copy was checked against the supplied production asset copy. Original generated PNGs and the prepared copy are not identical: for example “Email address” becomes “Email”, steps include “of 4”, and some helper text is reworded in the supplied copy. Preview adds a browser-storage badge and an explicit no-account notice. Optional empty course/target states and required dashboard actions use honest state-specific copy and dialogs. These departures are recorded rather than described as a pixel-perfect reproduction.

Material fixes included replacing system font substitutes with local font files, tuning heading sizes and wrapping, preventing first-course illustration clipping, and fixing mobile navigation overflow. Follow-up screen 07 comparison corrected the Level badge, XP/streak icons, purple underlined links, code thumbnail, community icon tiles, avatar size and action icon order. Dashboard CSS was consolidated. Before the viewport-fit follow-up, native anchors: welcome x293/y80, 1217×276; activity row y375, height106; course/goal row y501, height300; community y818, height175 (reference approximately y819, height175). No clipped primary controls or horizontal page overflow remained in the checked widths. The implementation has been faithfully checked against the accepted design's layout and visual system, with the documented font, asset, copy and accessibility differences remaining.

## Interaction and checks

Preview signup → onboarding choices → dashboard was exercised, including keyboard selection, Back, refresh, Skip, course URL validation, course creation, target adjustment, session planning and manual logging. Email/password are never stored in preview. Real routes reject missing configuration and foreign-origin mutations.

TypeScript, ESLint and production build passed. All 25 Node/PostgreSQL tests passed. Browser suite: 11 passed, one duplicate mobile matrix case intentionally skipped. Font faces and illustration loading were checked. PostgreSQL tests use PGlite with small Auth/Storage table contracts; hosted Supabase Auth, mail, PostgREST, Storage and Realtime remain unverified.

Remaining 44 screen layouts, active study timer, rankings, settings, notifications and full community workflows are later phases. Recovery forms currently reuse the shared auth layout. No deployment has been performed.

## Viewport-fit follow-up — 2026-10-09

The user requested that each screen fit the viewport without page scrolling and authorized removing nonessential content. This supersedes the fixed native-height spacing above. `app/viewport.css` provides the compact layout while retaining Stride fonts, colors and supplied assets. Auth/onboarding forms are centered; Dashboard uses viewport-sized overview rows. Repeated helper copy, unavailable navigation entries and decorative details on small screens are hidden. Community remains reachable through navigation; optional course links on short phones can be added from Dashboard. Dialogs retain scrolling for longer forms/lists rather than clipping required data.

The browser matrix now asserts vertical as well as horizontal fit and full visibility of primary form actions. Seven screen routes passed across desktop, tablet and phone sizes down to 320×568. Empty state and validation/error states also fit at 1280×720, 390×844 and 320×568. Interaction checks still exercise signup → onboarding → Dashboard → planning/manual logging.
