# NoCharge Studio — Architecture

> **Status:** Bootstrap contract (PR #1 / Phase 1 docs). This document is the
> single source of truth for how Studio is built. When implementation
> deviates from it, update this doc and append a row to
> [`drift-log.md`](./drift-log.md) **in the same commit**.
>
> Related: [contracts.md](./contracts.md) ·
> [pipeline.md](./pipeline.md) ·
> [monetization-and-compliance.md](./monetization-and-compliance.md)

## 1. What Studio is

**NoCharge Studio / Color Studio** is an interactive, browser-local coloring
workspace served under `/studio/`:

| Route | Purpose | Indexing (bootstrap) |
| --- | --- | --- |
| `/studio/` | Studio landing / shelf entry | `noindex` until verified |
| `/studio/color-studio/` | Color Studio hub (browse sheets) | `noindex` until ≥12 `webReady` sheets |
| `/studio/color-studio/art/{slug}/` | Single-artwork workspace | `noindex` until sheet is `webReady` and verified |

Studio is **not** a section of the main site template system. It is a
standalone shell that shares the repository, the Vite build, and the
prerenderer — and nothing else at runtime.

## 2. Isolation rules (normative)

### 2.1 Standalone `StudioLayout`

- Studio routes render inside a dedicated `StudioLayout` component
  (planned home: `src/studio/StudioLayout.tsx`). Studio pages must **not**
  render inside the main site's `SiteLayout`.
- `StudioLayout` owns its own header/footer chrome. It must not import
  main-site chrome components (`SiteHeader`, `SiteFooter`, `ConsentBanner`,
  `AdSlot`, `ArticleAdPortals`, etc.).
- The one deliberate exception is process-level: analytics/consent providers
  already wrap the whole app in `src/main.tsx` / `src/entry-server.tsx`.
  Studio components must not add their own ad or consent surfaces (see
  [monetization-and-compliance.md](./monetization-and-compliance.md)).

### 2.2 Scoped CSS — `studio.css` only

- All Studio styling lives in a single scoped stylesheet
  (`src/studio/studio.css`), imported by `StudioLayout` so Studio routes
  render correctly in prerendered HTML. **Scaffold deviation (logged in
  drift-log):** the site still has a single Vite entry, so the studio
  stylesheet ships in the shared CSS asset and the main entry's global
  stylesheets are present in Studio documents. Studio source imports
  **zero** of those globals and depends on none of their rules — every
  Studio selector is scoped and token-gated — but a separate studio
  entry/chunk split is deferred workspace work (PR #3), not claimed here.
- Every custom property is namespaced `--st-*` (e.g. `--st-paper`,
  `--st-mat`, `--st-ink`, `--st-sheet`). No Studio rule may define or
  override main-site tokens (`--paper`, `--ink`, `--line`, …), and no
  main-site stylesheet may define `--st-*` tokens.
- Studio selectors are scoped under a Studio root class (`.studio-shell …`)
  so a stray Studio rule can never leak into main-site pages, and vice versa.
- **Zero main-site global CSS imports in Studio.** Studio code must not
  import `src/styles.css`, `src/editorial.css`,
  `src/design-system/tokens.css`, `src/theme/event-palettes.css`, or any
  other global stylesheet. This is a hard rule, not a preference: the main
  stylesheets carry site-wide resets, header/footer, ad-slot, and print
  rules that would corrupt the canvas workspace.
- Fonts: use a self-contained stack declared inside `studio.css`
  (editorial serif for display, clean sans for UI). Do not rely on fonts or
  preconnects injected by the main entry.

### 2.3 Quiet Drafting Table theme

Studio's visual identity is intentionally distinct from the main site:

| Token | Value | Use |
| --- | --- | --- |
| `--st-paper` | `#F6F3EC` | Warm paper desk (page ground) |
| `--st-mat` | `#18181B` | Optional charcoal mat behind the sheet |
| `--st-sheet` | `#FFFFFF` | Always-white sheet canvas (fills + PDF) |
| `--st-ink` | `#18181B` | Line-art ink / primary text on paper |
| `--st-muted` | `#6B675E` | Secondary text on `--st-paper` |

The sheet canvas is **always white** regardless of desk/mat theme, so a
user's colors render identically on screen, in `#s=` shares, and in PDF
exports. Theme never changes fill colors.

### 2.4 Per-artwork manifest loading (no catalog bundle in workspace)

- The workspace route loads **only its own artwork's** assets:
  `regions.json`, `label-map.png`, and `outline.webp` for `{slug}`
  (see [contracts.md](./contracts.md) §2–3). It must not import, bundle, or
  fetch the full catalog.
- The hub (`/studio/color-studio/`) may load a lightweight hub index
  (`slug, title, subject, style, regionCount, hasSeams, webReady, thumb`) —
  metadata only, no region data, no label maps.
- Catalog data must stay out of shared chunks: no Studio module may import
  the main site's content registry/catalog loaders. If a shared chunk would
  pull one in, that is an architecture bug (see §5 CI checks).
- Assets are addressed by slug under a versioned path and cached by their
  `rev` (contracts.md §2); a `rev` bump is a cache-busting event, not a
  filename change.

### 2.5 Dynamic subject/style hubs

- Subject and style hubs (e.g. `/studio/color-studio/subject/botanical/`)
  are **generated from published sheets**, never hand-authored lists.
- A hub counts only sheets with `webReady: true` (contracts.md §2.3).
- **Hubs with fewer than 12 `webReady` sheets are `noindex,follow`.**
  At ≥12 sheets the hub becomes indexable (`index,follow`) with a
  self-canonical. The count is computed at build/prerender time from the
  same manifest data the hub renders — never a hard-coded count.
- `print-only` sheets (pipeline.md §6) never count toward the 12-sheet
  threshold and never appear as colorable cards.

### 2.6 Studio social card asset (pending)

- The indexable `/studio/` entry route carries a dedicated Open Graph /
  Twitter card: `og:image` and `twitter:image` point at
  `https://nocharge.net/og/color-studio.png` (1200×630). The tags are
  prerendered into the static HTML by `scripts/prerender.mjs` from the
  `ogImage`/`ogImageAlt` fields on the `/studio/` SEO record in `src/site.ts`,
  so link unfurls render the card without client-side hydration.
- **The asset is not committed yet.** No real 1200×630 PNG has been provided,
  so no placeholder binary may be committed for it. `src/site.ts` and this
  section carry the TODO until a real asset lands.
- When the asset is provided: drop the real 1200×630 PNG at
  `public/og/color-studio.png`, then run
  `node scripts/generate-studio-og.mjs --check`, which verifies the file
  exists and matches the 1200×630 dimensions, and clears the TODO.

## 3. File layout (scaffold landed 2026-12-26)

```text
src/studio/
  StudioLayout.tsx        standalone shell (no SiteLayout, no AdSlot)
  studio.css              --st-* tokens, .studio-shell scope, ZERO global imports
  routes/
    StudioHome.tsx        /studio/
    ColorStudioHub.tsx    /studio/color-studio/
    ArtworkWorkspace.tsx  /studio/color-studio/art/{slug}/
  data/
    studioHubIndex.ts     hub metadata loader (metadata only)
    artworkManifest.ts    per-artwork regions.json loader (slug-scoped)
docs/studio/              this bundle (moved here in Phase 1)
public/studio/art/{slug}/ regions.json · label-map.png · outline.webp
public/og/color-studio.png  /studio/ social card (1200x630, pending — §2.6)
scripts/studio-*.mjs      isolation + link-integrity checks (CI)
scripts/generate-studio-og.mjs  per-sheet + hub social card checks
```

> Status after PR #2 + PR #3: `StudioLayout` and scoped `studio.css`
> are live; the PR #2 pilot promoted 4 `webReady` sheets (hub index,
> `public/studio/art/`); the PR #3 workspace engine (`src/studio/engine/`
> + real `ArtworkWorkspace`) implements the single-runtime hit-map desk
> — no SVG path, no server geometry. Artwork pages stay dynamic-only
> `noindex` until the hub reaches 12 webReady sheets (§2.5). Routes are
> registered in `src/App.tsx` (branching to `StudioLayout` instead of
> the main site layout), `src/entry-server.tsx`, and `src/site.ts`
> (noindex prerender records for `/studio/` and `/studio/color-studio/`).

## 4. Rendering model

- One runtime path only: RGB hit-map lookup + line-art overlay
  (contracts.md §3). There is no dual SVG/PNG engine and no server-side
  rendering of region geometry.
- Routes are prerendered like the rest of the site (static HTML shell +
  client hydration), but the workspace canvas itself is client-only:
  prerendered artwork pages show title/description/real links without JS;
  the interactive desk mounts after hydration.
- `Continue` strip (hub/landing): rendered only when IndexedDB actually
  holds a save (contracts.md §5). Server HTML never contains it; it appears
  client-side after a storage probe, hidden otherwise — no empty strip,
  no layout shift placeholder with visible chrome.

## 5. Enforcement (CI — wired in PR #1 scaffold)

CI checks for Studio (`scripts/studio-isolation-test.mjs`, npm
`test:studio`; this doc is their spec):

1. **Ad isolation** — zero banned ad strings (contracts in
   monetization-and-compliance.md §4) in any Studio source file, in the
   Studio route chunks, or in prerendered Studio HTML.
2. **CSS isolation** — no Studio source imports a main-site global
   stylesheet; `studio.css` defines only `--st-*` custom properties under
   its scope; no `--st-*` token defined outside `studio.css`.
3. **Link integrity** — every relative/internal link emitted by Studio
   routes resolves to a real route or asset; hub counts match the
   `webReady` manifest data used for `noindex` decisions.
4. **No catalog bleed** — workspace chunks contain no catalog-bundle
   markers (checked against the hub-index module boundary in §2.4).

A failing isolation check blocks the PR; it is never acceptable to
"temporarily" import `styles.css` into Studio to fix a layout bug.

## 6. Non-goals

- No accounts, backend, sync, or server storage (local-first only).
- No sharing of main-site navigation, search, or discovery chrome.
- No ads of any kind (see monetization-and-compliance.md).
- No `/demo/` staging imports — Studio is built directly on this repo.
