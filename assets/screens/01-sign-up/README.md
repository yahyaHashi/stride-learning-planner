# Screen 01 — Sign up assets

This pack covers only the approved Sign up screen.

| File | Use |
| --- | --- |
| `spark-reading.png` | Separate Spark reading illustration, transparent RGBA PNG, 1536 × 1024. Includes the three labeled books, both plants, and orange accent rays. |
| `eye.svg` | Password visibility icon. Inline SVG inherits text color through `currentColor`. |
| `eye-off.svg` | Matching companion icon for the password visibility toggle. |
| `caption-underline.svg` | Orange two-stroke underline beneath the illustration caption. |
| `screen-copy.json` | UI text transcribed from the reference, for rendering as HTML. |
| `reference.png` | Unchanged approved full-screen reference. |
| `preview.png` | Illustration preview on peach; the production illustration is the transparent `spark-reading.png`. |
| `imagegen-prompt.txt` | Prompt used with built-in ImageGen for the separate illustration. |
| `verification.json` | File dimensions and automated asset checks. |

Reuse the completed logo from `../../01-stride-logo/stride-logo.svg`.

The transparent illustration was produced from the approved screenshot using built-in ImageGen. It closely follows the scene but is a derived image, not a pixel-identical extraction. The SVG icon and underline are native vector reconstructions. The original screenshot is included for comparison.

Use the PNG at its natural aspect ratio. Set the page illustration panel background in CSS, with `#fff2e7` as a starting peach color. Render headings, captions, inputs, buttons, dividers and links as HTML/CSS. The illustration contains only its original book-spine labels; the caption stays editable text.

For the password visibility control, use a button with an accessible label such as “Show password” or “Hide password”; make its SVG decorative with `aria-hidden="true"`.
