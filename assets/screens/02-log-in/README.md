# Screen 02 — Log in assets

This pack covers only the approved Log in screen.

| File | Use |
| --- | --- |
| `spark-waving.png` | Separate transparent RGBA PNG of Spark greeting the returning learner; 1374 × 1145 pixels. |
| `eye.svg` / `eye-off.svg` | Password visibility icons, shared with Sign up. Inline SVG inherits color through `currentColor`. |
| `caption-underline.svg` | Shared orange two-stroke underline for the illustration caption. |
| `screen-copy.json` | Screen copy for rendering as editable HTML. |
| `reference.png` | Unchanged approved full-screen reference. |
| `preview.png` | Illustration shown on peach for review. |
| `imagegen-prompt.txt` | Exact prompt used with built-in ImageGen. |
| `verification.json` | Measured PNG dimensions and asset checks. |

Reuse `../../01-stride-logo/stride-logo.svg` for the logo. The eye icons and underline reuse the established native SVG assets from screen 01.

The illustration is derived from the approved screenshot using built-in ImageGen. It closely follows the reference scene; it is not a pixel-identical extraction. The unchanged original is included for comparison.

Render the peach illustration panel, headings, caption, form, button, divider and links in HTML/CSS. Keep the illustration’s aspect ratio and transparency. Use a starting panel color of `#fff2e7`.

The reference shows sample masked password dots. Actual login inputs should start empty; `Enter your password` in the copy file is an implementation placeholder rather than screenshot text. Use email and password only. Forgot password leads to screen 48; Create an account leads to screen 01.

Use an accessible button label such as “Show password” or “Hide password” for the visibility toggle; its icon can use `aria-hidden="true"`.
