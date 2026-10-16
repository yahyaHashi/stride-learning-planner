# 49 — Recovery — Check email

Separate implementation assets for this screen.

- reference.png: unchanged approved design.
- stride-logo.svg: reusable native logo reconstruction.
- icons/: 0 editable SVG icons.
- ui/: 2 native SVG UI graphics.

- screen-copy.json: heading and UI copy, with example data.
- screen-brief.md: original screen specification including revisions.
- assets-manifest.json: explicit mapping, dimensions and fidelity.

This reference uses no Spark illustration. Its supplied SVG controls and state graphics are intentional.

Transparent PNGs are recreated with built-in ImageGen from the source and are not pixel-identical. Source crops preserve original screenshot pixels including their background. SVGs are editable equivalents, not original design vectors. Keep captions and all UI text in HTML. Draw cards, inputs, progress bars, tabs and grids with CSS; do not flatten the interface into a screenshot. Use inline icons with currentColor to match selected states. Preserve illustration aspect ratio and transparency. Shared tokens, icon licenses and the complete catalogue are in the master pack. No app behavior is implemented by this asset pack.

Desktop recovery refinement: top-peach-accent.png preserves the source artwork-only header crop (264,0,1536,110) from screen 49, excluding the logo and all UI text. It supersedes the simplified accent SVG in the production manifest.
email-state.png preserves the artwork-only envelope/circle crop (668,202,870,402). Headings, copy and actions remain HTML.
