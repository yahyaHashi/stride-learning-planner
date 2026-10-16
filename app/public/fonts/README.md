# Stride web fonts

Fonts are bundled locally through Next.js `next/font/local`, with SIL Open Font License files. No runtime Google Fonts request is needed.

## Current typography — 15 October 2026

The owner selected **Open Sans** to replace the serif interface typography.

- **Open Sans Variable** (weight 300–800, normal width) — app headings, body text, navigation, forms, dialogs and legal pages. Official source: https://github.com/google/fonts/tree/main/ofl/opensans. File: `OpenSans-Variable.ttf`; license: `OpenSans-OFL.txt`.
- **DM Serif Display Regular** — the existing Stride wordmark only. Source: https://github.com/google/fonts/tree/main/ofl/dmserifdisplay. The logo retains its supplied orange SVG mark.

Legacy font tokens resolve to the one shared Open Sans family. Next.js loads one variable interface face; the wordmark face is not preloaded. Earlier Manrope, Source Sans 3 and Source Serif 4 files and licenses are retained as source history but are not registered or loaded by the app layout.
