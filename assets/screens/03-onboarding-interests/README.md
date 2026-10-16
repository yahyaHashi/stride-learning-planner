# Screen 03 — Learning interests assets

This pack covers only the approved first onboarding screen.

| File | Use |
| --- | --- |
| `spark-curiosity.png` | Separate transparent Spark illustration with the floating lilac laptop, blue/green globe, paint palette and orange accent rays; 1374 × 1145 pixels. |
| `technology.svg` | Laptop topic icon. |
| `design.svg` | Palette topic icon. |
| `business.svg` | Briefcase topic icon. |
| `languages.svg` | Globe topic icon. |
| `science.svg` | Flask topic icon. |
| `personal-growth.svg` | Sprout topic icon. |
| `selected-indicator.svg` | Orange circle with a white check for a selected topic. |
| `selection-empty.svg` | Outline circle for an unselected topic. |
| `caption-underline.svg` | Shared orange two-stroke underline beneath the illustration caption. |
| `screen-copy.json` | Screen text, topic names, icon mapping and illustrative selected state. |
| `reference.png` | Unchanged approved full-screen reference. |
| `preview.png` | Review preview on peach. |
| `icons-preview.png` | Visual overview of the six topic SVGs. |
| `imagegen-prompt.txt` | Exact built-in ImageGen prompt. |
| `LICENSE-icons.txt` | License for the Lucide topic and outline-circle icons. |
| `verification.json` | File dimensions and asset checks. |

Reuse `../../01-stride-logo/stride-logo.svg`. Technology, Design, Languages, Science and the empty-circle indicator are outline equivalents from the locally installed Lucide v1.31.0 set. The Business, Personal growth and selected indicator icons are native vector reconstructions. These SVGs are not exact traces of screenshot pixels. The transparent illustration is derived from the approved screenshot using built-in ImageGen and closely follows its scene; it is not pixel-identical. The original reference is included for comparison.

Keep the illustration aspect ratio and alpha. Render the peach panel, topics, selected backgrounds, heading, helper text, caption, selection count and Continue/Skip controls in HTML/CSS. Inline topic icons inherit state color through currentColor. Suggested colors: orange #ff6327 for selected icons, muted navy #5c5d80 for unselected icons, peach #fff2e7 for the illustration panel.

Topic controls are multi-select. The two selected topics in the reference are illustrative, not defaults for a new learner. Compute the selection count from actual choices. Keep Step 1 without a fixed total. Use native checkboxes or accessible checkbox controls, and treat their accompanying icons as decorative.
