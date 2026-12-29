# P1 hero art briefs — remaining two featured pilots

**Status:** briefs ready for commission/generation approval. Art not yet produced.
**Gate:** no faked screenshots, ever (`EDITORIAL_STANDARDS.md`, `ART_DIRECTION.md`).
All artwork is original abstract editorial illustration in the Quiet Arcade system.

## Shared production spec (applies to both briefs)

| Item | Specification |
| --- | --- |
| Landscape master | `public/editorial-art/<topic>-1600.jpg`, 1600×900 (16:9), ≤130 KB |
| Square crop | `public/editorial-art/<topic>-square.jpg`, 900×900, ≤90 KB |
| Palette | Charcoal 900 `#171a18` artwork background; Mist `#e0e0e0`/`#9a9a9a`; platform Emerald 400 `#12b66a` for luminous paths/highlights; one restrained game accent where noted. Soft — not saturated — glow. |
| Style | Large dark negative space; paired geometric forms; thin luminous paths; 2–3 tonal planes; subtle grain (2–4% monochrome) optional. Original abstract forms only — no stock, no borrowed game art, no photorealism, no screenshot imitation. |
| Text | **No baked text or numerals.** Meaning lives in HTML; a short brand lockup only if a platform requires it. |
| Accessibility | Alt text follows the existing pattern (`<Article title> — editorial illustration` in-article; short descriptive alt on hub cards). Never color-only distinction: pair any color coding with shape, position, or a ring marker. No dense vibration, no rapid-flash implication. |
| Usage on delivery | Set `image` in the article JSON + `articlesCatalog.json`, add the `<picture class="article-editorial-art">` block (1600 src + square `source` at `max-width: 36rem`, explicit width/height, `decoding="async"`, lazy), regen the page-SEO manifest. `og:image` + Article JSON-LD `image` then flow automatically from P0 wiring. |
| Review | Owner approval of rendered candidates before wiring. Register nothing in `assets/manifest.csv` — published editorial art under `public/editorial-art/` follows the existing five-piece pattern, which is unregistered there. |

---

## Brief 1 — Color Flip ten-step trail

- **Article:** `timing-a-color-change-near-tile-boundaries` — "Choosing a color in Color Flip's ten-step trail" (Color Flip)
- **Files:** `color-trail-1600.jpg`, `color-trail-square.jpg`
- **What the article actually says (art must not contradict it):** Current Color Flip is a ten-answer color-matching session. A numbered ten-position trail names the next target **in text**; four labeled swatches (**Coral, Teal, Gold, Violet**) are chosen, then *Lock color* submits. There is **no board grid, no movement, and no timing window** — palette order is deterministic and reset restores the same sequence. The slug/title history must not be illustrated literally.
- **Concept:** A single thin luminous emerald path crosses the dark field as a gentle trail of **ten evenly spaced circular nodes** (subtle tonal discs, no numbers). Four larger soft discs sit below/left as the "swatches" — Coral, Teal, Gold, Violet — rendered as matte color discs with soft glow, clearly abstract tokens rather than UI pills. One node on the trail carries a **ring marker** (the next target) so the highlight reads by shape as well as color. Generous negative space; the trail reads left-to-right like progress through a quiet session.
- **Avoid:** any 5×5 grid, tiles, arrows/game-board framing, clocks/timers, a fake UI chrome (buttons, scores), baked words ("Coral", "Lock color"), saturated neon. Coral here is a game swatch color in abstract-disc form, not the platform error token.
- **Alt text (in-article):** `Choosing a color in Color Flip's ten-step trail — editorial illustration`
- **Alt text (hub card):** `A trail of ten discs beside four color swatches — editorial illustration`
- **Square crop:** recenter on the ring-marked node with the four discs partially in frame; keep the ring marker visible.

## Brief 2 — Five earlier single-player games (historical announcement)

- **Article:** `five-new-single-player-games-for-quiet-arcade` — "Five Earlier Single-Player Games Added to Quiet Arcade" (Platform · announcement)
- **Files:** `five-quiet-games-1600.jpg`, `five-quiet-games-square.jpg`
- **What the article actually says (art must not contradict it):** A **historical August 2026** announcement covering five earlier additions — **Klondike, FreeCell, Nonogram, Twenty Forty-Eight, Tile Garden**. It is explicitly *not* the current catalog count (the article cites a dated 28-route inventory), not a current release notice, and establishes nothing about V2 storage, modes, or policy.
- **Concept:** Five quiet tokens in a calm row on the charcoal field, each a minimal geometric emblem, evenly spaced with large negative space above/below: a stacked **card back** pair (solitaire, suggesting Klondike/FreeCell without depicting either game's layout), a small **crosshatch grid** fragment (Nonogram), a **rounded square tile** with a soft inner tile echo (Twenty Forty-Eight — abstract, **no numerals**), and a **leaf/terrain tile** geometric motif (Tile Garden). Thin emerald under-glow line connecting the five tokens like a shelf edge. Overall mood: archive shelf / quiet lineup, dated and calm — not a launch banner.
- **Avoid:** celebration/confetti/"new!" framing, platform logos, fake screenshots of any of the five games, numerals/letters baked in, implying a current count (no larger crowd of tokens, no "35 games" style lockup), saturated colors.
- **Alt text (in-article):** `Five Earlier Single-Player Games Added to Quiet Arcade — editorial illustration`
- **Alt text (hub card):** `Five quiet game tokens in a row — editorial illustration`
- **Square crop:** center three tokens (card pair, grid, tile) with leaf motif entering frame edge; keep spacing rhythm.

---

## Sequencing after art approval

1. Produce the four files to spec; owner approves rendered candidates.
2. Wire `image` + `<picture>` hero into both article JSONs and the catalog; regen `src/seo/pageSeoManifest.json` (descriptions unchanged unless the P1 rewrites also land).
3. P1 rewrites (separate change, per pilot):
   - *Color Flip:* hook on the honest surprise — the name promises timing and tile boundaries; the game has neither — delivered in the first two sentences, then the ten-step trail mechanics. Play link to `/arcade/color-flip/` top and end.
   - *Five games:* frame as archive/history (honesty is the hook: "an announcement from a smaller Arcade"), five-token tour, play links to the five current game pages + `/arcade/` at the end. No current-count claims.
4. Verify `test:content` surfaces, rebuild, spot-check `og:image` + JSON-LD `image` in dist.
