# Onboarding — first course

[Visual design](06-onboarding-first-course.png). Step 4 follows study time. Design only, generated with built-in Image Gen. Visually inspected for all form labels, optional URL, Coursera platform selector, add/later/back actions and mascot consistency.

Required when adding: course name and platform. Coursera is the default; implementation must offer other platforms and a custom Other option. URL is optional. No automatic imports or synchronization are implied. Add course & continue saves the course and completes onboarding toward the dashboard. I'll add one later completes onboarding without a course; the dashboard needs a matching empty state. Back returns to study time. No language selection or fixed step total. Dashboard remains a separate screen for review.

## Final generation prompt

Use case: ui-mockup. Create ONE polished 1536x1024 desktop website onboarding screen for Stride. Input is the previous study-time screen: use it solely as exact brand, typography, layout and mascot reference. Next screen is optional first course setup.
Keep top-left identical Stride orange geometric logo and dark navy serif wordmark, white left 57%, pale peach right illustration panel. Large navy editorial serif heading, readable sans labels, orange primary action, thin cool-gray borders, gentle rounded corners, spacious consistent alignment. No browser or device chrome.
Left small label "Step 4" with no total. Heading "Add your first course" on at most two lines. Subtitle "Bring the course you’re learning into Stride." Supporting copy "From Coursera or any other platform."
A minimal form:
Label "Course name"; empty input placeholder "e.g. Introduction to Python"
Label "Learning platform"; dropdown displaying "Coursera" and small chevron. Helper "Choose another platform if needed."
Label "Course link (optional)"; empty input placeholder "Paste your course URL"
A small softly lilac tinted note with external-link outline icon and exact text "Learn on your platform. Track your progress here."
Primary orange full-width button "Add course & continue".
Separate clearly visible secondary link "I’ll add one later". Small "Back" link below with enough spacing to avoid confusion.
No top skip link because the dedicated later action already exists. Do not show fake URL, imported course data, account sync, integrations, deadlines, modules, progress percentages or certification.
Right: same original orange five-point STAR-shaped Spark mascot in round navy glasses, happy eager expression, holding a small lilac notebook while placing one book on a simple small lilac shelf. Tactile clay style like reference, warm soft light, uncluttered illustration. Maintain star shape and identity. No clock, stepping stones or flag. Right caption navy serif "A new chapter starts here." with an orange hand-drawn underline.
No profile fields, language selector, XP, sidebar, dashboard, course catalog or additional screens. Exact crisp legible English UI text, polished one-screen mockup.

