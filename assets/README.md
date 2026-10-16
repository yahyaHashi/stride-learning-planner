# Stride — complete 51-screen asset kit

Open index.html for the searchable offline catalogue. Each numbered screen directory is self-contained with its original reference, logo, SVG icons and UI graphics, any applicable PNG illustration, screen copy, original brief and file manifest. Individual archives are in screens/. The master archive includes the logo, all screen directories, shared assets and catalogue; individual ZIP packs are included so catalogue downloads also work after extracting the master archive.

## Fidelity

- reference.png files are byte-identical to the 51 original screenshots.
- illustration-source-crop.png files are lossless region crops with original backgrounds, useful when original pixels are essential.
- Transparent Spark PNGs were derived using built-in ImageGen and are faithful recreations, not pixel-identical extraction. Reused scenes are explicitly mapped per screen.
- Logo and UI graphics are native SVG reconstructions. Outline icons come from locally installed Lucide 1.31.0 or previously reconstructed topic icons. LICENSE-icons.txt covers library icons.
- shared/tokens.css contains reference-derived starting values. Exact original fonts and layered design files were not supplied; system font substitutes are named without claiming an exact match.

## Use in code

Keep UI text, form controls, tables, tabs, calendar layouts and all dynamic values as HTML/CSS. Use SVGs for icons/state symbols and transparent PNGs for mascot scenes. Render illustrations with object-fit:contain. Inline SVGs use currentColor. Progress rings/toggles represent the example visual state; derive state from actual user data in implementation. Examples in rankings and dates remain sample values. This kit does not implement the 51 screens or application behavior.

All built-in ImageGen extraction prompts and source mappings are saved under shared/illustrations/. A standalone visual catalogue makes every image and SVG easy to inspect and download. verification.json records reference integrity, SVG rendering and alpha checks.
