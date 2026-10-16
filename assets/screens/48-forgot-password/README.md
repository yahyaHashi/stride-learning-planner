# 48 — Forgot password

Separate implementation assets for this screen.

- reference.png: unchanged approved design.
- stride-logo.svg: reusable native logo reconstruction.
- icons/: 1 editable SVG icons.
- ui/: 0 native SVG UI graphics.
- spark-mailbox.png: transparent-illustration; 1536 × 1024 pixels.
- illustration-source-crop.png: original-reference-region; 660 × 535 pixels.
- screen-copy.json: heading and UI copy, with example data.
- screen-brief.md: original screen specification including revisions.
- assets-manifest.json: explicit mapping, dimensions and fidelity.

Transparent PNGs are recreated with built-in ImageGen from the source and are not pixel-identical. Source crops preserve original screenshot pixels including their background. SVGs are editable equivalents, not original design vectors. Keep captions and all UI text in HTML. Draw cards, inputs, progress bars, tabs and grids with CSS; do not flatten the interface into a screenshot. Use inline icons with currentColor to match selected states. Preserve illustration aspect ratio and transparency. Shared tokens, icon licenses and the complete catalogue are in the master pack. No app behavior is implemented by this asset pack.

Recovery fidelity audit: production UI uses source-logo.png, a brand-only source crop (78,46,252,102). All interface headings, labels, fields and actions remain HTML.
mailbox-panel.png contains only the original illustration-side panel (853,0,1536,1024), with no interface text or controls. It preserves the original Spark pose, mailbox and peach background.
