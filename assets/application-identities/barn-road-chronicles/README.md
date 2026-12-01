# Barn Road Chronicles — archived concept-art record

This directory contains 14 original, clean-room SVG illustrations authored for NOCHARGE V2 Phase 5B-3 on 2026-11-16. They are concept artwork for an earlier local-vignette idea, not copies, traces, crops, recolors, or derivatives of the itch.io listing, screenshots, title treatment, icons, or promotional art.

## Factual review and attribution

- **Primary factual reference:** ITTYBITTYBITES’ Barn Road Chronicles: Act 1 listing — <https://ittybittybites.itch.io/barn-road-chronicles-act-1/>. It informed attributed product copy; its prose and visual media were not reused in these drawings.
- **Art attribution:** Original vector drawings created for this project. No outside artist, image, icon pack, logo, font file, raster reference, or listing artwork is included. Each source and lossless derivative has an `NC-BRC-*` ID in `assets/manifest.csv`.
- **Current playable build:** `/experiences/barn-road-chronicles/` runs the supplied local HTML5 Act I game from `public/experiences/barn-road-chronicles/game/`. The game’s scene art is separate from this archive; none of these concept SVGs is imported, bundled, or rendered by the game.
- **Runtime integration:** `src/content/registry.ts` publishes Barn Road Chronicles as an `interactive-demo`, and `src/modules/experiences/BarnRoadChronicles.tsx` mounts the same-origin game frame. The verified itch.io listing is optional; it is not embedded. No live H5 Games Ads provider or placement is enabled. The optional clue control is player-triggered, and production grants no clue while the provider is inactive.
- **Asset boundary:** The `NC-BRC-*` illustrations remain in this attribution archive and the canonical manifest only. They are not shared NoCharge branding, directory artwork, Arcade assets, or entries in the restricted icon registry. Keep the local game’s copied images and audio separate from that icon registry.

## Inventory

| Source ID | Derivative ID | Original drawing | Canvas | Archived concept |
| --- | --- | --- | --- | --- |
| `NC-BRC-01` | `NC-BRC-01-OPT` | `road-at-night.svg` | 720 × 320 | Pine Valley roadside scene |
| `NC-BRC-02` | `NC-BRC-02-OPT` | `gate-and-mailbox.svg` | 720 × 320 | Gate, mailbox, and barnyard scene |
| `NC-BRC-03` | `NC-BRC-03-OPT` | `workshop-bay.svg` | 720 × 320 | Workshop and power-panel scene |
| `NC-BRC-04` | `NC-BRC-04-OPT` | `hatch-and-tarp.svg` | 720 × 320 | Hatch and canvas-covered vehicle scene |
| `NC-BRC-05` | `NC-BRC-05-OPT` | `road-chronicles-emblem.svg` | 160 × 160 | Original decorative emblem |
| `NC-BRC-06` | `NC-BRC-06-OPT` | `token-silas-trail.svg` | 96 × 96 | Silas-trail marker concept |
| `NC-BRC-07` | `NC-BRC-07-OPT` | `token-pine-valley-sign.svg` | 96 × 96 | Pine Valley sign clue concept |
| `NC-BRC-08` | `NC-BRC-08-OPT` | `token-postcard.svg` | 96 × 96 | Postcard clue concept |
| `NC-BRC-09` | `NC-BRC-09-OPT` | `token-mailbox.svg` | 96 × 96 | Roadside mailbox concept |
| `NC-BRC-10` | `NC-BRC-10-OPT` | `token-crank.svg` | 96 × 96 | Hand-crank concept |
| `NC-BRC-11` | `NC-BRC-11-OPT` | `token-fuse.svg` | 96 × 96 | Fuse concept |
| `NC-BRC-12` | `NC-BRC-12-OPT` | `token-radio-knob.svg` | 96 × 96 | Radio control concept |
| `NC-BRC-13` | `NC-BRC-13-OPT` | `token-tarp.svg` | 96 × 96 | Canvas-cover concept |
| `NC-BRC-14` | `NC-BRC-14-OPT` | `token-apex-atom.svg` | 96 × 96 | Original reveal illustration concept |

Each source has one adjacent whitespace-minified derivative in `optimized/`. The derivatives preserve the authored vector geometry and colors; neither source nor derivative is requested by the public BRC route. Exact paths, sizes, dimensions, IDs, and archive-only status are recorded in `assets/manifest.csv`.

The SVGs use theme/event tokens and contain no linked resources, scripts, raster images, external fonts, or network URLs. The local HTML5 game uses its own supplied scene, vehicle, and narration assets under `public/experiences/barn-road-chronicles/game/assets/`.
