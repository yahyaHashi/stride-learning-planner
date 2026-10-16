# Dashboard design specification

Reference: `dashboard-concept.png`, generated with the built-in image tool. Prompt: complete 1536×1024 editorial learning dashboard, pure white, navy text, orange actions, peach next-session panel, lavender streak panel; Today, courses, weekly planner, circles, progress.

## Tokens and component families

- Canvas/sidebar: #ffffff. Text: #20272c. Muted: #626b7c. Border: #e5e8ed.
- Primary: #df5724 (slightly darker than image for readable button contrast). Peach: #fff3eb. Lavender: #f0edff. Neutral panel: #f4f6f8.
- Headings: Georgia serif; chrome/body: system humanist sans. Page heading 48px at desktop, 34px at mobile; section heading 27px; body 16px; metadata 14px.
- Sidebar 272px at reference viewport, main gutters 32px, inter-column gap 24px, panel corners 14px, thin borders, no heavy shadows.
- Primary feature columns approximately 60:40; three open metric cells separated by rules; session rows in a single bordered list; open section headings; course rails.
- Outline icons, 20–24px, consistent stroke. No photos or decorative asset overlays.
- Motion: short fade on dialog, hover color shifts; reduced-motion support.

## Primary screen copy

Stride; Today; My courses; Weekly planner; Study circles; Your progress; Small steps. Lasting progress.; My learning space; You’re exploring a sample workspace.; Start my own; A little progress, every day.; Make time for what makes you curious.; Add course; Your next small step; The science of learning; Learning How to Learn · Coursera; 25 min · Reading & reflection; Start session; 7 day streak; You showed up. That’s what counts.; One session away from your next milestone.; Learned this week; Sessions completed; Courses in progress; Today’s plan; View week; Learn together; View circles; Python study circle; A little accountability goes a long way.; Weekly check-ins; Explore circle; Continue learning.

## Responsive and workflow continuation

At <=1000px the persistent sidebar becomes a compact header and horizontal navigation. At <=720px columns stack, metrics stay three compact cells, course cards stack, and planner days become a vertical agenda. Forms use a single accessible modal family with native focus handling. Other navigation views reuse the reference’s typography, list rows, borders, surfaces, and spacing.

## Intentional functional differences

- Dates, metrics, and days are calculated from the current learner's timezone and records.
- The sample has an internally consistent seven-day streak; weekly totals depend on the current date and differ from the illustrative image.
- Real accounts start empty and use the authenticated learner’s chosen display name.
- The orange brand mark and course tile use trusted outline icons rather than generated decorative shapes.
- Arrow suffixes are omitted per Sites button guidance.
- Empty circle and course states provide the actions required to start actual learning.
