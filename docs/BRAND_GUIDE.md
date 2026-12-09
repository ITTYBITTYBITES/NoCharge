# NoCharge brand guide

This guide is the durable record of the NoCharge identity: how the symbol was
designed, which files are canonical, when each variant is used, and how the
public messaging is phrased. It is the reference for the favicon/PWA icon
family (`public/favicon.svg`, `favicon.ico`, `favicon-16x16.png`,
`favicon-32x32.png`, `apple-touch-icon.png`, `icon-512.png`, `site.webmanifest`),
the default social image (`public/og-nocharge.png`), and the inline header
symbol (`src/components/Brand.tsx`). The V1 media page, downloadable brand
package, and media kit are retired (see [`ARCHIVE_V1_NOTES.md`](./ARCHIVE_V1_NOTES.md)).

Identity rules last reviewed: 2026-08-21; path references refreshed 2026-12-08.

---

## 1. Initial audit (2026-08-21)

Before designing, the repository and production identity were audited:

| Item | Previous state | Finding |
| --- | --- | --- |
| Header mark | Letter `N` in a green gradient tile (`src/styles/global.css` `.brand__mark`) | Provisional letter mark; not a constructed symbol |
| `public/favicon.svg` | Green `N` on charcoal tile using `#0f9d58` | Read as a generic green letter tile; too close to common "green G/N" app icons; not distinct from Google-family marks |
| `favicon.ico` | None | Missing |
| `favicon-16/32/48` | None | Missing |
| Apple touch icon | None (BaseLayout linked `/icons/icon-192.png`) | Missing dedicated 180×180 file |
| PWA icons | `icon-192.png`, `icon-512.png` | Present but single-purpose entries |
| Maskable icons | None | Missing safe-zone variants |
| `manifest.webmanifest` | Accurate name/colors; icons declared `purpose: "any maskable"` on non-maskable assets | Mixed purpose claims; `display: "standalone"` over-stated browser behavior |
| Default OG image | `public/social-card.png` (provisional) | Provisional raster, no text-safe zones, no brand symbol |
| Route social images | Game pages used per-game `social-card.jpg`; Setup used `setup-art/*-1200.jpg`; everything else fell back to the default | Game and Setup routes were correct and preserved; generic routes pointed at the provisional card |
| `og:image:width/height` | Hard-coded `1200×630` on every page | Setup artwork is `1200×675`; corrected via per-page dimensions |
| `twitter:site` | None anywhere | Correct: no handle invented |
| Brand name/description conflicts | "Quick browser games, clear player guides, and no account required" vs "a quieter place to play" and "Quick games. Clear guides. No clutter." | Consistent enough; the audit introduced one canonical one-line description (below) and aligned the media page and manifest with it |
| Game screenshots | `screenshot-desktop.webp`/`screenshot-mobile.webp` for the original four solo games only; none for the seven later solo games or the six Pass & Play games | Only Beacon Lattice's are genuine mounted-DOM captures (capture procedure archived in `docs/ARCHIVE_V1_NOTES.md`); Memory Match, Word Tile Rush, and Color Flip screenshots are generated previews and are **not** published as gameplay. Generated decorative art is never presented as a live-game screenshot for any game. Pass & Play gameplay evidence lives in short-lived CI capture artifacts as mounted-DOM captures only |
| Feeds | `/setup/feed.xml` only | General feed missing; built `/feed.xml` from the changelog collection |
| Sitemap | Covered all public routes except `/media/` | `/media/` added |

### Assets retained

- Game icons, covers, screenshots, guides, and social cards (per-game cards
  remain the social images for game routes).
- Editorial illustrations and Quiet Setup artwork (still used as social images
  on Setup routes).
- Existing `#121212` theme/background and `#0f9d58` accent tokens.

### Assets replaced

- `public/favicon.svg` (provisional letter mark → constructed symbol).
- `public/social-card.png` (provisional default card → deterministic
  `public/social/nocharge-default.{jpg,webp}`).
- Header/footer letter `N` mark → inline SVG symbol.
- Manifest icon purposes and display mode.

### Missing assets added

`favicon.ico` (16/32/48), `favicon-16/32/48x16/32/48.png`,
`apple-touch-icon.png` (180×180), `icons/icon-maskable-{192,512}.png`,
`/public/brand/*` (symbol, lockups, monochrome, press PNGs),
`/public/social/*` (default card, avatar).

---

## 2. Brand strategy

The identity expresses **Quiet Arcade**: browser-native play, clear guides, no
account required, calm and low-pressure interaction, practical utility, and a
small but growing original library. The name NoCharge already communicates the
pricing idea, so the symbol deliberately does **not** depict money, payment, a
crossed-out dollar sign, coins, cards, or "free" stickers, and it must never
suggest gambling, esports, cryptocurrency, shopping, or children's
entertainment.

### Chosen direction — "four tiles, one open doorway"

The symbol is four rounded tiles in a 2×2 grid — one tile per current arcade
game — with the bottom-left tile drawn as an open frame whose outer corner is
cut by a gap. The three solid tiles are the arcade; the open corner is the
entrance. It reads as *a quiet arcade you can walk into*: immediate access,
no barrier, no account, no payment.

Why it fits:

- **Four small tiles** map to the four games the arcade had at design time and
  scale naturally as the library grows.
- **An open path/doorway** expresses immediate access without a barrier.
- **Negative space** carries the meaning; nothing about the mark depicts money.
- It stays **distinct** from Beacon Lattice's icon (a grid with a central
  cross), Google/Amazon/GitHub/Cloudflare marks, generic game-controller
  icons, and payment/no-fee icons.
- It survives **16×16**: chunky tiles, 1 px gutters, one 2 px doorway gap
  (verified pixel-by-pixel at design review time).

### Concept process

Five symbol concept references were generated in a single batch (≤ 5 images)
with the Arena image-generation tool as a warm-up direction exploration. All
five were rejected for the final mark because generated rasters are not
suitable as a logo (unpredictable geometry at 16 px). The approved direction
was then **reconstructed by hand as clean SVG geometry** on a 64-unit grid.
No generated raster is used as the logo, and none is committed to the
repository.

### Final-logo construction

- Canonical source: `public/brand/nocharge-symbol.svg` (viewBox `0 0 64 64`).
- Grid: tiles `22×22`, corner radius `6.5`, gutters `4`, margins `8`;
  bottom-left door frame uses `stroke-width 6` with an `8`-unit corner gap.
  The grid is designed so 16 px = 4 units and 32 px = 2 units (pixel-aligned
  without re-rasterizing a large icon).
- The mark uses `currentColor`, so it adapts to any context. Raster exports
  use the documented palette below.
- Hand-constructed: 4 rects/shapes + 1 path, no scripts, no external
  resources, no embedded raster, no metadata elements.
- The relationship to the small-size favicon: the favicon is the same geometry
  at 75% footprint on the `#121212` tile; no simplified 16 px variant was
  needed because the 16 px measurements passed (door gap open, door stroke
  visible, tiles solid).

---

## 3. Palette

| Token | Value | Use |
| --- | --- | --- |
| Charcoal | `#121212` | Site background, favicon/PWA tile, social card background, lockup-dark text on light |
| Brand green | `#0f9d58` | Primary symbol colour on dark backgrounds; favicon mark |
| Accent strong | `#12b66a` | Hover/active accents (site token, not a logo colour) |
| Deep green | `#0b7a44` | Symbol on light backgrounds (lockup-light) |
| Off-white | `#f2f2f2` / `#f4f4f4` | Wordmark on dark backgrounds |
| Near-black | `#121212` | Wordmark on light backgrounds |
| Black / white | `#000000` / `#ffffff` | Monochrome symbol variants |

Do not recolor the mark outside these variants.

---

## 4. Typography

- The live site header uses **real HTML text** `NoCharge` with the site font
  stack (Inter first, then system UI fonts). The site does not depend on
  rasterized wordmark text and loads no third-party font service.
- Downloadable lockups are **editable SVG text** using the same documented
  system font stack, weight 700:
  `Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto,
  'DejaVu Sans', 'Liberation Sans', sans-serif`.
  No unlicensed font is embedded.
- Raster press lockups (`nocharge-lockup-*-1200.png`) are rendered with
  DejaVu Sans Bold (a free, widely available system font on Linux runners and
  the local toolchain) so the export is reproducible.
- The wordmark is always written **`NoCharge`** (no spaces, no tagline inside
  the lockup).

---

## 5. Clear space, minimum sizes, and usage rules

- Clear space: keep at least one tile-width (25% of the symbol height) clear
  on all sides of the symbol, and half the symbol height around lockups.
- Minimum sizes: symbol 16 px (favicon) / 24 px in UI; lockups should not be
  reproduced below 120 px wide on screen; the 16 px favicon is the proven
  floor.
- Do not distort, rotate, outline, recolor, redraw, or recombine the symbol
  with other marks.
- Do not place the symbol on busy imagery or on colours that drop the doorway
  gap.
- Do not imply endorsement or sponsorship by NoCharge.
- Do not present generated concept art or previews as gameplay. The only
  genuine mounted-DOM gameplay capture currently published is Beacon
  Lattice's.

---

## 6. Approved descriptions

**One line (press / elevator):**
> NoCharge is a small browser arcade with original games, practical guides,
> and no account requirement.

**Short biography (profile bio length):**
> NoCharge publishes small browser games with clear guides — no account
> required, scores saved only in this browser.

**Medium description (site, About, press):**
> NoCharge is a Quiet Arcade: original browser games with clear rules,
> complete guides, and supporting articles, plus printable activity sheets and
> a small shelf of practical setup reading. Every game opens and plays directly
> in the browser — no account, download, or installation. Best results are kept
> in the local storage of the device you use.

**Press boilerplate (press use):**
> NoCharge is a small browser arcade that publishes original games, clear
> player guides, and practical articles about playing well in the browser.
> The library covers puzzles, card games, word games, and local two-player
> titles under the Pass &amp; Play name, each playable immediately without an
> account, download, or installation. The site pairs the arcade with a
> reference shelf: a definitive guide for every game, focused articles on
> specific mechanics and platform topics, printable activity sheets, and Quiet
> Setup, a collection of practical desk-and-device guides. Scores and progress
> are saved in the local browser storage of the device you play on; there is no
> account system, no cloud save, and no synchronization between browsers or
> devices. NoCharge is a general-audience site and is not directed to children.

---

## 7. Voice

Calm, direct, specific, modest, useful. No hype. State what the site actually
does and never promise outcomes, rankings, or scale.

### Avoid claims

- Ad-free (NoCharge shows labeled Adsterra display banners on eligible pages)
- Tracking-free (optional analytics exists behind consent)
- Works everywhere / fully accessible / certified accessible (accessibility
  is a reviewed target, not a certification)
- Best browser games / number-one arcade / viral
- Thousands of players / traffic or revenue numbers
- Guaranteed privacy / zero data collection
- Amazon partner or Amazon-sponsored (NoCharge is an Amazon Associates
  participant with disclosed paid links on Quiet Setup, nothing more)

---

## 8. Terminology

- **NoCharge** — the site and brand (always written as one word, this casing).
- **Quiet Arcade** — the product approach: calm, clear, low-pressure play.
- **Browser games** — games that open and play in the browser without install.
- **No account required** — there is no account system at all.
- **Saved in this browser** — local browser storage on the current device.
- **Quiet Setup** — the practical desk-and-device guide section.
- **Affiliate disclosure / Paid link** — Quiet Setup labels its Amazon links;
  no affiliate links appear on game pages or in feeds.
- Retired terms (do not use in new copy): "Recently Played", "My Arcade",
  "the media page", "media kit". See [`ARCHIVE_V1_NOTES.md`](./ARCHIVE_V1_NOTES.md).

---

## 9. Favicon export method and icon package

- The canonical symbol source is the vector `public/favicon.svg` (the same
  geometry also renders inline from `src/components/Brand.tsx`).
- `node scripts/generate-favicons.mjs` regenerates the raster family from that
  vector: `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`
  (180×180, full-bleed square), `icon-512.png`, and `favicon.ico` (multi-size).
  `site.webmanifest` names the PWA entries.
- The script writes icons only — never game or editorial artwork, and never
  gameplay screenshots.
- V1's `npm run art:brand`, `npm run inspect:favicons`, and
  `scripts/validate-brand.mjs` are retired; their review method (render the
  mark at every relevant size and through simulated platform masks, then
  measure ink, doorway gap, and stroke) is preserved in
  [`ARCHIVE_V1_NOTES.md`](./ARCHIVE_V1_NOTES.md) and
  [`ART_DIRECTION.md`](./ART_DIRECTION.md).

## 10. Social image

- The default social image is `public/og-nocharge.png`; route-level social
  images use real editorial or experience artwork. Social cards are composed
  deterministically from the canonical geometry — no image generation, no fake
  gameplay, no browser chrome, no statistics. Text sits inside platform safe
  zones.
- Gameplay images used publicly are genuine mounted-DOM captures only.
  Generated previews are cover or illustration artwork, never screenshots.
- V1's `npm run kit:media` media-kit archive and `public/social/` package are
  retired (see [`ARCHIVE_V1_NOTES.md`](./ARCHIVE_V1_NOTES.md)).

## 11. Correct and incorrect uses

| Correct | Incorrect |
| --- | --- |
| Symbol alone on clear space | Stretching, rotating, or mirroring the mark |
| Black on light, white on dark, brand green on dark, deep green on light | Adding gradients, shadows, or new colors to the mark |
| Wordmark `NoCharge` in the documented stack | Replacing letters, changing casing, adding taglines |
| Lockups from the approved files | Cropping the doorway, tightening clear space |
| Genuine gameplay captures labeled as screenshots | Presenting generated previews or concept art as gameplay |

## 12. Asset inventory

Canonical brand files: `public/favicon.svg`, `public/favicon.ico`,
`public/favicon-16x16.png`, `public/favicon-32x32.png`,
`public/apple-touch-icon.png`, `public/icon-512.png`, `public/site.webmanifest`,
`public/og-nocharge.png`, and the inline symbol in `src/components/Brand.tsx`
with tokens in `src/design-system/tokens.css`. Asset-library governance is
`assets/README.md` + `assets/manifest.csv` (enforced by `npm run test:assets`);
editorial artwork lives in `public/setup-art/` and `public/editorial-art/`.
Ratios and budgets are in [`ART_DIRECTION.md`](./ART_DIRECTION.md).

## 13. Alt-text decisions

- The header symbol is decorative next to the real `NoCharge` text: hidden
  with `aria-hidden`, and the link carries the accessible name
  `NoCharge home`.
- Brand and asset previews get descriptive alt text (cover alt reuses each
  game's artwork alt). Download links, where any exist, are labeled with the
  file type and format, so the page remains usable with images disabled.

## 14. Review cadence and owner responsibilities

- Review the canonical brand files when the library, palette, or header changes,
  and re-run `node scripts/generate-favicons.mjs` if `public/favicon.svg` changes.
- `npm run test:assets` and `npm test` run in the release checklist.
- Social profile registration, handle verification, and platform terms remain
  owner actions (see [`SOCIAL_MEDIA_OWNER_CHECKLIST.md`](./SOCIAL_MEDIA_OWNER_CHECKLIST.md));
  the repository must not declare unverified handles.
