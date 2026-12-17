# In-Gameplay Adsterra Banner Architecture & Ad-Size Audit

**Status:** audit only — no code, CSS, config, or content was changed in this pass.
**Branch:** `arena/fd5ae0f6-nocharge` (from `main` @ `b15e652`).
**Method:** source reading + live measurement of the production build (`npm run build` → `dist/`, served by a static host emulator that mirrors GitHub Pages' exact-file → directory-index → `404.html` behaviour) in headless Chromium 158 via Playwright, at 320×568, 390×844, 844×390, 1280×800, 1440×900, DPR 1–2. Numbers below are measured, not estimated.

> **Follow-up (2026-12-08):** the audit's recommendations shipped (gameplay banner below the stage, full-screen stage wrapper). Living slot rules, unit keys, and the sandbox contract are maintained in [`ADVERTISING_STATE.md`](./ADVERTISING_STATE.md); counts in this audit are as-of dated snapshots and have since grown (four approved units with the 468×60 banner, 15 slot layouts with the printables placements).

---

## 0. Executive summary

| Question | Answer |
| --- | --- |
| Is there a full-screen mode to worry about? | **No.** Zero `requestFullscreen()` / `exitFullscreen()` / `fullscreenElement` calls exist in `src/`. The only `fullscreen` token in the repo is `allowFullScreen` on the YouTube trailer iframe. |
| Do standard games have a fixed-height stage that a banner would clip? | **No.** Standard arcade games are **in-flow DOM**, not fixed-height canvas. They already scroll gracefully; a banner above or below them simply lengthens the page. |
| Is there any ad inside a playable surface today? | **No** — and there is a test that enforces it. The nearest slot, `arcade-detail-companion`, sits *below* the stage. |
| Top or bottom for a gameplay banner? | **Below the stage (bottom), above the documentation.** It never covers a board, never sits between the player's thumb and the screen edge, and never competes with the browser toolbar. |
| What new Adsterra unit is actually needed? | **One:** a `468×60` banner. The existing `728×90` and `320×50` units already cover desktop and phone widths for this placement; no new `320×50` is required. |
| Biggest risk | Native `Fullscreen` does not exist yet, so **when it is added** it will clip any banner rendered outside the fullscreened element. Plan §5.4. |

**Measured container width available for a gameplay banner** (module inner width, i.e. stage width):

| Viewport | Stage / module width | Widest unit that fits | Unit selected by `resolveAdsterraUnit()` |
| --- | --- | --- | --- |
| 320×568 | **284 px** (module) → 248 px surface | 320×50 does **not** fit | **null** (252 px < 320 px creative) |
| 390×844 | **354 px** | 320×50 | **320×50** |
| 844×390 | **780 px** | 728×90 | **728×90** |
| 1280×800 | **1216 px** | 728×90 | **728×90** |

> At 320 px the existing `resolveAdsterraUnit()` returns `null` (252 px available < 320 px creative), so a 320-wide banner cannot be shown at 320 px viewports with today's padding. See §3.4 for the decision and §5.2 risk 4.

---

## 1. Map of game shells, stages and “full-screen”

### 1.1 In-scope vs. excluded routes

| Group | Route pattern | Component | In scope for gameplay ads? |
| --- | --- | --- | --- |
| Standard playable games | `/arcade/<slug>/` (28 published detail routes) | `src/pages/ContentPageRoute.tsx` → `src/templates/DetailPageTemplate.tsx` → `InteractiveModuleSlot` → lazy game module | **Yes** |
| Arcade hub / category | `/arcade/`, `/arcade/categories/<slug>/` | `src/pages/ArcadePage.tsx`, `src/pages/ArcadeCategoryRoute.tsx` | No — directory surfaces, out of scope |
| Narrative experiences | `/experiences/<slug>/` (5 slugs: `coosjoint`, `twosecondwitness`, `barn-road-chronicles`, `profivue`, `rideside`) | `DetailPageTemplate` with `entry.kind === 'experience'` | **No** |
| BRC specifically | `/experiences/barn-road-chronicles/` | `src/modules/experiences/BarnRoadChronicles.tsx` | **No** — hard-excluded |
| Tools + embeds | `/tools/<slug>/`, `/tools/<slug>/embed/` | `DetailPageTemplate` (`kind === 'tool'`) | **No** |

**How `/experiences/` is cleanly excluded — three independent, already-existing gates:**

1. **Section routing.** The router keys detail pages by section (`src/App.tsx:318-324`), so `kind` is decided before render: `arcadeDetail` vs `experienceDetail` vs `toolsDetail`. A gameplay slot keyed on `entry.section === 'arcade'` (or `entry.kind === 'arcade'`) cannot reach an experience.
2. **A dedicated branch in the template.** `src/templates/DetailPageTemplate.tsx:181-196` renders the arcade layout *only* for arcade entries. The BRC branch (`:219-226`) is a separate `InteractiveModuleSlot` with `allowedBreakpoints: []`, and `:312` explicitly skips the experience ad slot for `barn-road-chronicles`.
3. **A test that pins it.** `scripts/ad-placement-test.mjs:23-40` `expectedSlotIds()` returns `[]` for all five experience slugs and requires `['arcade-detail-companion']` for every `/arcade/<slug>/` route. Any new gameplay slot must be added to that function or the suite fails. This is the guard rail to extend — not bypass.

### 1.2 How gameplay viewport sizing actually works

There is **no** shared fixed-height game stage for standard games. Each game renders `<div className="interactive-module game-module phase4c-game phase4c-<id>">` (`src/modules/arcade/Phase4CGame.tsx:596`) or an equivalent, and the board inside is a **DOM grid**, not a canvas:

```tsx
// src/modules/arcade/Phase4CGame.tsx:596-607
<div className={`interactive-module game-module phase4c-game phase4c-${game}…`} …>
  <div className="module-scoreboard">…</div>
  <p className="module-live-status" role="status">…</p>
  <div className="phase4c-game-controls">…</div>
  <div className="phase4c-game-surface">…</div>
```

Consequences for an in-flow banner — this is the important part:

- **Nothing is `position: fixed` and nothing is `100dvh`-locked.** Verified: `.phase4c-game` is a normal block box; measured height at 390×844 is 845 px inside a 354 px-wide module, i.e. the game is *taller than the viewport and already scrolls*. There is no “available height” that a banner would have to recalculate — inserting a banner simply adds vertical flow.
- **No `ResizeObserver` drives the board.** The only `ResizeObserver` in the ad path is inside `AdSlot` (`src/components/AdSlot.tsx:36-47`) and it measures the ad's **own** container, so a banner cannot resize a board.
- **No `requestFullscreen()` anywhere.** A repo-wide grep returns one hit, `allowFullScreen` at `src/components/ClickToLoadYouTubeTrailer.tsx:31`. So today there is no full-screen state in which an outside-the-element banner could vanish.
- **The one in-flow fixed-height surface** is the BRC experience (`.brc-native-root`, sized by `barnRoadChroniclesGame.css`) — explicitly out of scope.

Measured module/stage geometry (production build):

| Viewport | `.interactive-module` width | `.phase4c-game-surface` | Page header | Where `arcade-detail-companion` sits |
| --- | --- | --- | --- | --- |
| 320×568 | 284 | 248 wide | 69 tall | y 2074 → 2170 (**below** stage, 96 tall) |
| 390×844 | 354 | 318 wide | 69 | y 1851 → 1947 |
| 844×390 | 780 | 727 wide | 75 | y 1776 → 1912 |
| 1280×800 | 1216 | 1154 wide | 85 | y 1813 → 1949 |

### 1.3 Where a gameplay banner would go

```
<div className="arcade-game-ad-layout">      ← DetailPageTemplate.tsx:181
  <InteractiveModuleSlot … />                ← the game (scoreboard → controls → board)
  <AdSlot slotId="arcade-detail-companion" />← existing slot, below the game
</div>
<div className="arcade-documentation">…</div>
```

`.arcade-game-ad-layout` (`src/styles.css:1239-1240`) is `display: grid; gap: 160px`, with the comment that the 160 px gap is the free-play separation. A new gameplay slot would be inserted **between** the module and the companion slot, or the companion slot would be re-purposed. Recommendation in §2.

---

## 2. Current Adsterra integration & slot architecture

### 2.1 Units and slots

`src/integrations/advertising.ts` — approved units, each with its own key and `https://bauval.org/22/<key>` script URL (three at the original audit; the `468×60` banner was approved and added with the Printables expansion, PR #73):

| Unit id | Size | Key |
| --- | --- | --- |
| `leaderboard-728x90` | 728×90 | `a199226578c2c0b962341e6036074857` |
| `banner-468x60` | 468×60 | `05341facdbdd1fd01334371a4430eb5b` |
| `rectangle-300x250` | 300×250 | `bbf27229842bc99d26b859e45478df34` |
| `mobile-leaderboard-320x50` | 320×50 | `40e152263863504f784358cd6dba0c2b` |

`AD_SLOT_LAYOUTS` declares 15 slot ids (10 at audit time, plus the gameplay banner and the four printables placements). The build currently reports **129 active Adsterra slots across 390 prerender routes** (a slot can appear on many routes; the figure changes whenever a route is added).

Each layout carries `pageType`, `zone`, `sizeClass`, `wideUnit`, `mediumUnit`, and a **reserved height** computed from the unit height plus a label allowance (`:209-248`):

```ts
desktopMinHeight: reservedHeightPx(desktopUnit),   // unit.height + AD_LABEL_ALLOWANCE_PX
mobileMinHeight:  reservedHeightPx(mediumUnit),
```

That reservation is what prevents layout shift — a gameplay slot must keep using it.

### 2.2 How a banner loads, sizes, and unmounts

`src/components/AdSlot.tsx`:

- **Loading.** No ad markup touches the host document. Each banner is one sandboxed `<iframe srcDoc={buildAdsterraIframeDocument(unit)}>` (`:79-93`). `buildAdsterraIframeDocument` (`advertising.ts:105-124`) writes the literal `atOptions` object and the delivery script **inside** the frame.
- **Sizing.** `AdSlot` waits for hydration, then a `ResizeObserver` measures `slot.clientWidth − 32` and calls `resolveAdsterraUnit()` (`advertising.ts:286-292`), which walks `[wideUnit, mediumUnit]` and returns the first unit whose **width** fits, else `null`. No width media query decides the creative — **the measured container does**. This is exactly the mechanism a gameplay slot should reuse.
- **Breakpoint swapping is measurement, not CSS.** Because `resolveAdsterraUnit()` returns `null` when the container is too narrow, no creative is ever cropped and no horizontal overflow is created. Hidden slots are **not** rendered at all (`{unit && <iframe …/>}`), so a hidden breakpoint costs no impression and fires no request. `[data-ad-status="inactive"]` is `visibility: hidden` (`styles.css:1231`) for the global kill-switch case only.
- **Unmount.** The observer is disconnected in the effect cleanup (`AdSlot.tsx:48`), and the `<iframe>` is keyed on `unit.size` (`:82`), so a resize that changes the chosen unit replaces the frame rather than mutating a live one. No `setInterval` refresh loop exists anywhere — units load once per mount.
- **Sandbox.** `AD_IFRAME_SANDBOX` grants `allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox` and **denies top navigation**; documented in `docs/ADVERTISING_STATE.md`.

### 2.3 CSP and the edge policy

There is **no CSP meta tag** in `index.html` — deliberately, and enforced: `scripts/ad-placement-test.mjs:388` asserts `index.html` ships no CSP meta tag “the edge header owns the policy”. CSP is an edge-header concern (`scripts/edge-header-test.mjs`, `docs/CLOUDFLARE_OWNER_CHECKLIST.md`), so a new banner needs **no** new `script-src`/`frame-src`/`connect-src` entry: the delivery host `bauval.org` is already allowed for every slot, and the creative runs in a `srcDoc` frame, not a new origin.

### 2.4 Full-screen behaviour — the real finding

Because **no full-screen mode exists**, the question “does the ad disappear in fullscreen?” has a precise answer: *there is nothing to disappear from yet*. But the architecture already dictates what will happen when full-screen is added:

- If full-screen is requested on the **game element** (`moduleRef.current.requestFullscreen()`), the browser renders only that element's subtree. Any `AdSlot` that is a **sibling** of the game (as `arcade-detail-companion` is) is **not painted**. The ad silently vanishes, and — worse — the layout the ad was reserving height for is gone, so the board jumps.
- If full-screen is requested on the **wrapper** `.arcade-game-ad-layout`, the ad stays visible but so does the 160 px gap and the whole column layout, which is not a full-screen experience.
- If a **CSS viewport-fill** pseudo-fullscreen is used instead (`position: fixed; inset: 0; z-index`), the ad stays in the DOM but is covered.

§5.4 specifies the only layout that survives all three.

---

## 3. Recommended banner sizes, breakpoints and slot IDs

### 3.1 What geometry actually allows

Available width for a gameplay banner = module inner width (`.interactive-module` minus its `clamp(18px,3vw,30px)` padding):

| Viewport | Module width | Minus `AD_SLOT_HORIZONTAL_PADDING_PX` (32) | Fits 728 | Fits 468 | Fits 320 | Fits 300 |
| --- | --- | --- | --- | --- | --- | --- |
| 320×568 | 284 | **252** | ✗ | ✗ | **✗ (252 < 320)** | ✗ |
| 360×640 | 324 | 292 | ✗ | ✗ | ✗ (292 < 320) | ✗ |
| 375×667 | 339 | 307 | ✗ | ✗ | ✗ | **✓ (307 ≥ 300)** |
| 390×844 | 354 | 322 | ✗ | ✗ | **✓** | ✓ |
| 414×896 | 378 | 346 | ✗ | ✗ | ✓ | ✓ |
| 520×700 | 484 | 452 | ✗ | ✗ | ✓ | ✓ |
| 667×375 | 631 | 599 | ✗ | **✓** | ✓ | ✓ |
| 844×390 | 780 | 748 | **✓** | ✓ | ✓ | ✓ |
| 1280×800 | 1216 | 1184 | ✓ | ✓ | ✓ | ✓ |
| 1440×900 | 1216 (max) | 1184 | ✓ | ✓ | ✓ | ✓ |

### 3.2 Recommendation: one new unit

**Create exactly one new Adsterra unit: `468×60` Banner.**

Why it is the only gap worth filling:

- **728×90 already covers** every viewport ≥ 844 px wide, and `AdSlot` already selects it by measurement.
- **320×50 already covers** 390–520 px viewports, and `AdSlot` already selects it.
- The **667–843 px band** (large phone landscape, small tablet portrait) currently falls to `320×50` — a 320 px creative centred in a 631–780 px container looks like a mistake. A `468×60` fills that band naturally.
- A `300×250` should **not** be put in gameplay: at 250 px tall it would consume 44 % of a 320×568 viewport's height and is the single largest accidental-tap surface. `300×250` stays editorial-only (`tools-*`, `guides-*`), as today.

Do **not** create: `160×600`/`300×600` skyscrapers (no column geometry in gameplay), `970×250` billboard (wider than the 1216 px content column after padding, and 250 px tall), any `300×250` gameplay variant, or sticky/anchor units (a sticky unit is exactly the control-covering failure mode this audit is meant to avoid).

### 3.3 Breakpoint → unit mapping (all by measurement, not media query)

| Container width after padding | Unit | Resulting on-screen height incl. label (`reservedHeightPx`) | Typical viewports |
| --- | --- | --- | --- |
| ≥ 1184 px | `leaderboard-728x90` | 136 px (90 + 46) | 1280, 1440, 1920 |
| ≥ 748 px | `leaderboard-728x90` | 136 px | 844×390, 820+ portrait |
| ≥ 599 px | **`banner-468x60` (new)** | 106 px (60 + 46) | 667×375, 768 portrait |
| ≥ 322 px | `mobile-leaderboard-320x50` | 96 px (50 + 46) — matches the measured 96 px companion slot | 390, 414, 520 |
| **< 322 px** | **none (reserved but empty)** | 0 | 320, 360 — see §3.4 |

### 3.4 The 320 px problem (must be decided)

At 320 px the available width is **252 px**, so with the existing 32 px horizontal padding no approved unit fits and `resolveAdsterraUnit()` returns `null`. Two honest options:

- **A (recommended): reduce the gameplay slot's padding only.** Give the gameplay slot `padding-inline: 8px` (dropdown `AD_SLOT_HORIZONTAL_PADDING_PX` to 16 for this slot), giving 268 px — still short of 320. Not sufficient alone.
- **B (recommended): leave 320 px empty.** The slot keeps its reserved height (no layout shift, no cropping), renders the `Advertisement` label and no frame, at the cost of one lost impression on the narrowest phones. This is consistent with the existing “a container narrower than every approved unit stays empty instead of cropping a creative” rule in `docs/ADVERTISING_STATE.md`.
- **C (not recommended): create a `250×50` custom unit.** Adsterra does not offer it as a standard display format and a non-standard size invites creative rejection.

**Decision to confirm before coding:** accept B (empty at ≤360 px) or approve C (new `250×50` unit). Default assumption in §5 is **B**.

### 3.5 Proposed slot IDs

Naming follows the existing `<surface>-<zone>` convention (`arcade-detail-companion`, `tools-detail-post-documentation`, `*-hub-footer`). Proposed:

| Slot id | Zone | Page type | Desktop unit | Medium unit | Placement |
| --- | --- | --- | --- | --- | --- |
| `arcade-gameplay-leaderboard` | `gameplay-stage-footer` | `arcade-detail` | `leaderboard-728x90` | `banner-468x60` | `mobile-leaderboard-320x50` (new `narrowUnit`) — directly **below** the game surface, above the documentation |

Because `resolveAdsterraUnit()` today walks exactly two units (`wideUnit`, `mediumUnit`), supporting three breakpoints means either:

- adding a **third field** (`narrowUnit`) and extending the resolver's walk, **or**
- making the slot's `mediumUnit = banner-468x60` and its `narrowUnit = mobile-leaderboard-320x50`.

Recommendation: add an optional `narrowUnit` to `AdSlotLayout` and extend `resolveAdsterraUnit()` to iterate `[wideUnit, mediumUnit, narrowUnit]`. This is additive; existing slots keep behaving identically.

---

## 4. Accidental-click protection, performance and isolation

### 4.1 Tap buffer (exact numbers)

Today the only separation is `.arcade-game-ad-layout { gap: 160px }` (`styles.css:1239`). That 160 px is generous, but it is **empty page background**, and it is the same 160 px the free-play separation relies on — it is not a designed touch buffer, and inserting a slot into that grid re-spaces both children. Recommended, for the gameplay slot only:

| Requirement | Value | Rationale |
| --- | --- | --- |
| Vertical separation from the lowest game control | **≥ 24 px of non-ad, non-control surface** | Material touch targets assume 8 px minimum; 24 px survives a 44 px thumb roll with the finger centred on the last control |
| Non-interactive buffer band | `padding-block: 24px` on the slot's own container, **outside** the `<aside>` border, so the `ad-slot` border is visibly distinct | A visible 1 px border plus 24 px gutter reads as “different region” |
| Ad frame inset | `padding-inline: 16px` minimum (existing) | Prevents edge-clipped creatives and edge-hugging taps |
| Label gap | keep `.ad-slot` `gap: 6px` between `Advertisement` label and frame | An unlabelled frame adjacent to a game board is the worst accidental-tap case |
| No overlap with fixed UI | the gameplay slot must **never** be `position: fixed`/`sticky` | a sticky banner over a board is a guaranteed mis-tap |
| Minimum distance from the viewport bottom edge | ≥ 12 px when the page is scrolled to the bottom | avoids the iOS home-indicator swipe zone |

Also required: **`overscroll-behavior: none` must not be added to the page** and the ad must not be given `touch-action: none` — a player must be able to scroll *past* a banner mid-game.

### 4.2 Frame rate and input focus

- **Frame rate.** Verified: `grep -rn requestAnimationFrame src/modules/arcade/` returns **zero hits** — every standard game is event-driven DOM (state → render), with no animation loop to starve. There is therefore no rAF budget for an iframe to steal. The banner is one `srcDoc` iframe with `loading="lazy"`, mounted below the stage, so it is never composited over the board. **Risk: low.** The real regression risk is *layout shift*, addressed by the existing reserved height.
- **Focus theft — a real, existing hazard.** `src/modules/arcade/Hangman.tsx:68-77` binds a **window-level** `keydown` listener and calls `preventDefault()` for every A–Z key. If focus moves into the ad iframe (which `allow-scripts allow-same-origin` permits), single-letter keys pressed by the player go to the ad document, and Hangman stops responding — the player sees a dead game. Mitigations, in order of preference:
  1. Make Hangman's listener ignore events whose `event.target` is not inside the game container (`event.currentTarget`/`closest('[data-game-id]')` check), instead of relying on `window`.
  2. Never autofocus the ad frame; keep the iframe `tabindex="-1"` and **out of the tab order** so keyboard players do not tab into the creative.
  3. Keep the banner *below* the game's last control, so a click on a game button cannot land in the frame.
  `TwentyFortyEight.tsx:344-349` already does the right thing — its handler is on the board element with `tabIndex={0}`, so it only fires when the board has focus. Use that as the pattern.
- **Never place the ad between the scoreboard and the board** — the two interactive strips would then have an iframe in the middle of a gesture path.

### 4.3 Embed / print / experience isolation

| Surface | Mechanism that already excludes ads | Action needed |
| --- | --- | --- |
| `/tools/<slug>/embed/` | `DetailPageTemplate.tsx:77-83` returns a dedicated `article.tool-embed-page` **before** any `<AdSlot>` is rendered; only the module and a watermark link are returned | **None.** Verified: embed HTML contains no `data-ad-slot` and the registry test asserts it. |
| `/experiences/*` (all 5) | `expectedSlotIds()` returns `[]` for the five experience slugs (`ad-placement-test.mjs:31-35`); BRC additionally skipped at `DetailPageTemplate.tsx:312` | **Extend the same test** so the new gameplay slot is `[]` for experiences and present for `/arcade/*`. |
| `@media print` | Verified: **zero** `@media print` rules exist in `src/styles.css` or `src/editorial.css` (the 5 `print` matches in `styles.css` are `.sum-sprint__*` selectors). Nothing is excluded from print today, so ad frames — existing and new — would print. | **New work, applies to all slots.** Add `@media print { .ad-slot, [data-ad-slot] { display: none !important; } }`. Also worth adding `@media print { .interactive-module, .brc-native-root { display: none !important; } }` so a printout is article text, not a screenshot of a board. |

---

## 5. Implementation plan and risks

### 5.1 Plan (smallest correct change)

1. **Dashboard:** create the `468×60` Adsterra unit; record its key. (Only new asset needed.)
2. `src/integrations/advertising.ts`
   - add `'banner-468x60': createAdsterraUnit('468x60', 468, 60, '<key>', '468×60 banner')` to `ADSTERRA_UNITS`;
   - add optional `narrowUnit?: AdsterraUnitId` to `AdSlotLayout`, and `'arcade-gameplay-leaderboard'` to `AD_SLOT_LAYOUTS` with `pageType: 'arcade-detail'`, `zone: 'gameplay-stage-footer'`, `sizeClass: 'game-companion'`, `wideUnit: 'leaderboard-728x90'`, `mediumUnit: 'banner-468x60'`, `narrowUnit: 'mobile-leaderboard-320x50'`;
   - extend `resolveAdsterraUnit()` to walk `[wideUnit, mediumUnit, narrowUnit]` (existing slots unaffected);
   - set `mobileMinHeight` from the **tallest** of the narrow units so the reservation never under-estimates.
3. `src/templates/DetailPageTemplate.tsx` — insert `<AdSlot slotId="arcade-gameplay-leaderboard" />` immediately after `<InteractiveModuleSlot … />` inside `.arcade-game-ad-layout`, and keep `arcade-detail-companion` where it is.
4. `src/styles.css` — add the 24 px buffer band and the print exclusion from §4.1/§4.3.
5. `scripts/ad-placement-test.mjs` — extend `expectedSlotIds()` (arcade detail now expects **two** slots in document order) and add assertions that `/experiences/*`, `/tools/*/embed/`, and `/tools/<slug>/` render **zero** gameplay slots.
6. `docs/ADVERTISING_STATE.md` — add the unit + slot row and update the “no ad frame is mounted inside a playable game surface” claim to “no ad frame is mounted inside a playable game surface; the leaderboard sits below the stage”.

### 5.2 Risks, ranked

| # | Risk | Severity | Mitigation |
| --- | --- | --- | --- |
| 1 | **Fullscreen addition later silently hides the banner** (§2.4) | High | Decide now: fullscreen targets `.arcade-game-ad-layout` *minus* the ad, and the ad is rendered **outside** the fullscreened element with a documented “banner hidden in fullscreen” state — never a partially-cropped frame |
| 2 | *“No ad frame inside a playable surface”* is asserted in `docs/ADVERTISING_STATE.md` and enforced by `ad-placement-test.mjs` | High | The slot must be a **sibling below** the module; update both the doc sentence and the test together, and keep the `gap` ≥ 24 px buffer |
| 3 | Focus theft in Hangman (window `keydown`) | Medium | §4.2 mitigation 1; add an ad-frame test that tabs through the page and asserts the iframe is not reachable |
| 4 | 320 px viewport shows nothing (252 px < 320 px creative) | Medium | Accept empty-reserved, or approve a `250×50`. Decide before coding (§3.4) |
| 5 | Impression loss vs. layout shift | Medium | Keep `reservedHeightPx()` reservations; never let the slot collapse after `resolveAdsterraUnit()` returns null |
| 6 | `sizeClass: 'game-companion'` styling may imply the old 160 px gap | Low | Give the new slot its own `ad-slot--arcade-gameplay-leaderboard` class rather than reusing the companion class |
| 7 | Mobile browser toolbar + banner + game = three stacked regions | Low | Banner is in flow, below the stage: the toolbar can collapse without moving the ad relative to the board |

### 5.3 Open questions for the owner

1. Approve the `468×60` unit creation (and its key), or restrict gameplay to the existing `728×90` + `320×50` pair (simplest, leaves 667–843 px with an undersized creative)?
2. At ≤ 360 px: empty reserved slot, or a non-standard `250×50`?
3. Should the existing `arcade-detail-companion` stay in addition to the new gameplay slot (two banners on one page) or be replaced by it?
   **Resolved:** replaced. Both slots resolved the same 728×90 key and rendered back to back, so game pages now carry the gameplay banner only (`arcade-detail-companion` is removed from the registry).
4. Is fullscreen planned? If yes, §5.2 risk 1 must be settled **before** the slot ships.

### 5.4 Fullscreen contract to adopt (when fullscreen is built)

```
[fullscreen element]  = .game-shell              (game + controls only)
[sibling, not painted] = .arcade-game-ad-layout > .ad-slot   ← banner hidden in fullscreen
[on exit]              = banner returns, height already reserved, no reflow
```

Never put the ad **inside** the fullscreened element: a full-bleed 728×90 over a 390×844 portrait fullscreen would consume ~11 % of the height and sit directly above the player's thumbs. A hidden-but-reserved banner is the correct trade.

---

## 6. Evidence index

| Claim | File:line |
| --- | --- |
| No `requestFullscreen` anywhere | repo-wide grep → only `src/components/ClickToLoadYouTubeTrailer.tsx:31` (`allowFullScreen`) |
| Four approved units (PR #73 added `banner-468x60`) | `src/integrations/advertising.ts` (`ADSTERRA_UNITS`) |
| Fifteen slot layouts (audit-era ten + gameplay banner + four printables slots) | `src/integrations/advertising.ts` (`AD_SLOT_LAYOUTS`) |
| Measurement-based unit selection | `src/integrations/advertising.ts:286-292`, `src/components/AdSlot.tsx:36-47` |
| Reserved heights | `src/integrations/advertising.ts:209-248` |
| Sandboxed iframe + `srcDoc` | `src/components/AdSlot.tsx:79-93`, `src/integrations/advertising.ts:105-124` |
| No CSP meta (edge owns policy) | `scripts/ad-placement-test.mjs:388` |
| Arcade slot placement (below stage) | `src/templates/DetailPageTemplate.tsx:181-196` |
| Experience/BRC exclusion | `src/templates/DetailPageTemplate.tsx:219-226`, `:312` |
| Embed returns before any ad | `src/templates/DetailPageTemplate.tsx:77-83` |
| Slot-id expectations (incl. experiences `[]`) | `scripts/ad-placement-test.mjs:23-40` |
| 160 px ad gap | `src/styles.css:1239-1240` |
| Ad slot box model + label | `src/styles.css:1213-1238` |
| Hangman window-level `keydown` | `src/modules/arcade/Hangman.tsx:68-77` |
| 2048 board-scoped `keydown` (correct pattern) | `src/modules/arcade/TwentyFortyEight.tsx:344-349` |
| Standard game root element | `src/modules/arcade/Phase4CGame.tsx:596-607` |
| 129 slots / 390 routes (2026-12-08; 62/366 at audit time) | `npm run test:ads-placement` output |
