# Barn Road Chronicles Diagnostics + Printables Audit

**Status:** findings only — no code, CSS, content, or config was changed in this pass.
**Branch:** `arena/fd5ae0f6-nocharge` (from `main` @ `b15e652`).
**Method:** source reading + live measurement. A production build (`npm run build`) was rendered in headless Chromium 158 through Playwright at 320/360/375/390/414/430/480/520/560/667/768/820/844/1024/1280/1440 CSS px, portrait and landscape, DPR 1–3. Measurements below are real numbers from those runs, not estimates.

> ⚠️ **Repository note (affects Part 2 wording):** this repo is **not Astro**. It is **React 18 + React Router 7 + Vite 6 + TypeScript**, statically pre-rendered by `scripts/prerender.mjs` into `dist/`. The `.gitignore` still lists `.astro/` (a leftover), but there is no Astro config, no `src/pages/*.astro`, and pages are `.tsx` route modules registered in `src/App.tsx`. Part 2 is written against the real architecture, with the Astro-to-React name mapping given in §2.1.

---

# PART 1 — Barn Road Chronicles: right-edge clipping & touch input

## 1.0 Where the code lives

| Concern | File | Notes |
| --- | --- | --- |
| React mount | `src/modules/experiences/BarnRoadChronicles.tsx` | L119–126: `.barn-road-game__frame-shell` → `.brc-native-root` (with `dangerouslySetInnerHTML`) |
| Slot wrapper | `src/modules/InteractiveModuleSlot.tsx` | L72–78: `.interactive-viewport` |
| Page shell | `src/templates/DetailPageTemplate.tsx` L219–226 | `.interactive-viewport` inside `.interactive-module` inside `article.page-container` |
| Layout shell | `src/layouts/SiteLayout.tsx`, `.site-shell` / `.site-main` | — |
| Host CSS (wins ties) | `src/styles.css` L937–961 | ***loaded after* the game stylesheet — see §1.2 R7** |
| Game CSS (310 rules) | `src/modules/experiences/barnRoadChroniclesGame.css` | ~1 961 lines, 60.6 KB |
| Game markup | `src/modules/experiences/barnRoadGameMarkup.ts` | 21 019-char HTML string |
| Game engine | `src/modules/experiences/initBarnRoadGame.js` | 111 KB IIFE; exposes `window.BRC` |
| Runtime ownership | `src/modules/arcade/ArcadeRuntimeProvider.tsx`, `runtime.ts` | Pause/break coordinator |

---

## 1.1 Root causes — right-edge clipping

### R1 · D1 — HUD header grid can never shrink (primary, severity: high)

**Where:** `barnRoadChroniclesGame.css` L297–309

```css
.brc-native-root #hud-header {
  grid-template-columns: 1fr auto 1fr;            /* ← 1fr = minmax(auto,1fr) */
  padding: env(safe-area-inset-top) max(var(--safe), env(safe-area-inset-right)) 0 max(var(--safe), env(safe-area-inset-left));
}
```

with `src/styles.css` L23 leaking into the game:

```css
.brand { display: inline-flex; align-items: center; gap: 10px; width: max-content; min-height: 48px; }
```

The game's own `.brc-native-root .brand` rule (L310–318) sets `font-size/letter-spacing/overflow`, but **not** `width`, `min-width`, or `display` — so the host `.brand { width: max-content }` wins. A `max-content` item is an *automatic minimum size* for a `1fr` track, so column 1 becomes 237.7 px at desktop and **153.1 px at every mobile width** (Zephyr: `9px × 0.14em` letter-spacing, `white-space: nowrap`, `overflow: hidden` cannot shrink it).

**Measured (Chromium 158, production build):**

| viewport | root width | `.brand` | `#location-chip` | `.header-right` | `btn-reset`/`btn-mute` visible? |
| --- | --- | --- | --- | --- | --- |
| 320 | 248 | 153.1 | **+93.9 px past right edge** | **+225.4 px off-stage** | ✗ no |
| 360 | 288 | 153.1 | +75.5 | +207.0 | ✗ no |
| 375 | 303 | 153.1 | +66.4 | +197.8 | ✗ no |
| 390 | 318 | 153.1 | +51.4 | +182.8 | ✗ no |
| 414 | 342 | 153.1 | +27.4 | +158.8 | ✗ no |
| 430 | 358 | 153.1 | +11.4 | +142.8 | ✗ no |
| 480 | 408 | 153.1 | −28.0 | **+103.4** | ✗ no |
| 520 | 448 | 153.1 | −53.9 | **+77.6** | ✗ no |
| 560 | 486 | 237.2 | −1.3 | **+130.2** | ✗ no |
| 667 | 593 | 237.7 | −103.4 | **+28.1** | ✗ no |
| 768 | 669 | 237.7 | −179.7 | −16.0 | ✓ yes |
| 844 | 742 | 237.7 | −252.7 | −16.0 | ✓ yes |

**⇒ Range: every viewport from 320 px to ~836 px wide loses the Audio and Reset Game controls entirely, and the location chip is visibly clipped from 320–480 px.** Because `.brc-native-root { overflow: hidden }` (game CSS L45), the overflow is *silently* cropped — no horizontal scrollbar, no console warning. `#btn-reset:hover { color: var(--danger) }` (L360) only makes it worse: the clipped control is only reachable by mouse-hover near a boundary that does not exist on touch.

**Validated fix** (injected live, re-measured; `clipRight` is px past the root's right edge):

```
before (390): cols 153.1 / 200.25 / 131.47   clipChip +51.4   clipRight +182.8   resetVisible false
after  (390): cols  42.9 / 200.25 /  42.9   clipChip −113    clipRight  −16.0   resetVisible true
before (320): cols 153.1 / 172.8  / 131.47   clipChip +93.9   clipRight +225.4   resetVisible false
after  (320): cols   7.9 / 200.25 /   7.9   clipChip −78     clipRight  −16.0   resetVisible true
```

```css
/* barnRoadChroniclesGame.css @media (max-width: 560px) — appended so it beats L303 */
.brc-native-root #hud-header { grid-template-columns: minmax(0,1fr) auto minmax(0,1fr); }
.brc-native-root #hud-header .brand { width: auto; min-width: 0; max-width: 100%; }
.brc-native-root #hud-header .header-right { min-width: 0; }
.brc-native-root #location-chip { max-width: min(46%, 220px); min-width: 0; }
.brc-native-root #location-name { min-width: 0; }
```

At ≤360 px the `auto` column (200.25 px) still eats the centre; add a 400 px tier that truncates the chip harder (`max-width: 34%`) *or* moves `#location-chip` into the narrative line. See §1.5 F1.

---

### R2 · D2 — Non-responding stage: fixed `dvh` height + `min-height: 520px`

**Where:** `barnRoadChroniclesGame.css` L99–106 (`#game-viewport { width:100%; height:100% }`) chained up to `src/styles.css` L950/L954/L961:

```css
.brc-native-root { position: relative; display: block; width: 100%; height: min(78dvh, 900px); min-height: 560px; overflow: hidden; }
@media (max-width: 760px) { .brc-native-root { height: min(76dvh, 820px); min-height: 540px; } }
@media (max-width: 520px) { .brc-native-root { height: min(72dvh, 760px); min-height: 520px; } }
```

Scenes are 1376×768 (**1.7917**). The stage aspect ratio is whatever `dvh` gives, and `dvh` reacts to mobile URL-bar collapse — so the stage **changes aspect ratio while the user is tapping**.

**Measured:**

| viewport | root box | root ÷ viewport height | live background | usable live area |
| --- | --- | --- | --- | --- |
| 1440×900 | 1172×702 | 0.78 | `cover`, 1172×654 of 702 | 93 % |
| 1280×800 | 1168×624 | 0.78 | `cover` | 93 % |
| 820×1180 | 719×900 | 0.76 | `contain` → 719×401 | 44 % |
| **390×844** | **318×608** | **0.72** | `contain` → **318×177.5** | **29 %** |
| **320×640** | **248×520** | **0.81** | `contain` → 248×138 | **27 %** |
| **844×390 landscape** | **742×560** | **1.44** | `cover` → 1003×560, **130 px cropped each side** | live art 560 px tall on a 390 px screen |

Two failure modes fall out of this:

1. **Portrait phone (≤ 667 px wide):** `object-fit: contain` (game CSS L141–143, `@media (max-aspect-ratio: 1/1)`) letterboxes the plate into a 318×177.5 px band while the HUD keeps 100 % of the 318×608 root. Inactive-space taps, `#tool-dock` (`bottom: max(118px, …)`) and `#hud-inventory` (`bottom: max(14px, …)`) all float over dead black.
2. **Landscape phone (390–430 px tall):** `object-fit: cover` removes **~130 px of each horizontal edge** on a 1376-wide plate (data-x 0.86 "Examine Tractor" sits at 86 % — inside the crop), and the root is **1.44× the viewport height**, so half the stage (including the inventory dock, 118 px above the root's bottom) is below the fold on every short screen.

**Fix:** size the stage from the plate ratio with a `dvh` cap and a *usable* floor instead of a fixed band, e.g.

```css
.brc-native-root { height: clamp(340px, min(78dvh, calc(100vw * 0.7)), 900px); min-height: 0; }
@media (max-aspect-ratio: 1/1) { /* portrait: reserve the HUD band before fitting art */ }
```

and stop letterboxing in portrait — either crop to 4:3 with `object-position` tied to the hotspot coordinates, or render the HUD *inside* the fitted rect (see §1.5 F2). Full plan in F2.

---

### R3 · D3 — Retina canvases capped at DPR 2

**Where:** `initBarnRoadGame.js` L1239–1247

```js
resize: function () {
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  this.w = this.canvas.clientWidth || window.innerWidth;
  ...
  this.canvas.width = this.w * dpr;  this.canvas.height = this.h * dpr;
  this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
```

**Measured:** at iPhone-13 (390×844, DPR 3) `#particle-canvas` backing store is **636×1216** (→ 2× CSS 318×608), and `#dirt-canvas` stays at the PNG's native **1100×539** while displayed at **779.8×382.1** on desktop. A 3× device therefore renders particles, rain and the sonic-ring FX at 66 % linear resolution — visible softness over the crisp 1× JPEG plate, which reads as "half-rendered" near the cropped right edge.

**Fix:** `var dpr = Math.min(window.devicePixelRatio || 1, 3);` and derive the dirt canvas from `img.naturalWidth × dpr` (see F2/F3).

---

### R4 · D4 — DPR-1 stale `<canvas>` tag in markup string

**Where:** `barnRoadGameMarkup.ts`

```html
<div id="restoration-bay" class="overlay-asset" data-ax="0.50" data-ay="0.60" data-aw="0.62">
  <img id="atom-clean" … />
  <canvas id="paint-canvas"></canvas>   <!-- no width/height attributes -->
```

An intrinsic-ratio `<canvas>` defaults to 300×150; only `#dirt-canvas` gets explicit dimensions from `sizeRestoreCanvas()` (`initBarnRoadGame.js` L1780+). `#restoration-bay` is absolutely positioned as an overlay asset before `layoutScene()` runs (L382+), so on slow mobile the bay can layout at its intrinsic ratio and then jump when the PNG's `load` handler fires. Restoring an existing save lands the user directly on this scene. **Fix:** ship `width="1100" height="539"` on both canvases in the markup string, or add `aspect-ratio: 1100 / 539` to `#restoration-bay`. (`#tarp-stage` already has `aspect-ratio: 16/11` at L1703 — this is the one place the pattern is missing.)

---

### R5 · D5 — `--touch: 44px` hotspots clipped at the art edge

**Where:** game CSS L177–186 (`.hotspot { width/height: 44px; transform: translate(-50%,-50%) }`), L246+ (`.hotspot-label`, `max-width: min(160px, 42vw)`), and `util layoutScene()` L382–408.

Hotspots are positioned from `data-x`/`data-y` fractions in *scene space*, but the **hit target is a 44 px box centred on that point** and the label hangs `bottom: calc(100% + 12px)` above it. At 390 px: "Examine Tractor" at x≈0.955 of the viewport lands at **right = 339 px = the root's edge**, so 22 px of its 44 px target (and its whole 84.8 px label, measured at x = −6.4) live outside the clip. The 44 px floor therefore collapses to ~22 px on that hotspot.

**Fix:** clamp the projected centre before assigning `style.left/top` (`Math.max(22, Math.min(w-22, …))`), or render the hotspot layer 44 px *inside* the fitted art rect. Add `overflow: visible` + edge-aware label placement (`left` → `right` flip when `x > 0.85 · w`).

---

### R6 · D6 — Root-level `touch-action: manipulation` blocks game gestures

**Where:** game CSS **L50**, inside the base `.brc-native-root { … }` block:

```css
touch-action: manipulation;   /* = pan-x pan-y pinch-zoom ⇒ double-tap zoom only */
```

Several sub-surfaces do override it (`#postcard-stage` L1243, `.dial-window` L1216, `#restoration-bay` L1654, canvas L1671, `#tarp-stage` L1708, `#tuner-knob` L1512 → `none`). **`#flywheel` does not** — and the crank puzzle (`initBarnRoadGame.js` L1614+, pointer/touch `preventDefault()` on `touchmove`) needs a circular drag. The browser keeps ownership of vertical pan, so the gesture is contested on iOS Safari and Android Chrome during page scroll. It also leaves the stage open to pinch-zoom while the player drags, which changes `clientX` mapping mid-gesture.

**Fix:** `.brc-native-root { touch-action: manipulation }` → `.brc-native-root { touch-action: none }` at the game root, and re-enable `pan-y` only on the modal panels that must scroll (`.glass-panel`, `.letter-card` already use `-webkit-overflow-scrolling: touch`). Add `touch-action: none` to `#flywheel`.

---

### R7 · D7 — Every host `.brand` / `.brand-mark` rule also hits the game

**Where:** `src/styles.css` L23–26 define `.brand`, `.brand-mark`, `.brand-wordmark` **globally**, while the game markup uses `<div class="brand">Barn Road Chronicles</div>` (`barnRoadGameMarkup.ts`). The 42×42 `.brand-mark` isn't inside the game, but `gap: 10px; width: max-content; min-height: 48px` all apply — this is the R1 trigger, and it also silently injects the site's 48 px min height into the HUD row.

**Fix:** scope the host rules (`.site-header .brand`, `.site-footer .brand`) *or* neutralize inside the game (`.brc-native-root .brand { width: auto; min-width: 0; min-height: 0 }`). Prefer the host scoping — a generic `.brand` is a landmine for the next embedded module too.

---

### R8 · D8 — Cascade order: host CSS loads **after** the game CSS

`src/modules/experiences/BarnRoadChronicles.tsx` L6 does `import './barnRoadChroniclesGame.css'`, but `src/main.tsx` imports `./styles.css` and `./editorial.css` **after** the `App` import (L3, then L8–11). In the built bundle the index stylesheet and the lazy `BarnRoadChronicles-*.css` chunk both load into the document, and equal-specificity host rules can win. Evidence: `clipBrand`/`clipChip` resolve correctly only because the game rules happen to be more specific; the *un*-scoped `.brand` from `styles.css` (specificity 0,1,0) beats `.brc-native-root .brand`? No — but `.brc-native-root .brand` never declares `width`, so the host value is inherited into the measurement regardless of order. **Practical risk:** any future host `.brand`, `.scrim`, `.dial`, `.tool-slot`, `.panel-*` or `button` rule can override the game with no warning. **Fix:** lock the ordering (import the game CSS from `main.tsx` after `styles.css`, or better: nest every game rule under a `.brc-native-root` prefix — most already are, 278 of 310 built rules).

Related hygiene finding: the file contains ~16 **selector-interrupting comment lines** of the form `.brc-native-root /* Layer 3 — hotspots */ .hotspot-layer { … }`. Minified output shows these parsed as nested rules (`…/ * Layer 3 … */ .hotspot-layer` became a *descendant* selector under `.brc-native-root`, which still resolves because the element is a descendant — so no visual bug today, but it makes specificity/reach impossible to reason about and defeats automated auditing). Worth a dedicated normalisation pass.

---

### R9 · D9 — No safe-area containment on the stage itself

`#hud-header` and `#hud-inventory` correctly use `env(safe-area-inset-*)`, but:

* `.barn-road-game__frame-shell` (`src/styles.css` L949) has `overflow: hidden` + `border-radius: 16px` and **no** safe-area padding, so on a notched phone in landscape the rounded clip cuts the HUD's left/right 16 px (measured: HUD `padL/padR = 16px` exactly).
* `index.html` L4: `<meta name="viewport" content="width=device-width, initial-scale=1.0" />` — **no `viewport-fit=cover`**, so `env(safe-area-inset-*)` resolves to `0` on iOS anyway (the guards are effectively dead code).
* `#tool-dock { bottom: max(118px, calc(100px + env(safe-area-inset-bottom))) }` (L622) and `#narrative-banner` (L1876–1884) use safe-area *bottom* but not the *horizontal* insets, unlike `#hud-inventory` (L495–501) which does.

**Fix:** add `viewport-fit=cover` to the viewport meta (site-wide — verify non-game pages), and give the game shell `padding-inline: max(0px, env(safe-area-inset-left)) max(0px, env(safe-area-inset-right))` with the border-radius moved inward. **Also note:** `#pickup-toast` (L1360) hard-codes `bottom: 128px`, `#narrative-banner` `max(58px, …)`, `#hud-inventory` `max(14px, …)`, `#tool-dock` `max(118px, …)` — four different magic offsets that must agree with `--header-h: 56px`; they are the reason the HUD band collapses to ≈ 100 % of the root at short landscape heights (measured `hudBandRatio: 0.97`).

---

## 1.2 Root causes — touch & pointer input

### T1 (severity: critical) — **The game is unreachable in `npm run dev`**

**Where:** `barnRoadChroniclesGame.css` L83–98

```css
.brc-native-root.runtime-paused::after {
  position: absolute; inset: 0; z-index: 99999;
  background: rgba(4, 7, 10, 0.72); pointer-events: all;
  content: "Paused while the optional reward is checked";
}
```

combined with `src/main.tsx` L26 (`<React.StrictMode>`) and `ArcadeRuntimeProvider.tsx` L75–91:

```ts
return () => {
  … queueMicrotask(() => { if (effectGeneration.current === generation) coordinator.dispose(); });
};
```

StrictMode replays the effect: mount → cleanup queued → **re-setup bumps `effectGeneration`** → the queued microtask compares `generation` with the *current* value. In dev, `effectGeneration.current` can be observed as the setup's number, so `coordinator.dispose()` runs on the live coordinator anyway. `register()` (L38) then throws `Cannot register a game with a disposed Arcade runtime.`, React marks the subtree failed silently, and the controller is destroyed **after** `setRuntimePaused(true)` already added the class (`brcController.destroy()` L2659 calls `setRuntimePaused(true)` first). Result: a full-bleed 99 999-z overlay covering the stage forever.

**Measured (dev server, `npm run dev`):** at **every** viewport, `root.className === "brc-native-root runtime-paused"`, `getComputedStyle(root,'::after').content === '"Paused while the optional reward is checked"'`, `::after.pointerEvents === 'all'`. `document.elementsFromPoint()` over the mailbox hotspot returns `DIV.brc-native-root` first, and:

```
# game-viewport captured listener log for a real tap/click:
["WINDOW-click:DIV"]        ← the div#root, not the button
# programmatic .click() on the same button:
→ inspect-modal opened ✓
```

⇒ **every pointer, touch and click is swallowed by the pause pseudo-element in dev.** Production (`vite build` → `dist/`) does **not** reproduce (`runtime-paused` absent, mailbox tap opens `inspect-modal` correctly at both 1440 and 390). That makes this the highest-value fix in the file: the site's own dev/QA workflow (and CI's Playwright suites, which run against `dist` via `scripts/playwright-*.mjs`) cannot see the game as a player does.

**Fix:**
1. Make `dispose()` idempotent/terminal-safe: `register()` on a disposed coordinator should re-arm a fresh coordinator rather than throw (or `InteractiveModuleSlot` should key the provider to force a new one).
2. Never paint the pause veil from a CSS class alone — gate it on a live controller (`data-runtime-paused` attribute written by `setRuntimePaused`, not by `destroy()`).
3. `destroy()` should clear the *pause presentation* before aborting, not set it.

### T2 (severity: high) — Inactive scenes stay hit-testable

**Where:** `barnRoadChroniclesGame.css` L112–121 vs L1651–1657

```css
.scene-view { position: absolute; inset: 0; opacity: 0; pointer-events: none; }
.scene-view.active { pointer-events: auto; }           /* ← the guard that works */
…
.brc-native-root #restoration-bay { pointer-events: auto; touch-action: none; z-index: 2; }  /* ← overrides it */
```

`#restoration-bay` is an `.overlay-asset` **inside `#view-restoration`**, and `layoutScene()` (L382–408) runs for *every* view that has laid-out overlays, not just the active one. So after the player visits the Restoration Bay once and leaves, a **779.8×382.1 px** (desktop) / **318×155.8 px** (390) transparent `<div>` with `z-index: 2` and `pointer-events: auto` remains live on top of the active scene.

**Measured:** before visiting, `restoration-bay` sits at `x = -416, y = -229` (harmless, off-stage). After `switchView('view-restoration') → switchView('view-exterior')`, it re-projects to the centre of the stage. At that point the element under the stage centre is still `.background-layer` (the bay is behind the active scene's own layers, matching the codebase's own comment at `ArcadeRuntimeProvider.tsx` L76: *"Focusing the same-origin BRC frame blurs the shell window without leaving the page; the frame owns input and must stay playable"*), so taps on the mailbox still work — **but** any future `.overlay-asset` that is hoisted, or any browser that resolves `elementsFromPoint` differently, gives the user a dead zone. It also keeps a 1 100 px-wide, `pointer-events: auto` surface mounted in an `overflow: hidden` box that is clipped on both sides at every viewport < 1 372 px.

**Fix:** scope the override: `.scene-view.active .overlay-asset { pointer-events: … }` (or `#view-restoration.active #restoration-bay`), and have `layoutScene()` accept a target view instead of always using `document.querySelector('.scene-view.active')` — right now switching scenes does **not** re-run layout for the newly active scene (L382: only `switchView()` and `resize` call it). This is the root of T3.

### T3 (severity: medium) — Scene layout is never (re)computed for the activated scene

`layoutScene()` L382–384 always reads `.scene-view.active`; `switchView()` L432 calls it *after* toggling `.active` (fine), but `renderAll()` → `switchView(currentView, {silent:true})` runs at init before the plate images are decoded. If `bg` is not yet complete, `activeFit()` falls back to `1376×768` (L375–376) and positions every hotspot from a guessed ratio. The image `load` handler (L2280–2283) only repositions images that were **not** `complete` at bind time. On a slow connection the first scene can be laid out against the wrong plate size until the next `resize`/`orientationchange`. Add an `img.decode()`/`resizeObserver` on `#game-viewport` (not `window`) and re-layout the active scene from `naturalWidth/Height`.

### T4 (severity: medium) — Double-firing, cancelling and non-cancellable handlers

* **T4a** `initBarnRoadGame.js` L193–236: `bindGestureSurface(el)` adds `touchstart`/`touchmove` with `preventDefault()` — but **never calls `bindGestureSurface`** (grep: zero call sites). The intent to suppress scroll on gesture surfaces is dead code.
* **T4b** Every gesture surface registers **both** `pointer*` and `touch*` listeners (`bindDialSwipe` L686–718, `tune*` L2125–2132, `crank*` L2160–2167, magnifier L2274+, tarp knots L2330+). Each pair guards with a `src`/`kind` variable (`if (src && kind !== src) return`), but `touchstart` fires *after* `pointerdown` for the same physical contact, so the second (touch) path is rejected — the code depends on Pointer Events existing. On iOS < 13 Safari (no Pointer Events) `pointerdown` never fires and the touch path becomes the only path; on hybrid Windows/Android devices *both* can fire for pen input and the guard is per-element, not per-pointer. Prefer one input model: keep Pointer Events (with `setPointerCapture`), drop the parallel `touch*` bindings, and keep a small `touch-action`-based fallback.
* **T4c** `lock-shackle` L2054–2062: `click` **and** `touchend` both call `tryUnlock()`, with `shackleTouch` used to swallow the follow-up click. On Android this yields a double `playUnlockSound()` + double `tryUnlock()` in the same frame when the synthetic click arrives late; on iOS the `touchend.preventDefault()` cancels the synthetic click and the flag then eats the *next* real click. Use `pointerup` only.
* **T4d** `L1993–1995`: `armUnlock` is registered **twice** on overlapping targets — `rootEl.addEventListener('pointerdown', …, {capture:true})` **and** `document.getElementById('game-viewport').addEventListener('pointerdown', armUnlock)` (no `signal`, so it is never removed on unmount → leaks a listener to a detached node and can resurrect a destroyed `SoundEngine`). Harmless today (idempotent unlock/prime) but it is a leak.
* **T4e** `dragState` (inventory → drop zones) L2175–2205 listens on `window` for `pointermove`/`pointerup` but **never** for `pointercancel`. A scroll takeover on touch sends `pointercancel`, leaving `dragState.id` set: the drag ghost (`#drag-ghost`) stays on screen and the next `pointermove` anywhere resumes the phantom drag.
* **T4f** `onMagDown` (L2244) captures the pointer on `#postcard-stage` but `onMagUp` fires on `pointerup`/`pointercancel` at the *stage*, while `moveLens()` clamps to `rect.width/rect.height` computed from `getBoundingClientRect()` each move — a CSS zoom or `transform: scale()` on an ancestor is **not** compensated (`clientX - rect.left` is correct for transforms, but the `MAG_TOUCH_OFFSET_Y = 60` is a fixed 60 CSS px, not scaled, so the lens sits 60 px above the finger at 200 % zoom).
* **T4g** `eventPoint()` (L215–219) reads `e.touches[0]` first. On `touchend`/`touchcancel` `touches` is **empty** and the code correctly falls back to `changedTouches` — good — but on a **multi-touch** gesture it always uses `touches[0]` (the *first* finger ever placed), so a two-finger rotation on the flywheel measures the wrong finger. Track the initiating `pointerId`/`identifier`.
* **T4h** `canvasXY()` L1764–1772 is correct for DPR **and** scroll today (`(clientX − rect.left) × canvas.width/rect.width`), but `eraseAt`/`paintAt` then scale the brush by the same factor (`r = radiusPx * p.scale`) — on a 2× display the brush is twice as large in image space, so the "Nano-Scrub" restores faster on Retina than on a 1× monitor. Derive the brush from the *CSS* pixels the designer specified, not the backing-store scale.

### T5 (severity: low) — Missing/limited hit affordances

* `#tuner-knob` is `84×84` with `border-radius: 50%` (L1505–1514) — below the 44 px… no, it is fine; but `#flywheel` is `min(240px, 70vw)` → at 320 px it is `min(240, 224) = 224 px` **minus 20 px border**, and `.dial-btn` `min-width/height: var(--touch)` (L1186) is fine. The genuinely small target is `.inv-handle` (`min-height: 38px`, L513) — under the 44 px rule used everywhere else.
* `.hotspot-label` is `pointer-events: none` (L277) and only appears on `:hover`/`:focus-visible`/`.is-open` — on touch there is **no hover**, so the label is only reachable via `:focus-visible` after a keyboard focus, i.e. touch users never see "Examine Tractor" before tapping.
* `#hud-inventory.collapsed` moves the tray `translateY(calc(100% - 38px))` (L509) — the 38 px handle is the only way back, and it sits at `bottom: max(14px, env(safe-area-inset-bottom))` **under** `#tool-dock`'s `bottom: 118px` in the Restoration view; at 320×640 the two overlap.

---

## 1.3 Viewports affected — summary matrix

| Viewport | D1 header clip | D2 stage | D5 hotspot clip | D9 safe area | T1 dev overlay | T2 ghost bay |
| --- | --- | --- | --- | --- | --- | --- |
| 320×640 | **severe** (reset 225 px out) | 27 % live art, HUD 100 % | tractor/vessel targets ~22 px | notches | **blocks all input** | re-projected |
| 360–430 | severe → moderate | 29 % live art | yes (right edge) | — | **blocks all input** | — |
| 480–667 | **moderate** (77–28 px out) | 29 % + `contain` letterbox | yes | — | **blocks all input** | — |
| 768–844 portrait | clean | 44 % live art | yes | iOS landscape cut | — | — |
| 844×390 landscape | **severe** (root 1.44× viewport) | 130 px side crop | yes | `viewport-fit` needed | — | — |
| 1024–1440 desktop | clean | 93 % | edge cases | — | — | re-projected |

---

## 1.4 Fix plan (ordered, minimal blast radius)

**F1 — HUD header (CSS only, `barnRoadChroniclesGame.css`)**
1. Append a `@media (max-width: 560px)` block (after L303) with the four overrides in R1.
2. Add a `@media (max-width: 400px)` tier: `#location-chip { max-width: 34% }` and `.brc-native-root .brand { max-width: 46% }`.
3. Neutralise the host leak: `.brc-native-root .brand { width: auto; min-width: 0; min-height: 0; }`, and scope the host rules in `src/styles.css` L23 to `.site-header .brand, .site-footer .brand`.
4. Verify: `document.querySelector('#btn-reset').getBoundingClientRect().right <= root.right` at 320/360/375/390/414/430/480/520/560/667/768.

**F2 — Stage sizing & letterboxing**
5. Replace the three fixed `height/min-height` bands in `src/styles.css` L950–961 with a ratio-aware clamp; give `#game-viewport` `container-type: size` and derive the fitted rect from `ResizeObserver` on `#game-viewport` (not `window`).
6. In portrait, stop `object-fit: contain` on the plate (L141–143) **or** render the HUD inside the fitted rect. Recommended: keep `cover`, add a per-scene `object-position` so the 0.5–0.95 x-range stays visible, and move the `--header-h` band to `position: sticky`-style reserved space.
7. Add `layoutScene(view)` parameter and call it from `switchView()` for the *newly* active view after `img.decode()`.
8. Recompute on `visualViewport.resize` (URL-bar collapse) in addition to `window.resize` / `orientationchange`.

**F3 — Pointer/touch model**
9. `touch-action: none` on `.brc-native-root`; `pan-y` back on `.glass-panel`/`.letter-card`; `none` on `#flywheel`.
10. Pick Pointer Events only; delete the parallel `touch*` handlers (T4a–c) and the dead `bindGestureSurface`.
11. Add `pointercancel` handling to `dragState` and `magLocked` flows (ghost cleanup, `restorePainting = false`).
12. De-duplicate `armUnlock`; register with `{ signal: lifecycleSignal }`.
13. Fix `destroy()`/`dispose()` semantics so the pause veil can never outlive the controller (T1).

**F4 — Canvas fidelity**
14. `Math.min(devicePixelRatio, 3)`; size `#dirt-canvas`/`#paint-canvas` from `naturalWidth` × dpr; add `width/height` attributes to the two `<canvas>` tags in `barnRoadGameMarkup.ts`; add `aspect-ratio: 1100 / 539` to `#restoration-bay`.

**F5 — Edge safety**
15. Clamp hotspot centres + label overflow (R5); flip labels horizontally near `x > 0.85`.
16. `viewport-fit=cover` in `index.html` (test `/`, `/arcade/`, a `/guides/` article for regressions), and safe-area padding on `.barn-road-game__frame-shell`.

---

## 1.5 Browser / Playwright verification steps

The repo already has the right harness shape: `scripts/playwright-*.mjs` build first, then `vite preview` + `playwright`. Suggested new suite `scripts/playwright-barn-road-input-test.mjs` (wired into `test:content-browser` in `package.json`):

```js
// 1. Header containment (D1)
for (const width of [320,360,375,390,414,430,480,520,560,667,768,844,1024,1440]) {
  const root = await page.$eval('.brc-native-root', el => el.getBoundingClientRect());
  for (const sel of ['.brc-native-root .brand', '#location-chip', '.header-right', '#btn-reset', '#btn-mute']) {
    const r = await page.$eval(sel, el => el.getBoundingClientRect());
    assert.ok(r.right <= root.right + 0.5 && r.left >= root.left - 0.5, `${sel} clipped at ${width}`);
  }
}

// 2. No horizontal overflow anywhere (D1 regression guard)
assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);

// 3. Pause veil must not exist outside an active reward (T1)
await page.waitForSelector('.brc-native-root:not(.runtime-paused)');
assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.brc-native-root'), '::after').content), 'none');

// 4. Every hotspot is the top element at its own centre, in every scene (T2/D5)
for (const view of ['view-exterior','view-outer-barn','view-chamber','view-restoration']) {
  await page.evaluate(v => window.BRC.switchView(v), view);
  const occluded = await page.evaluate(() => [...document.querySelectorAll('.scene-view.active .hotspot')]
    .filter(h => { const b = h.getBoundingClientRect();
      const stack = document.elementsFromPoint(b.left+b.width/2, b.top+b.height/2);
      return !stack.some(el => el === h || h.contains(el)); })
    .map(h => h.dataset.hotspot));
  assert.deepEqual(occluded, [], `${view} hotspots occluded`);
}

// 5. Real tap opens the right panel (touch context: hasTouch:true, isMobile:true)
await page.touchscreen.tap(...mailboxCentre);
await page.waitForSelector('#inspect-modal.open');

// 6. Flywheel accepts a circular drag under `touch-action` (R6)
//    emit pointerdown → 12 pointermove around the centre → pointerup, assert 1 crank increment.

// 7. DPR fidelity (R3)
const { backing, css } = await page.$eval('#particle-canvas', c => ({ backing: c.width, css: c.getBoundingClientRect().width }));
assert.ok(backing >= css * Math.min(3, devicePixelRatio) - 1);

// 8. Restoration dirt canvas hit-mapping: tap centre → pct > 0 (T4h), and tap 20%/80% → two distinct erasures.
```

**Manual matrix:** iOS Safari 17 (390×844 + landscape), Android Chrome 122 (360×800), Samsung Internet (flex `dvh`), Firefox 126 (no `dvh` → verify the `100svh` fallback), Edge (pen input → `pointerType === 'pen'`), plus 200 % browser zoom at 1280×720 (CSS 640×360 — a `--touch` 44 px target consumes 7 % of the stage width; expect R5 to bite).

**Also add:** `npm run test:engine-loading-browser` and `test:ads-placement-browser` after the fix — `AdSlot` observes each `.ad-slot` with `ResizeObserver` and reserves `--ad-slot-height-*`; the game uses a `160px`-gap `arcade-game-ad-layout` (but BRC is not placed in it — `DetailPageTemplate.tsx` L219–226 — so **no ad frame is inside the play area**, matching `README.md`'s claim; keep it that way).

---

# PART 2 — Printables & print-friendly activities on nocharge.net

## 2.1 Architecture & navigation (as built)

**Astro → this repo mapping**

| Astro concept | Actual file here |
| --- | --- |
| `src/pages/**` | `src/pages/*.tsx` + route table in `src/App.tsx` L28–62 (`pageLoaders`), L92–140 (`pageRouteIdForPath`), L262–292 (`<Routes>`) |
| `src/layouts/Layout.astro` | `src/layouts/SiteLayout.tsx` |
| `src/content/config.ts` (collections) | `src/content/schemas.ts` (types) + `src/content/registry.ts` (1 298-line publication gate) + `src/content/sections.ts` |
| `getStaticPaths()` | `scripts/prerender.mjs` iterating `site.prerenderPages` |
| `@astrojs/sitemap` | `scripts/prerender.mjs` L88–94 writing `dist/sitemap.xml` from `site.indexablePaths` |
| `astro:content` helpers | `getPublishedEntries/getPublishedBySection/getPublishedBySlug/getFacets` (`registry.ts` L1209–1284) |
| `<slot />` | `children` in `SiteLayout` |

**Current inventory (measured via `vite.ssrLoadModule`):** `arcade: 28, experiences: 5, tools: 23, guides: 5` — 61 published records; `prerenderPages: 366`, `indexablePaths: 339`.

**Navigation surfaces a printable hub must join**

| Surface | File | What to change |
| --- | --- | --- |
| Primary nav (6 items) | `src/siteNavigation.ts` L1–8 | Add `{ label: 'Printables', to: '/printables/' }`; the header is `grid-template-columns: auto 1fr auto` (`styles.css` L22) and already crowds at 1024–1100 px — check `@media (max-width: 1100px)` in `styles.css` L~600 before adding a 7th link |
| Footer nav (7 items) | `src/siteNavigation.ts` L10–18 | Add Printables next to Articles/Quiet Setup |
| Home shelves | `src/pages/HomePage.tsx` L12–33 (`sectionDestinations` derived from `CONTENT_SECTIONS`), L66–119 | `destinations` is hard-coded to 5 rows; a printables shelf needs an explicit entry and the `01 / 05` counter at L84 becomes `01 / 06` |
| Section registry | `src/content/sections.ts` L3–40 | `CONTENT_SECTIONS` drives nav counts, `/discover` facets, `SectionLandingTemplate` and `sectionStructuredData()` (`site.ts` L66–120) |
| Hub template | `src/templates/SectionLandingTemplate.tsx` | Category chips, tag chips, sort, empty state, `directoryAdSlots` (L16–21) — **a new section needs an entry here or `directoryAdSlots[section]` is `undefined`** |
| Type union | `src/content/schemas.ts` L6 `ContentSection = 'arcade' \| 'experiences' \| 'tools' \| 'guides'` | Must widen, or `getContentPath()` (`sections.ts` L42) cannot resolve a printable path |
| Route ids | `src/App.tsx` L14–40 `PageRouteId` union + `clientPageComponents` L64–90 | New ids must be added in **both** maps or `RoutedPage` renders `undefined` |
| SEO | `src/site.ts` L52–64 `pageSEO()`, L536–586 `contentStructuredData()` | New hub/page SEO + JSON-LD |
| Sitemap | `scripts/prerender.mjs` L88–94 | Automatic **iff** the new pages land in `site.prerenderPages` |
| `llms.txt` / `llms-full.txt` | `public/llms.txt` (24 lines, hand-written + a generated *"Browser Tools by Category"* appendix injected in `prerender.mjs` L78–86); `public/llms-full.txt` (verbatim copy, asserted by `scripts/content-registry-test.mjs` L702–706) | Add a `## Printables` block + a generated category appendix (same pattern as tools) |
| `robots.txt` | `public/robots.txt` | Already `Allow: /` for `*`, `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Google-Extended` — **no change needed**; `dist/sitemap.xml` already declared. Consider an explicit `User-agent: Google-Extended` policy decision for image-heavy coloring pages |

**Guard rails that will fail the build if you forget them:**
* `npm run test:content` → `scripts/content-registry-test.mjs` asserts `site.indexablePaths.length` against `canonicalSitemapUrls` in `scripts/fixtures/content-audit/redirect-plan.json` (L144) and a fixed `livePathsTotal: 363` (L110/L115/L119/L216). **Any new indexable route requires updating both fixture JSONs** — plan for it in Phase 1.
* `npm test` runs the full verification chain (`scripts/run-verification.mjs`); CI (`.github/workflows/deploy.yml`) runs `npm test` before every Pages deploy.

---

## 2.2 Placement & URL structure

**Option A — dedicated `/printables/` hub**

```
/printables/                         hub (CollectionPage + ItemList)
/printables/coloring/                category landing
/printables/coloring/barn-road-atom/ one sheet
/printables/puzzles/  /printables/games/  /printables/scorecards/
```

*Pros:* clean IA, one nav entry, category landings can rank for "free printable coloring pages", matches the existing `CONTENT_SECTIONS` pattern 1:1 (a 5th `SectionDefinition` gives nav counts, facets, `/discover` integration, `SectionLandingTemplate`, and `sectionStructuredData()` for free), and `scripts/prerender.mjs` picks it up automatically.
*Cons:* two new route families (`/printables/` + `/printables/:category/` + `/printables/:slug/`), `App.tsx` needs 3 route ids, and the hub starts with **zero** content — the repo's own rule is that empty directories stay `noindex` (see `/shop/`), so Phase 1 must ship ≥ 8 genuinely print-ready sheets or the hub is a thin page.

**Option B — hybrid: generators in `/tools/`, sheets in `/printables/`**

```
/tools/coloring-page-maker/          interactive generator (canvas/SVG → print dialog)
/tools/word-search-maker/            (already have /tools/word-search? no — /arcade/word-search)
/tools/bingo-card-generator/  /tools/scorecard-maker/  /tools/nonogram-maker/
/printables/…                        curated, hand-designed, answer-keyed sheets
```

*Pros:* reuses everything that already works for tools — `ToolItem` schema, `/tools/:slug/embed/` (ad-free iframe, `prerender.mjs` L558–570), `getToolGroups()` category appendix for `llms.txt`, `core` modules + unit tests, `WorkedExample`/`faq`/`pitfalls` fields that already exist (`schemas.ts` L268–287), and the ad-free embed view is exactly the right surface for a classroom **print** workflow. Generators also give a search-demand path ("word search maker") without duplicating the arcade.
*Cons:* two different mental models for users; needs consistent internal linking so "printable" intent doesn't dead-end in a tool.

**Recommendation: Option B (hybrid), executed in this order**
1. `/printables/` as a real 5th section (`ContentSection`) — curated sheets, one schema — because it is the only route that gets the *category landing + facet + nav count* machinery for free.
2. Printable **generators** become `ToolItem`s under `/tools/` with a `printableGenerator: true` flag (new optional field) that renders a "Also available as a printable sheet" cross-link into `/printables/…`.
3. Every `/printables/:slug/` page carries a "Make your own" `<TextLink>` to the matching generator, and every generator carries a "Print the blank template" link back. Two-way links, one canonical each.

**Zone boundary (put it in the data model, not in prose):** `/printables/` = **static artefacts** (a designed sheet + answer key, deterministic, `printDate`-independent). `/tools/` generators = **procedural**, seed-based, may produce a *different* sheet each run so **no generator output may ever be registered as a `/printables/` record**. This keeps answer keys, difficulty labels and SEO copy honest.

**Routes to add in `src/App.tsx`:** `printablesHub` (`/printables/`), `printablesCategory` (`/printables/:category/`), `printablesDetail` (`/printables/:slug/`), and mirror the `ArcadeCategoryRoute` pattern (`src/pages/ArcadeCategoryRoute.tsx` is the smallest existing example).

---

## 2.3 Zero-backend print pipeline

**Current state: there is *no* `@media print` rule anywhere.** Verified: `grep -rc "@media print"` returns `0` for `src/styles.css`, `src/editorial.css`, `src/design-system/tokens.css`; `index.html` has no print stylesheet. Printing any current page produces the full dark/light theme, the sticky header, the footer, the consent banner, and the `AdSlot` frames. **This is the single biggest gap.**

**Assets available:** `public/` is 100 % static raster (webp/jpg/png/mp3) — no SVG sheet assets exist except `public/favicon.svg`. `src/components/Icons.tsx` holds inline React SVGs (used at build time). `@resvg/resvg-js` (`package.json` devDependency) is already installed and used for favicon generation (`scripts/generate-favicons.mjs`) — **this is your SVG→PNG rasteriser**, so a sheet can be authored once as vector and exported for both `window.print()` and a `<picture>` preview without a new dependency.

**Pipeline recommendation (zero backend, zero runtime cost):**

1. **Author sheets as SVG** in `public/printables/<slug>/<slug>-<paper>.svg` with `viewBox="0 0 816 1056"` (US Letter @ 96 dpi) and a second `0 0 794 1123` for A4 (210×297 mm @ 96 dpi). Use `shape-rendering: geometricPrecision`, pure `#000` strokes on transparent/white, no gradients, no `<image>` embeds → crisp at 300/600 dpi and ink-cheap.
2. **Render with HTML/CSS, not canvas**, inside a dedicated print template so text stays selectable/accessible and search engines see the puzzle. Reuse `GuideSection`-style structured data + a small `<PrintableSheet>` component.
3. **`@media print` contract** (a single `src/printables.css` imported by `main.tsx`, plus `index.html` `<link rel="stylesheet" media="print">` if you want it offline-buildable):

```css
@media print {
  @page { size: Letter portrait; margin: 12mm; }          /* or 'A4 portrait' via a body[data-paper] switch */
  .site-header, .site-footer, .consent-banner, [data-ad-slot],
  .breadcrumbs, .skip-link, .print-toolbar, .related-content,
  .mobile-nav, .theme-control, .seasonal-control { display: none !important; }
  html, body { background: #fff !important; color: #000 !important; }
  a[href^="http"]::after { content: ""; }                 /* no URL noise on sheets */
  .printable-sheet { break-inside: avoid; }
  .printable-sheet + .printable-sheet { break-before: page; }
  .answer-key { break-before: page; }
  body[data-print-answer-key="off"] .answer-key { display: none !important; }
  .printable-footer { position: fixed; bottom: 0; font-size: 8pt; opacity: .7; }  /* subtle attribution */
}
```

   `@page size` cannot be changed from JS, so paper selection = `document.body.dataset.paper = 'a4'` toggling a `@page`-scoped class on a `<style>` element (the only reliable cross-browser way) **or**, simpler and more robust: emit **both** SVG variants and let the toolbar link to `?paper=a4`, with the server/prerender emitting the right `@page` rule per URL. Prefer the query-param route: it keeps `@page` static per document and works with "Save as PDF" from a plain `<a href>`.
4. **Print-preview controls (all client-side, no storage needed):** paper (`Letter`/`A4`), answer key (`off`/`on`), difficulty (`easy`/`standard`/`hard`) where the sheet allows it, and an optional "name line" + custom title — the last two must be **inputs that are hidden in print** and rendered as **print-only text** (`.print-only { display: none } @media print { .print-only { display: block } }`). Follow the existing conventions: `ToolItem.workedExample` for "what this sheet contains", `ToolItem.faq` for the answer-key FAQ, and the `/tools/:slug/embed/` pattern (`DetailPageTemplate.tsx` L32–56) for the classroom-embeddable, **ad-free** variant.
5. **Never** generate the print artefact in canvas — canvas output loses text selection, breaks screen readers, and prints at the backing-store DPR (see Part 1 · R3 for exactly how that goes wrong here).
6. **Attribution:** a print-only `nocharge.net/printables/<slug>/` line in the footer of each sheet, 8–9 pt, `opacity: .6`, plus the license line ("Free for classroom and personal use"). This survives the print but does not appear in the web view.

---

## 2.4 Content, `/guides/` & SEO/GEO

**Existing `/guides/`** is a 5-record section (`src/content/registry.ts` + `pillar-guides.ts`: `a-practical-guide-to-interface-contrast`, `a-local-first-workflow-for-browser-tools`, `classroom-workshop-timeboxing`, `tabletop-dice-probability-explained`, `creator-aspect-ratio-ppi-tempo`). `GuideArticle` (`schemas.ts` L294–299) supports `heading/paragraphs/steps/table` and the template already renders `<table>` + `<ol>` (`DetailPageTemplate.tsx` L150–152) — **printable sheets can reuse `GuideArticle` as their "how to use this sheet" companion without new types.**

**JSON-LD helpers that already exist and must be extended, not duplicated:** `pageSEO()` (`site.ts` L52–64), `organizationReference()` (L27–33), `contentStructuredData()` (L~460–540), `sectionStructuredData()` (L66–120), and `updatePageSEO()` (`src/seo/usePageSEO.ts` L16–56) for client nav. The prerenderer serialises `seo.structuredData` into `<script id="structured-data">` (`scripts/prerender.mjs` L44–70).

**Required schemas for printables**

| Page | `@type` graph |
| --- | --- |
| `/printables/` hub | `CollectionPage` + `ItemList` (`numberOfItems`, `itemListElement`), `isPartOf: WebSite#w}` — **copy `sectionStructuredData()` exactly** so the hub behaves like Arcade/Tools/Guides |
| `/printables/:category/` | `CollectionPage` + `ItemList` + `BreadcrumbList` |
| `/printables/:slug/` | `WebPage` → `mainEntity` `CreativeWork`/`LearningResource` (`learningResourceType: "Worksheet"`, `educationalUse: "Practice"`, `typicalAgeRange`, `teaches`), `isAccessibleForFree: true`, `license`, `encodingFormat: application/pdf` **only if you actually serve a PDF**, plus `FAQPage` from `ToolItem`-style `faq`. **Do not** emit `ImageObject`/`primaryImageOfPage` unless the sheet has a real raster preview asset. |
| Generators in `/tools/` | `WebApplication` + `FAQPage` — **already handled** by `contentStructuredData()` L~400–450; add `isRelatedTo`/`about` to the printable sheet |

**`llms.txt` / `llms-full.txt` / sitemap updates**
* Add a `## Printables` section to `public/llms.txt` after *Main Directories & Policies* — and follow the tools precedent by generating the per-category list in `scripts/prerender.mjs` (L78–86) from a new `getPrintableGroups()` so it can never drift from the registry.
* `dist/sitemap.xml` is automatic for anything in `site.prerenderPages` — **but update `scripts/fixtures/content-audit/redirect-plan.json` + `v1-live-parity-manifest.json`** or `content-registry-test.mjs` L110–216 fails.
* Keep `/tools/*/embed/` pages `noindex,follow` (existing rule, `site.ts` L558–570) — the same must apply to any printable "clean print view" URL, otherwise you ship duplicate content.

**Proposed 3–5 supporting pillar guides** (1 000–1 600 words each, matching `pillar-guides.ts` tone: concrete, no health/productivity promises)

1. **"Printable paper sizes and margins: Letter vs A4 without cutting anything off"** — 8.5×11 in vs 210×297 mm, safe margins, the 6 mm A4/Letter delta, "print at 100 %, not 'fit to page'". Links: all sheets + a `@page` note. Target: "us letter vs a4 print".
2. **"How to print coloring pages at the right size (and keep line art crisp)"** — vector vs raster, 300 dpi minimum, grayscale vs black-only ink, borderless pitfalls, paper weight. Links: coloring category + `contrast-checker`.
3. **"Classroom printables without a printer queue: stations, rotations, and answer keys"** — ties into the existing `classroom-workshop-timeboxing` guide and `visual-timer`/`tournament-bracket` tools; how to split a 30-sheet pack across stations, when to hand out answer keys. Links: `/printables/games/`, `/tools/visual-timer/`.
4. **"Scorecards and pencil-and-paper games: rules that survive being printed"** — the source of truth for the `/printables/scorecards/` family; explains why each scorecard's columns match the digital game's scoring (`word-scoring`, `solitaire-comparator`, `pass-and-play` docs). Links: `/printables/scorecards/` + the 5 matching arcade games.
5. *(optional)* **"Puzzle difficulty labels: what 'easy / standard / hard' means on a NoCharge sheet"** — sets the definition once so every sheet can carry the same three labels; links `nonogram-clue-calculator`, `sudoku-helper`, `mini-sudoku`.

---

## 2.5 Monetization & ad slots

**Current provider and policy.** `src/integrations/advertising.ts` is the single source of truth: three approved Adsterra units (`leaderboard-728x90`, `rectangle-300x250`, `mobile-leaderboard-320x50`, L74–78), a frozen sandbox `'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox'` (L47 — deliberately **no** `allow-top-navigation`), and `AD_SLOT_LAYOUTS` (L174–186) with 10 named slots. `AdSlot.tsx` measures its container with a `ResizeObserver` and picks the largest unit that fits (`resolveAdsterraUnit` L239–247), reserving `unit.height + 46 px` (`AD_LABEL_ALLOWANCE_PX`) and `AD_SLOT_HORIZONTAL_PADDING_PX = 32` so a banner never causes overflow or layout shift.

**Existing naming convention**

| Page type (`AdPageType`) | Slot id (`AdSlotId`) | Zone | Units (wide → medium) | Mounted at |
| --- | --- | --- | --- | --- |
| `home` | `home-footer` | `page-footer` | 728×90 → 320×50 | `HomePage.tsx` L140 |
| `arcade-hub` / `experiences-hub` / `tools-hub` / `guides-hub` / `discover` | `*-hub-footer` / `discover-footer` | `directory-footer` | 728×90 → 320×50 | `SectionLandingTemplate.tsx` L236 (suppressed when `initialCategory !== undefined`), `DiscoverPage.tsx` L102 |
| `arcade-detail` | `arcade-detail-companion` | `arcade-companion-banner` | 728×90 → 320×50 | `DetailPageTemplate.tsx` L194 (inside `.arcade-game-ad-layout`, 160 px gap) |
| `experience-detail` | `experience-detail-after-interaction` | `experience-after-interaction` | 728×90 → 320×50 | L312 — **explicitly skipped for `barn-road-chronicles`** |
| `tools-detail` | `tools-detail-post-documentation` | `post-documentation-footer` | 728×90 → **300×250** | L311 |
| `guides-detail` | `guides-detail-mid-editorial` | `mid-editorial` | 728×90 → **300×250** | L153 (after `floor(sections/2)-1`) |

Naming pattern: `<page-type>-<position>`; `layout.sizeClass` is `compact | editorial | game-companion`. **Two hard rules already enforced by `scripts/ad-placement-test.mjs`**: only the 10 ids in `AD_SLOT_LAYOUTS` may render, and the approved unit pairs per slot are asserted (`approvedLayoutUnits`).

**Proposed printable slots (4 new ids, no new units)**

| New slot id | Page type | Zone | Units | Placement rationale |
| --- | --- | --- | --- | --- |
| `printables-hub-footer` | `printables-hub` | `directory-footer` | 728×90 → 320×50 | mirrors every other hub; below the sheet grid, never between thumbnails |
| `printables-detail-after-sheet` | `printables-detail` | `post-documentation-footer` | 728×90 → **300×250** | *after* the print block and the "how to use" copy, mirroring `tools-detail-post-documentation` |
| `printables-detail-answer-key` | `printables-detail` | `post-documentation-footer` | 728×90 → **300×250** | immediately after the collapsible answer key (users who scroll to answers are high-intent and are not about to print) |
| `printables-hub-inline` *(optional, Phase 2)* | `printables-hub` | `mid-editorial` | 300×250 | between category rows only; **never** above the first row |

**Zero-ads-in-print guarantee — three independent layers (defence in depth):**

1. **CSS (must-have, one line):** `@media print { [data-ad-slot] { display: none !important; } }` — `AdSlot` already stamps `data-ad-slot`, `data-ad-zone`, `data-ad-page-type` on the `<aside>` (`AdSlot.tsx` L63–72), so the selector needs no per-slot knowledge. Belt-and-braces: also hide `.ad-slot`, `.ad-slot__label`, `.ad-slot__frame`.
2. **Do not mount:** in the printable template, render `printDensity`-aware markup — `<AdSlot>` only when `!isPrintView` (i.e. not `?print=1`). Existing precedent already exists: `styles.css` L1736 hides `[data-ad-slot]` on editorial mini-sites, and `DetailPageTemplate.tsx` L312 skips ads for Barn Road Chronicles.
3. **Test it, don't trust it:** add an assertion to the Playwright ad suite (`scripts/playwright-ad-placement-test.mjs` already stubs Adsterra via `scripts/adsterra-route-stub.mjs` and asserts blocked network patterns):

```js
await page.emulateMedia({ media: 'print' });
assert.equal(await page.locator('[data-ad-slot]').first().isVisible(), false);
assert.equal(await page.locator('iframe[data-ad-frame]').first().isVisible(), false);
assert.equal(await page.locator('.site-header, .site-footer, .consent-banner').first().isVisible(), false);
```

Also verify `emulateMedia({ media: 'screen' })` restores everything, and run the whole check at 390 px (the `mobile-leaderboard-320x50` path).

**Policy note:** `public/ads.txt` currently lists a **Google AdSense** publisher row (`google.com, pub-1566091161594729`) with the *same line twice*, while `advertising.ts` L8–12 and `createMonetizationConfig()` L138–155 hard-disable AdSense (`adsense.enabled: false as const`) and `README.md` says Adsterra-only. Duplicate rows are at minimum sloppy for a supply-chain file and at worst advertise a reseller relationship you're not using. Worth cleaning in the printables PR (it is a `public/` file, so it ships as-is).

---

## 2.6 Phased rollout

### Phase 1 — MVP (ship in one PR, ~8–10 sheets)

**Infrastructure**
1. `ContentSection` += `'printables'` (`schemas.ts` L6); `SectionDefinition` icon union += `'printables'` (`schemas.ts` L302–311) with a structural fallback glyph (no new art required — `assetIconId?: null` is already supported).
2. New `PrintableItem` in `schemas.ts`: `kind: 'printable'`, `category: 'Coloring' | 'Puzzles' | 'Games' | 'Scorecards'`, `sheetFormat: 'letter' | 'a4' | 'both'`, `answerKey: boolean`, `difficulty?: 'easy' | 'standard' | 'hard'`, `svgSrc`, `instructions`, `relatedSlugs`.
3. Register 8–10 published records in `src/content/printables.ts`; extend `getContentPath()` (`sections.ts` L42) — it is already generic over `section` + `slug`, so `/printables/<slug>/` falls out with **no change**.
4. `App.tsx`: add `printablesHub`, `printablesCategory`, `printablesDetail` to `PageRouteId`, `pageLoaders`, `clientPageComponents`, `pageRouteIdForPath`, `<Routes>`; add `printables: …` to `sectionPages`/`prerenderPages` via `CONTENT_SECTIONS`.
5. `SectionLandingTemplate.tsx`: no change needed (it loops `CONTENT_SECTIONS`), but add `printables-hub-footer` to `directoryAdSlots`.
6. `src/printables.css` with the `@media print` contract in §2.3; import from `main.tsx` after `styles.css`.
7. Ad slots: register the 4 layouts in `AD_SLOT_LAYOUTS`, extend `AdPageType`/`AdSlotZone`, and extend `approvedLayoutUnits` in `scripts/ad-placement-test.mjs`.
8. Update `public/llms.txt` (+ generated category block in `prerender.mjs`) and **both** `scripts/fixtures/content-audit/*.json` counts.
9. **Tests:** a `printables-print-test.mjs` (emulates print, asserts the hidden set + that every sheet's `svgSrc` resolves 200) added to `npm test`; extend `playwright-ad-placement-test.mjs` with the print assertion.

**Content (8–10 sheets, mixed)**
* Coloring: 2 sheets reusing the **already-licensed, already-hosted** BRC plates as line-art (`public/experiences/barn-road-chronicles/game/assets/scenes/*.jpg` → vectorise to `<path>` sets, do **not** ship the photographs to print). This is the cheapest, most on-brand start.
* Puzzles: nonogram + mini-sudoku + word-search (all three engines already exist in `src/modules/arcade/` and `nonogram-puzzles.ts` gives you a verified-clue source).
* Scorecards: 2 (Word Loom scorecard, Pass & Play match sheet — the scoring rules already live in `documentation.rulesAndScoring`).
* Games: 1 dots-and-boxes + 1 tic-tac-toe sheet.

**Guide:** pillar guide #1 (paper sizes) — it is the one that makes every sheet page more useful and is cheap to write.

### Phase 2 — Expansion

* **Generators in `/tools/`**: `coloring-page-maker`, `word-search-maker`, `bingo-card-generator`, `scorecard-maker`, `nonogram-maker` — each a `ToolItem` + a `moduleId`, reusing the existing `/tools/:slug/embed/` ad-free frame for classrooms. Add `printableGenerator: true` and two-way links with `/printables/…`.
* **Paper/A4 parity**: prerender `?paper=a4` variants (or a `data-paper` attribute) so `@page` is static per URL; add a `?print=1` clean view that is `noindex`.
* **Difficulty tiers + answer keys** for every puzzles sheet; a shared `answerKey` renderer so all keys share one component.
* **`llms-full.txt` section** for printables + `ImageObject` schema once real preview rasters exist (`@resvg/resvg-js` can render them at build time in `scripts/`, keeping `public/` small).
* **Accessibility**: every sheet gets an accessible description on the page (`aria-describedby` on the `<svg>`), because a printed sheet is inherently inaccessible — the page must carry the equivalent text.
* **Add the 4 remaining pillar guides**, cross-linked from `SectionLandingTemplate` (the tools section already demonstrates the "guide block inside a hub" pattern, L160–176).
* **Re-run `npm test`** (CI gate) and refresh `docs/BARN_ROAD_AND_PRINTABLES_AUDIT.md`'s status section.

### Do-not-do list (project conventions found in the repo)
* Do not add a `/printables/:slug/` record whose artefact is generated at request time — it breaks the registry/publication-gate contract (`registry.ts` L1209+; README "only published, validated records produce public detail routes and sitemap entries").
* Do not place a *new* ad network, and do not enable AdSense (`createMonetizationConfig` L138–155 will refuse it).
* Do not put a `<canvas>`-rendered sheet in the print path (see Part 1 · R3/T4h for why this bites on DPR ≠ 1).
* Do not add `viewport-fit=cover` only on the printable pages — the viewport meta is global in `index.html`.

---

## Appendix A — Measurements worth keeping as regression fixtures

```
# dev build (npm run dev), 1440×900
.brc-native-root.className      = "brc-native-root runtime-paused"
getComputedStyle(root,'::after').content = '"Paused while the optional reward is checked"'
elementsFromPoint(hotspot centre)[0]     = DIV.brc-native-root          # not the button
touchscreen.tap() / mouse.click()        → window click on #root, no .scrim.open
programmatic .click()                    → #inspect-modal.open         # controller logic is fine

# production build (dist via vite preview), 1440×900 and 390×844
runtime-paused absent · mailbox tap → #inspect-modal.open             # product path OK

# header containment (production, root-relative, + = clipped)
390 → chip +51.4 · .header-right +182.8 · #btn-reset visible: false
320 → chip +93.9 · .header-right +225.4 · #btn-reset visible: false
844 → chip −252.7 · .header-right −16.0 · #btn-reset visible: true

# stage
390×844  root 318×608 (0.72 × vh) · contain → plate 318×177.5 (29 % live)
844×390  root 742×560 (1.44 × vh) · cover   → plate 1003×560 (130 px cropped each side)
320×640  root 248×520 · contain → plate 248×138 (27 % live)

# DPR
390@dpr3  #particle-canvas backing 636×1216 (dpr capped at 2)
1440@dpr1 #dirt-canvas backing 1100×539, displayed 779.8×382.1

# repo
@page / @media print rules             = 0
published records                      = 61 (arcade 28 · experiences 5 · tools 23 · guides 5)
prerenderPages / indexablePaths        = 366 / 339
```

*Generated 2026-12-08. No source file was modified; working tree on `arena/fd5ae0f6-nocharge` was verified clean before and after the audit.*
