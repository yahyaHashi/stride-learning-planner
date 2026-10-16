# 51 — Password updated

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

Recovery fidelity audit: production UI uses source-logo.png, a brand-only source crop (78,46,252,102). All interface headings, labels, fields and actions remain HTML.
The success-state.png graphic and the header use artwork-only crops from this screen's own reference. Crop provenance is recorded in assets-manifest.json.
