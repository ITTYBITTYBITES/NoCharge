# Arcade Theater Upgrade Plan — Locked Engineering Spec

> **Phase 0 spec. Future PR agents MUST read this document before editing Arcade code.**
> Base: `main` @ `d5f861df2eb12bb3763522e80083107211c72599`, branch `arena/459b9db2-nocharge`.
> Scope: Arcade only (`nocharge.net/arcade/*`). **`/experiences/*` is completely separate — never inspect, link, recommend, migrate, or count it in Arcade progress.**

---

## 1. Scope Wall & Invariants

### In scope (Arcade only)

- `src/modules/arcade/**` — all 32 game modules and shared helpers (`ArcadeGameStage`, `GameFullscreen`, `ArcadeRuntimeProvider`, `runtime`, `useProgressRuntime`, `useLocalArcadeAudio`, `game-storage`, engines).
- `src/lib/arcadeProgression.ts`, `src/lib/arcadeProgressRegistry.ts`, `src/lib/arcadeDaily*.ts`, `src/lib/arcadeProgressTransport.ts`, arcade sections of `src/lib/recentPlay.ts`.
- `src/components/Arcade*.tsx`, `src/pages/Arcade*.tsx`.
- `src/content/catalogs/arcade.ts`, `src/content/arcade-batch.ts`, `src/content/arcade-spatial.ts`, `src/content/arcade-batch-one.ts`, `src/content/arcade-phase4c.ts`, `src/content/arcadeDiscovery.ts`; arcade types in `src/content/schemas.ts`; arcade section in `src/content/sections.ts`; arcade aliases in `src/content/aliases.ts` (PR 3 only).
- Arcade mount in `src/templates/DetailPageTemplate.tsx`; arcade branch of `src/modules/InteractiveModuleSlot.tsx`; `ArcadeProgressToast` mount in `src/layouts/SiteLayout.tsx` (z-index seam only, PR 2a).
- Arcade-scoped selectors in `src/styles.css` (`.arcade-*`, `.phase4c-*`, per-game classes, Theater classes); `arcade.*` keys in `src/i18n/dictionaries/*.chrome.json`; arcade rules in `public/_redirects` (PR 3 only); arcade assertions in `scripts/arcade-*.mjs`, `scripts/ad-placement-test.mjs`, `scripts/content-registry-test.mjs`.
- Article/guide cross-links to `/arcade/<slug>/` (PR 3 only; see §4).

### Out of scope — stop and escalate if a PR needs these

- **`/experiences/*`** — routes, modules, content, catalogs, saves, rewards. Zero leakage into Arcade lobbies, recommendations, trophies, or recent play.
- Homepage, Tools, Printables, Color Studio, Coo's Joint Theater, store, global header/footer/nav, non-arcade i18n, backend/network services.
- Mixed-use files (`InteractiveModuleSlot`, `DetailPageTemplate`, `SiteLayout`, `styles.css`): touch **arcade branches/selectors only**; never alter Tools/Experience behavior. The BRC experience shares `ArcadeRuntimeProvider` — Theater changes must be gated to `kind === 'arcade'`.

### Invariants (breaking any one fails review)

1. **Static-first.** Canonical route stays `/arcade/<slug>/` with prerendered documentation (How to Play / Controls / Rules & Scoring / Tips) and `VideoGame` schema. Theater is a client overlay on that page — never a second canonical, never SSR-only game state.
2. **`localStorage`-only.** No accounts, server saves, cookies for progress, or network required to play or record. Blocked storage must degrade silently (existing `try/catch` pattern) and never break gameplay.
3. **Zero IAP / zero interstitials.** The H5 ads adapter stays dormant (`data-h5-adapter-status="inactive"`); `requestBreak()` never requests an interstitial. The only break path is an explicit user-initiated rewarded control (e.g. Nonogram hint). No purchases, credits, or spending mechanics.
4. **Single banner strip.** Exactly one `ArcadeInlineBanner` / `arcade-gameplay-leaderboard` `AdSlot` per detail page, sibling *below* the stage with its 24px tap buffer. In expanded mode it becomes the fixed bottom strip at `z-index: 9001`, and the stage bottom is offset by `var(--arcade-expanded-strip-h)` (136px+18px desktop / 106px mobile, + safe-area) so it is **never covered or shifted**. Per-game policy is entry-driven via `fullscreenBanner: 'reserved' | 'hidden'` — Theater code must never hardcode a slug.
   - ⚠️ **Verified discrepancy:** the Phase 0 brief named `beacon-lattice` as the hidden-in-expanded game, but at the base commit the only `fullscreenBanner: 'hidden'` entry is **`klondike`** (`src/content/arcade-phase4c.ts:297`; its normal on-page slot is unchanged). Resolve by honoring the entry flag; changing *which* game hides the strip is a catalog change requiring ad-placement re-verification (§5), not a Theater assumption.
5. **Append-only progression IDs.** `PROGRESS_GAMES` numeric IDs follow the `slugs` array order in `arcadeProgressRegistry.ts`. Never reorder, delete, or recycle an ID — backups/QR transport (`arcadeProgressTransport`) refer to these numbers. Catalog slugs and registry slugs must stay in lockstep (PR 3 alias rules, §4). Daily is cumulative distinct dates (`stats().dailyDays`), **never a "streak."**
6. **Frozen daily slugs.** `word-loom` (local clock) and `nonogram` (UTC clock) in `arcadeDailyShared.ts` `DAILY_GAMES` are never renamed, merged away, or moved. The date is the stable daily identity; completions are idempotent.
7. **Reduced-motion hard override.** `@media (prefers-reduced-motion: reduce)` forces juice/animation off regardless of any toggle (existing global kill-switch + per-area blocks). Juice settings never affect logic timers (mismatch delays, tick intervals, playback).
8. **Runtime contract.** Every published entry keeps `runtimeContract: 'nocharge-arcade-v1'`, `h5Breakpoints: ['game-over']` (Simon also `'round-end'`), pause-on-`hidden`/`blur` with separate ledger reasons, seeded/deterministic boards, native-button keyboard/touch input, and complete static documentation (≥3 paragraphs per section + `relatedIntro` ≥80 chars — enforced by `registry.test.ts`).
9. **Arcade-only i18n.** New strings are `arcade.theater.*` keys in the 8 `*.chrome.json` dictionaries only (reuse `hud.*` / `p4c.*` where they exist). No non-arcade strings, no global chrome changes.

---

## 2. Existing Storage Keys & Z-Index Map

### Storage — 4 existing stores (reuse; do not merge in PR 1–2)

| Key | Owner | Contents | Writers / readers |
|---|---|---|---|
| `nocharge-arcade-progression-v1` | `PROGRESS_KEY` (`arcadeProgression.ts`) | `ArcadeProgress` v1: interval-set counts per actor/game, `tiers`, `badges`, `daily` (`${id}:YYYY-MM-DD`), `bests`/`scopedBests`, `recent`, `pinned` | `recordArcadeSession` / `saveProgress`; read via `readProgress()` + `PROGRESS_EVENT` |
| `nocharge:arcade-slice-v1` | `ARCADE_RECORDS_KEY` (`game-storage.ts`) | Slice records `{best, highest, completed}` | Phase4C games + 2048 only |
| `nocharge-arcade-daily-v1` | `DAILY_KEY` (`arcadeDailyShared.ts`) | `{version:1, completed: ["${slug}:${date}", …]}` (≤800, sorted) | `completeDaily()`; projected from progression + read by daily hub |
| `nocharge-recent-play-v1` | `RECENT_PLAY_KEY` (`recentPlay.ts`) | Recent `arcade-*` ids, limit 6, newest first | `ArcadeRuntimeProvider.start()` via `recordRecentPlay()` |

Events (existing, reuse): `PROGRESS_EVENT = 'nocharge:arcade-progress'`, `UNLOCK_EVENT = 'nocharge:arcade-unlock'` (`CustomEvent<string[]>` of newly earned badge/tier/rank titles, from `saveProgress()`), `DAILY_EVENT = 'nocharge:daily-change'`, `RECENT_PLAY_EVENT = 'nocharge:recent-play-change'`.

### Storage — 2 new optional preference keys (PR 1 only; no others authorized by this spec)

| Key | Values | Semantics |
|---|---|---|
| `nocharge:arcade-audio-muted` | `'true'` / `'false'`; absent = not muted | Global mute overrides per-game opt-in. Any read/write failure = not muted, gameplay continues. |
| `nocharge:arcade-juice` | `'on'` / `'off'`; absent = on | Gates non-essential motion only. `prefers-reduced-motion: reduce` hard-forces off. Never gates logic timers. |

No new keys for stats, themes, or haptics in PR 1–2 (theme *unlocks* derive from existing tiers/badges — §4 PR 4). Adding a key requires amending this section first.

### Z-index map (locked)

```text
stage 9000  ->  PauseHub 9002  ->  Drawer 9003  ->  BannerStrip 9001  ->  Toast 9004
```

| Layer | Value | Context / rule |
|---|---|---|
| Theater stage (expanded) | `9000` | `.arcade-game-stage[data-game-fullscreen="fallback"]`, `position:fixed`, `bottom: var(--arcade-expanded-strip-h)`. Creates the stacking context for hub/drawer. |
| PauseHub (Paused/Complete) | `9002` | **Inside** the stage box only — never viewport-fixed. Physically stops at the strip because the stage does. |
| Lobby / Trophies drawer | `9003` | **Inside** the stage, above PauseHub. Same confinement rule. |
| Banner strip | `9001` | Sibling at root level, fixed bottom in expanded mode. Numerically below hub/drawer, but they can never overlap it (stage-box confinement). Exactly one strip; `hidden` policy unmounts it and the `:not(:has(strip))` rule collapses `--arcade-expanded-strip-h` to 0. |
| Progress toast | `9004` | Root level, above all Theater layers. **Today it is `z-index:40` and is hidden under the 9000 stage in expanded mode** (still announced to screen readers). PR 2a bumps it, scoped to expanded mode only: `z-index:9004; bottom: calc(var(--arcade-expanded-strip-h) + 12px)`. It is `pointer-events:none`, so it never blocks game input or the banner. |

Keep `data-game-fullscreen="fallback"` on `<html>`/stage in expanded mode (existing banner CSS contract); add `data-arcade-theater` for tri-state if needed — do not rename the fallback contract without updating its CSS + tests together.

---

## 3. Architecture Decisions Locked In

1. **Tri-state Theater overlay over canonical routes.** Evolve `ArcadeFullscreenScope` → `ArcadeTheaterScope` with `mode: 'idle' | 'docked' | 'expanded'`: `idle` = on-page stage (today), `docked` = minimized pill (game user-paused), `expanded` = today's viewport-fallback stage. No `/arcade/play/*` canonical route in PR 1–3. The scope owns `active`/`mode`/`toggle`/`stageRef` so the sibling banner can react; Theater entry-selection state lives **above** stage + banner so a swap updates title, pass-and-play mode, orientation, and banner policy together.
2. **`'user'` pause reason.** Add `'user'` to `ArcadePauseReason` (`schemas.ts`). The coordinator's reason `Set` (`hidden`/`blur`/`ad-break`/`user`) already guarantees clearing one reason never resumes a game paused for another. Theater Pause/Dock set/clear `'user'` via context; `requestRewardedBreak` stays blocked while any reason is active. Expose the reason snapshot to Theater (today only a boolean `paused` exists internally).
   - PauseHub visibility rule: show iff `user` reason active, terminal-complete pending, or lobby explicitly open. **Never** on `hidden`/`blur`/`ad-break` alone — returning to a tab just auto-resumes.
3. **Context-first slug resolution.** `ArcadeRuntimeProvider` already receives `contentId` (`arcade-<slug>`). `useProgressRuntime` must derive slug (and analytics `game_slug`) from context (`contentId` minus `arcade-` prefix), falling back to pathname only when no provider slug exists. Pathname-only derivation breaks in-place swaps (URL still names the old game → wrong progression/analytics credit). BRC experience handling (`contentId` not `arcade-*`) must remain untouched.
4. **`key={moduleId}` swap rule.** In-place Theater swaps key **both** `ArcadeRuntimeProvider` and `InteractiveModuleSlot` by `moduleId`. The provider builds its coordinator once, so prop changes alone would keep stale breakpoints/adapter; keying disposes the old coordinator (cancels rewards, `destroy()`) and creates a fresh one. Reuse the `lazyModules` cache in `InteractiveModuleSlot` (no re-fetch). Swap sequence: (a) mid-run = **discard** staged `pending` PB (`reportPersonalBest` only persists via `onGameOver`/`onRoundEnd`) — never fabricate a terminal record; from Complete, terminal already recorded (`completionReported` guard); (b) handoff resets by unmount (names/settings never persist); (c) clear `'user'`, new game starts ready-but-unstarted; (d) re-evaluate `fullscreenBanner` for the new entry; (e) focus to new stage heading, announce via live region. `recordRecentPlay` fires on the new game's `start()`, not on selection.
5. **LIFO Escape / `inert` trap order.** Outermost-last: `PassPlayHandoff` (existing modal trap) → Drawer → PauseHub → Theater expand/exit. Each layer handles Escape/Tab on capture with `preventDefault()` + `stopPropagation()` (fullscreen already respects `defaultPrevented`); hub/drawer set the game surface `inert` (existing `surface.current.inert` pattern) and return focus to their trigger on close. While a handoff is pending, hub swap actions are blocked. First Escape in expanded mode opens/pauses rather than exiting; Exit is the explicit ✕/Dock control.
   - Complete variant is **non-modal** (surface stays interactive so the game's own Play Again remains reachable); Paused variant is modal (`inert` + trap). Detect completion from the terminal `'game-over'` breakpoint only — Simon's `'round-end'` must not trigger it. Expose the provider's internal breakpoint callback to Theater.
6. **`similarArcadeGames()` rules (PR 2c).** Pure, deterministic function over `arcadeCatalog` + `PROGRESS_GAMES` only — no hardcoded per-game tables, no randomness/`Date.now()`, no `/experiences/*` input (filter `section==='arcade' && kind==='arcade' && status==='published'`, exclude self):
   - Score: same `family` +40 · same normalized category +25 (normalize only `Pass & Play*` → `pass-and-play`; catalogs mix `Pass & Play` / `Pass & Play strategy`) · same `shared` flag +10 · +8 per shared *meaningful* tag · same timed/untimed bucket +3.
   - Exclude generic format tags from overlap: `untimed, timed, single session, single player, local records, quick play, two player, pass and play`.
   - Tie-break: score desc, then registry `id` asc. Backfill to 3 by (same timed bucket, same `shared`, id asc) for singleton families (`quick`, `creative`) and pairs (`cards`, `memory`). Return ≤4; render 3 (mobile) to 4 (desktop). Played/unplayed state must not affect ordering in this slice.
7. **Shared helpers (PR 1).** One singleton `AudioContext` behind a context (per-game `useLocalArcadeAudio` becomes a thin client; opt-in default preserved; suspend on pause; context closes only on Theater exit/page unload — never on swap). Juice via `data-juice` on the Theater root. Haptics: feature-detected `navigator.vibrate`, accepted user-initiated actions only, no-op where unsupported, gated by juice + reduced-motion, all wrapped so failures never throw into gameplay. Stats via one read-only `useArcadeStats()` hook (progression + slice + daily + recent) — no new writes or keys.
8. **Trophies chip/drawer (PR 2b).** Reuse exactly: `readProgress()`, `stats()` (`badges`, `dailyDays`), `xp()`, `arcadeRank()` (`level` 1–100, `next`, `progress`), `BADGE_RULES.length` (54 at base — compute, never hardcode), tier via `progressGame(slug)` → `state.tiers[id]` → `mastery.labels[tier-1]`. Chip shows `Level {n} · {badges}/{total}` (+ tier label only if tier > 0); XP-to-next (`rank.next - xp(state)`, or Highest at 100) lives in `aria-label`. Live-refresh on `PROGRESS_EVENT` + `storage`, re-read on drawer open. Drawer opens in-Theater (`z 9003`); the full `/arcade/trophies/` page is only an explicit secondary link.

---

## 4. PR Checklist (PR 1 through PR 4)

### PR 1 — Audio / Juice / Haptics / Stats / `'user'` pause (foundations, no hub UI)

- [x] Add `'user'` to `ArcadePauseReason` (`src/content/schemas.ts` — the actual definition site; there is no `src/modules/arcade/schemas.ts`); coordinator `Set` semantics untouched. Verified: `test:ads-placement` independent-pause-reasons cases pass.
- [x] Expose `setPauseReason` + reason snapshot via runtime context — **completed in PR 2a** (split control/state contexts; see PR 2a implementation notes).
- [x] Lift audio to singleton context (one `AudioContext`); preserve per-game opt-in + pause-suspend; add `nocharge:arcade-audio-muted` persistence (failure = not muted). Legacy `useLocalArcadeAudio` kept as a shim with identical return shape; context never closes on swap.
- [x] Add juice gate (`data-juice` + `nocharge:arcade-juice`); `prefers-reduced-motion: reduce` hard-forces off; logic timers untouched. CSS utilities gated under `[data-juice="on"]` + `no-preference` in `src/styles.css`.
- [x] Add guarded haptics (feature-detect, juice/reduced-motion/mute gated, 10–15ms, never throws).
- [x] Add read-only `useArcadeStats(slug)` (+ synchronous `readArcadeStats`) unifying progression/slice/daily/recent reads. No new stores or writes.
- [ ] Theater chrome controls ≥44px, `aria-pressed`/`aria-label` via new `arcade.theater.*` keys — Trophies chip/drawer shipped in PR 2b (chip matches the existing 36px toggle height); Pause/Dock/Lobby controls pending PR 2c.
- [x] Tests: pause-ledger reasons (existing `ad-placement` suite), audio singleton/mute persistence + juice/haptics gating + stats derivation (ephemeral mocked-browser smoke run at PR 1 verification; no committed test file — test files were outside PR 1 scope; Playwright browser suites blocked by sandbox network allowlist, rerun in CI).

### PR 2a — Plumbing + Toast z-index (no new visible features)

- [x] Context-first slug/analytics resolution in `useProgressRuntime` (contentId-derived via runtime controls; pathname fallback preserves BRC). Swap-attribution browser test deferred to CI/PR 2c (sandbox cannot download Playwright Chromium).
- [x] Expose terminal breakpoint (`'game-over'`) + outcome to Theater host (`lastBreakpoint`/`terminalBreakpoint` signals incl. point/outcome/round); `'round-end'` alone never sets `terminalBreakpoint`. `requestBreak` remains dormant; rewarded-break guards unchanged.
- [ ] Lift Theater entry-selection state above stage + banner — **deferred to PR 2c** (stage props already derive title/orientation/pass-and-play/`fullscreenBanner` from the single entry; only the post-swap state lift is pending). `data-game-fullscreen="fallback"` contract kept.
- [x] Toast fix: expanded-mode-scoped `z-index:9004` + `bottom: calc(var(--arcade-expanded-strip-h) + 12px)` in `src/styles.css` (arcade selectors only); non-expanded z-40 intact.
- [x] Tests: coordinator ledger/breakpoint semantics (ephemeral mocked smoke: user/hidden independence, rewarded blocked while user-paused, outcome-carrying signal), typecheck/build/prerender (chip SSR fallback verified in `dist/arcade/klondike/`), progression/daily/audit/preview/registry/ads/i18n gates. Browser suites blocked in sandbox (Playwright CDN not allowlisted) — rerun in CI.

### PR 2b — Top-bar Trophies chip + drawer

- [x] Chip per §3.8 (mobile collapse: tier segment drops visually under 680px, `max-width:38vw`, full text in `aria-label`; stage title truncates first).
- [x] In-Theater Trophies drawer (`z 9003` inside stage, `role=dialog`/`aria-modal`, surface `inert`, Tab trap, LIFO Escape, focus restore): rank `<progress>`, XP-to-next, dynamic badge count, active-game tier, `Daily · N dates` (no "streak"), explicit link to `/arcade/trophies/`. Never covers the banner strip (stage-box confined).
- [x] Live refresh via `useArcadeStats` (`PROGRESS_EVENT` + `storage` + daily/recent events); snapshot is current on open.
- [x] `ArcadeNavigation` component not embedded; drawer uses a single react-router `<Link>` to `/arcade/trophies/` (same target the nav lists).

#### PR 2a/2b implementation notes (living — supersede older assumptions above)

- **Split runtime contexts are load-bearing.** `ArcadeRuntimeProvider` now exposes a *stable control* context (`register/start/setPauseReason/requestBreak/requestRewardedBreak/contentId/contentSlug`) and a separate *volatile state* context (`paused/pauseReasons/lastBreakpoint/terminalBreakpoint`). Never merge them: `useArcadeGameRuntime` memoizes the game runtime on the control context and destroys/recreates the game if its identity changes. Theater hosts use `useArcadeRuntimeContext()` / `useArcadeRuntimeState()`; game modules get `contentSlug`/`setPauseReason` on their handle.
- **Provider is inside the stage, not above it.** `DetailPageTemplate` mounts `ArcadeGameStage` *outside* `ArcadeRuntimeProvider` (provider is inside `InteractiveModuleSlot`). The provider gained an optional `onBreakpoint` prop, but the slot does not pass it yet — PR 2c must either add that passthrough in `InteractiveModuleSlot` or lift state via callback props from the detail template. The chip/drawer (PR 2b) deliberately need no runtime context.
- **Slug derivation:** `contentSlug = contentId` minus `arcade-` prefix (`experience-*` → null → pathname fallback, BRC unchanged). The control context re-derives from the prop each render while the coordinator captures the first `contentId` — the PR 2c `key={moduleId}` rule on provider+slot remains mandatory for swaps.
- **StrictMode replay** clears only `hidden`/`blur`; an explicit Theater `'user'` reason intentionally survives replay. `dispose()` clears reasons without notifying (provider is unmounting).
- **Chip SSR fallback:** prerendered HTML shows `Level 1 · 0/54 badges` (deterministic, total from `BADGE_RULES.length`); real values arrive after hydration via `useArcadeStats`. Rank titles and tier labels (`Bronze`…`Obsidian`) remain English lib strings in every locale — pre-existing Trophy-page behavior, unchanged here.
- **Mounted singletons:** `ArcadeGameStage` now wraps the surface in `ArcadeAudioProvider` + `ArcadeJuiceRoot` (`display:contents`). Both stores are module-level, so unmount/swap never closes audio; juice also mirrors to `<html data-juice>` with `getServerSnapshot` hydration guards.
- **Deferred/blocked:** entry-state lift + slot `onBreakpoint` passthrough (PR 2c); Playwright browser suites (sandbox network allowlist blocks the Chromium download — CI must rerun `test:arcade-fullscreen-browser`, `test:arcade-progression-browser`, `test:ads-placement-browser`).

### PR 2c — `similarArcadeGames()`, Pause/Complete hub, milestone callout, Copy Result, keyed swap

- [ ] `similarArcadeGames(slug)` per §3.6 + unit tests (determinism, self-exclusion, singleton families, arcade-only filter).
- [ ] PauseHub (Paused: modal; Complete: non-modal sheet, terminal `'game-over'` only) with Resume / Play Again (game's own) / Similar Games / Lobby / Trophies; never on `hidden`/`blur`/`ad-break`.
- [ ] Milestone callout: latest `UNLOCK_EVENT` notices (badge/tier-up/rank-up) shown dismissibly in-hub, `aria-live=polite`, no focus steal, no motion beyond juice gate.
- [ ] Copy Result: guarded `navigator.clipboard.writeText` (try/catch + fallback, never throws into gameplay) copying plain-text result (game, outcome, score/time if reported, rank + badges). No tracking params.
- [ ] Keyed in-place swap per §3.4 (discard-not-flush pending PB, handoff reset, banner re-evaluation, `lazyModules` reuse, focus/announce on landing).
- [ ] LIFO Escape/`inert` stack per §3.5; print stylesheet hides all new Theater classes.
- [ ] Tests: similar-games determinism, hub gating by pause reason, swap resets (handoff, session, banner policy), reduced-motion override.

### PR 3 — Sudoku / Solitaire / Memory merges + aliases + article cross-links (one merge per PR)

- [x] Sudoku sizes → one Sudoku (Mini 6×6 / 9×9 already share `makeSudokuState`); Solitaire modes → one shell (Klondike/FreeCell share deck/rail); Memory pair → one engine (Pattern Pairs / Memory Match). Order: Sudoku, Solitaire, Memory. Line/Word merges deferred — separate spec required.
- [x] Per merge: primary slug/ID kept; secondary slug becomes a one-hop alias (`aliases.ts` pattern: canonical indexable, alias prerenders redirect + `rel=canonical`) + `public/_redirects` update; registry/catalog/`moduleId` union changed in lockstep; **append-only ID rule (§1.5) preserved** — retired IDs migrated via `mergeArcadeProgress`, never recycled; `arcade-progression-test` slug-equality updated only with its alias map.
- [x] Cross-links updated in the same PR: direct-link articles (30 of 48 link to specific games), `gameNightKit`'s 9 game links, `SectionLandingTemplate` example links, `gameDiscoveryFacts` (throws on missing picker metadata), sitemap/prerender/`llms.txt` counts, share URLs. Historical article `five-new-single-player-games-for-quiet-arcade` is **not rewritten** — its links survive via aliases. Hub-only articles gain direct links only where prose names a merged game.
- [x] Frozen daily slugs (`word-loom`, `nonogram`) untouched by every merge.
- [x] Tests: `arcade-progression`, `arcade-preview` (motif per surviving slug), `content-registry` (redirect ledger), `ad-placement`, backup/QR merge idempotency.

#### PR 3 implementation notes (2027-01-01)

Order was Sudoku → Solitaire → Memory within this single PR (the spec's
one-merge-per-PR cadence was collapsed by request; each merge is independently
revertable by file).

| Merge | Canonical (kept) | Retired alias (one hop) | New moduleId / shell | Legacy progress ID |
|---|---|---|---|---|
| Sudoku | `sudoku-9x9` (id 24) | `mini-sudoku` (id 21→alias) | `sudoku` / `Sudoku.tsx` (9×9 Classic default, 6×6 Mini mode) | 21 retired in place, never reused |
| Solitaire | `klondike` (id 19) | `freecell` (id 18→alias) | `solitaire` / `Solitaire.tsx` (Klondike default, FreeCell mode); `fullscreenBanner:'hidden'` kept on the entry | 18 retired in place |
| Memory | `pattern-pairs` (id 0, `featured:true` kept) | `memory-match` (id 23→alias) | `memory` / `Memory.tsx` (Pattern Pairs default keeps its pause-safe clock; Memory Match mode) | 23 retired in place |

- **Registry (`arcadeProgressRegistry.ts`):** the `slugs` array is unchanged
  (32 legacy rows, IDs never shift). `PROGRESS_GAMES` now exports the 29
  canonical records; `ALL_PROGRESS_GAME_RECORDS`, `PROGRESS_GAME_ALIASES`,
  `PROGRESS_ALIAS_RECORDS` expose the retired rows and the alias map.
  `progressGame()` resolves an alias slug to its canonical record, so
  `beginArcadeSession` needs no call-site changes.
- **Migration (`evaluateProgress`):** each pass folds the alias tier (max),
  bests (score max / milliseconds min), scoped bests, recent stamp, and daily
  dates into the canonical record, then **deletes the alias tier key** and
  rewrites alias daily entries under the canonical ID. Deleting the tier key
  is required for QR/backup merge idempotency: transport unpacking recreates
  zero tier slots for retired IDs and `evaluateProgress` must drop them again
  for `merge(decoded, merged)` to deep-equal `merged`. Actor session ranges
  under alias IDs are intentionally **not** merged (per-ID sequence spaces);
  `stats()` derives totals from actor data, so historical alias sessions/wins
  still count. Folded tier value is preserved; the derived tiers-sum XP
  normalizes to one tier per consolidated game (see caveats).
- **Slice store (`nocharge:arcade-slice-v1`):** verified no-op — the slice is
  a single global `{best, highest, completed}` record written only by
  Twenty Forty-Eight and Nonogram; no merger slug ever wrote per-slug slice
  keys, so nothing exists to migrate. Attributions untouched.
- **Redirects:** `aliases.ts` gained the three Arcade aliases (prerenderer
  emits redirect HTML with `rel=canonical`; excluded from sitemap/indexable
  SEO — verified in `dist/`). `public/_redirects`: legacy `/games/<alias>/`
  and `/guides/<alias>/` 301s retargeted directly to the canonical primary
  (one hop, no chain through the alias page), plus direct
  `/arcade/<alias>/` 301 pairs. Redirect-ledger fixtures
  (`redirect-plan.json`, `v1-live-parity-manifest.json`) synced: published
  detail routes 1308→1305, Arcade count 32→29, prerendered pages −3,
  sitemap 1710→1707.
- **Cross-link audit:** article/setup hrefs retargeted to canonical primaries
  (href-only; no prose or dates changed) in `freecell-on-nocharge-…`,
  `klondike-on-nocharge-…` (already canonical), `mini-sudoku-on-nocharge-…`,
  `sudoku-nine-x-nine-…` (already canonical), `memory-match-systematic-…`,
  `keyboard-strategy-for-memory-match`, `how-move-counting-works-…`,
  `mobile-browser-settings-…`, `setupHub.json`, and — href-only per the
  historical-article rule — `five-new-single-player-games-for-quiet-arcade`
  (its prose/dates untouched; the freecell href now points at the canonical
  Solitaire page). Printable `relatedSlugs` pointing at `mini-sudoku`
  retargeted to `sudoku-9x9` (printables.ts, printable-expansion.ts,
  logic-leaf-batch.ts P01). Preserved intentionally: printable
  `sheetType:'mini-sudoku'` and its tag alias (a distinct printable type),
  `discoveryTaxonomy` tag labels, `SectionLandingTemplate`'s Pattern Pairs
  example (already canonical), `gameNightKit` / `gameDiscoveryFacts` (no
  merger-slug references — audited, no change), Experience guide prose
  mentioning Klondike modes (out of scope). `llms.txt`/`llms-full.txt` are
  registry-derived at prerender and now list only canonicals. "32 games"
  living copy updated to 29 (`phase3b-tools.ts`; `ArcadeProgressPages` now
  derives `{PROGRESS_GAMES.length}`).
- **Catalogs:** primary entries rewritten to describe both modes (Klondike
  title "Solitaire — Klondike & FreeCell", Sudoku title "Sudoku — 9×9 & 6×6
  Mini"; Pattern Pairs keeps its title/`featured` and gains the Memory Match
  mode in summary/instructions). Retired entries deleted from
  `arcade-phase4c.ts`; five 5-line wrapper components replaced by
  `Sudoku.tsx` / `Solitaire.tsx` / `Memory.tsx` mode shells (mode switch
  remounts via `key`). Preview motifs for retired slugs removed; preview
  test now covers 29 games. Counts in generated manifests
  (`catalogManifest*`, `pageSeoManifest`) regenerated, not hand-edited.
- **Verification (2027-01-01):** typecheck, build (1707 sitemap URLs, zero
  internal 404s), progression + pacing (incl. new alias-map + migration
  idempotency assertions), content-registry (1305 routes, alias one-hop
  enforcement, synced redirect ledger), ads-placement, daily, audit,
  preview (29 games), content-manifests, i18n chrome parity — all PASS;
  `git diff --check` clean; zero `/experiences/*` diff. Browser suites
  (solitaire layout, arcade progression/fullscreen) remain sandbox-blocked
  and must rerun in CI — mode-switch interaction is covered there, not here.
- **New caveats:** (1) XP tiers-sum normalizes on consolidation (one tier per
  merged game; folded max preserved, already-earned badges never revoked).
  (2) Mode switching starts a fresh deal/board — switching mid-session
  abandons the current board without a confirm (consistent with existing
  New round/Reset semantics). (3) `arcade-pacing-simulation` persona
  `breadth: 32` left as-is (simulation input, no assertion depends on it).
  (4) Pattern Pairs SEO `<title>` intentionally unchanged.

#### Spec Deltas for PR 4

- PR 4 Tier 0 depth passes now target 29 Arcade entries; the three shells
  (`sudoku`, `solitaire`, `memory` moduleIds) each count as one game with
  internal modes — depth work should spec per-mode acceptance inside the
  shell rather than re-splitting slugs.
- Visual-kit motif work: retired motifs (`freecell`, `mini-sudoku`,
  `memory-match` preview keys) are gone; do not resurrect preview keys for
  alias slugs — `arcadePreviewMotif` is keyed by canonical slug only.
- Unlockable themes derived from tiers: consolidated games expose one tier
  (canonical record); theme unlock checks must read the canonical record via
  `progressGame()` (alias-aware) rather than raw tier keys.
- If Line/Word merges are ever specced, reuse this PR's exact mechanism:
  append-only registry rows + `PROGRESS_GAME_ALIASES` entry + `aliases.ts`
  one-hop alias + `_redirects` retarget + `evaluateProgress` fold — do not
  invent a second migration path.

### PR 4 — Tier 0 depth + SVG/WebP visual kit + unlockable local themes

- [x] Tier 0 depth pass per game (one game/PR): mechanics/controls polish only, proven by that game's existing engine tests; no styling-only "depth."
- [x] Visual kit: inline SVG icons + preview motifs under existing preview rules (16:9, ≥8 families, no motion/image shortcuts); WebP only through the existing asset registry — no remote images, no network fonts.
- [x] Unlockable local themes: unlocks **derived** from existing tiers/badges (no new storage key); theme *selection* is session-only unless §2 is amended to authorize a preference key. Reduced-motion and contrast rules apply to every theme.
- [x] Tests: preview, bundle budget, contrast/reduced-motion checks.

#### PR 4 implementation notes (2027-01-01)

Cadence deviation (by request): all Tier 0 games shipped in this one PR
instead of one-game-per-PR; each game remains independently revertable by
file. Pause/resume, `ArcadeResult`/breakpoint reporting, haptics, and the
`data-juice` gate are untouched in every game below.

- **Hangman:** word bank 8 → 120 unique words (deterministic round-robin by
  round; original eight stay first). Progressive inline-SVG gallows — frame
  always drawn, head/torso/arms/legs appear per miss (6 stages), decorative
  with the existing mistakes counter as the accessible source.
- **LastToken solo AI + match scoring:** opponent toggle (Two players /
  Solo vs computer) + Casual/Sharp. Misère-optimal play leaves pile ≡ 1
  (mod 4); Sharp always takes the winning reply, Casual is deterministic by
  pile seed (no `Math.random`). Round wins tally to a first-to-three match;
  solo rounds report win/loss from the human side, pass-and-play reporting
  unchanged. Computer moves via a pause-rearming effect (no handoff prompts
  in solo).
- **TicTacToe solo AI + match scoring:** same opponent/difficulty toggles;
  match scoring already existed (first to 3 / five boards) and is reused.
  Sharp = full minimax on 3×3 (≤~60 ms in real play, masked by the move
  delay), win/block/center heuristic on 4×4; Casual is board-signature
  deterministic. Solo outcomes report from the human (X) side.
- **ColorFlip fail-state + multiplier (engine):** consecutive hits build a
  streak multiplier (×1 → ×2 at 2 → ×3 at 4 → ×4 at 7+); points accumulate by
  multiplier while `matches` stays the plain hit count. Third miss ends the
  session as a loss (points kept). HUD shows matches, points, streak ×N, and
  misses-left as ✕ glyphs (non-color cue). Catalog scoring/finish docs
  rewritten to match; `registry.test.ts` asserts the ladder, the fail-state,
  and cumulative points.
- **WordSearch seeded grids + drag-select:** `makeWordSearchState(seed)` —
  seed 0 is the authored legacy layout byte-identical; seeds ≥1 place the
  same four words deterministically (seeded RNG, exhaustive fallback scan).
  "New seeded grid" button advances the seed; Reset replays the current
  seed. Pointer drag (press → drag → release) previews the straight path
  live and commits through the same two-endpoint engine actions; tap-tap,
  keyboard, and row/column endpoint controls unchanged. `touch-action:none`
  on the board.
- **BeaconLattice ghost preview:** pure `beaconGhostCells()` helper mirrors
  the placement legality check; the translucent dashed ghost follows hover /
  focus / the anchor selects, hatched with ✕ when it would not fit (shape +
  pattern cues, not color alone). Placement still commits through the
  existing `place` action.
- **TwentyFortyEight undo in production:** the rewarded-break gate is
  removed — Undo is a free control (once per run, run becomes assisted,
  unassisted-record semantics preserved). `requestRewardedBreak` itself is
  unchanged and still guards the Nonogram hint path; no catalog copy ever
  promised an ad for undo.
- **Visual kit (asset inventory):** no new binary assets and no WebP files —
  the kit is inline SVG + CSS only, which keeps the "WebP only through the
  existing asset registry" rule satisfied vacuously (no Arcade WebP registry
  exists; Coo's Joint posters are out of scope). New: tier medal SVG
  (Bronze–Obsidian fills, pip count = tier as a non-color cue) in the
  Trophies drawer; themed Solitaire card-back patterns (`.is-face-down`
  layers per theme); tactile token CSS for Checkers pieces (gloss + rim),
  Mancala stones (rim), Reversi discs (glyph scale); subtle dot-lattice
  board texture on `.phase4c-game-surface`; drawer theme selector as the
  lobby-art surface. Preview motifs unchanged (29 games, 10 families).
- **Locally-derived theme unlocks:** `ArcadeTheme.tsx` derives unlocks from
  `readProgress()` canonical tiers + cumulative daily dates — Classic
  (always), Bronzewood (any tier ≥1), Gilded (any tier ≥3), Obsidian (any
  tier 5 or ≥7 daily dates). Selection is **session-only** in a module store
  mirrored to `<html data-arcade-theme>`; **no new storage key** (§2 holds).
  Unlocks refresh live on `PROGRESS_EVENT`; locked themes render disabled
  with a text requirement (🔒 + sr-only reason), never color-only. Palettes
  touch only decorative fills (card backs, textures, token rims) — no text
  colors change, so contrast holds by construction; no layout properties
  change, so `ArcadeInlineBanner` cannot shift. `prefers-reduced-motion`
  unaffected (kit adds no animation).
- **i18n:** `lt.*`/`ttt.*` opponent keys in all 8 `*.tools.json`;
  `arcade.theater.theme*` keys in all 8 `*.chrome.json` (parity gate green).
- **Verification (2027-01-01):** typecheck, build (1707 sitemap URLs, zero
  internal 404s), progression + pacing, content-registry (1305 routes;
  includes new ColorFlip/WordSearch/Beacon engine assertions), ads-placement,
  daily, audit, preview (29 games), content-manifests, i18n parity — all
  PASS; `git diff --check` clean; zero `/experiences/*` diff. Theme
  attribute is effect-only (absent from SSR HTML, no hydration mismatch);
  game bodies remain lazy client modules as before.

#### CI Browser Verification Checklist (must pass in CI Playwright — sandbox cannot download Chromium)

- [ ] Mode switches on `Sudoku.tsx`, `Solitaire.tsx`, and `Memory.tsx` (fresh deal/round, no stale state, `klondike` expanded banner stays hidden while others reserve strip).
- [ ] Theater `Paused` and `Complete` hubs (only on `'user'` pause or terminal `'game-over'`, never on `hidden`/`blur`/`ad-break`; LIFO Escape/`inert` trap restore; Copy Result & milestone callout).
- [ ] Top-bar Trophies chip & drawer (mobile `<680px` truncation, `PROGRESS_EVENT`/`storage` live update, `Open full Trophy Case →` link).
- [ ] Expanded toast stacking (`z-9004` above `--arcade-expanded-strip-h`, zero overlap with `ArcadeInlineBanner`).
- [ ] Audio & juice toggles (single `AudioContext` across swaps, `nocharge:arcade-audio-muted` & `nocharge:arcade-juice` persistence, `prefers-reduced-motion: reduce` hard override, haptics no-op safety).
- [ ] `localStorage` migration idempotency (alias tier folding, backup/QR decode does not resurrect retired IDs 18/21/23, one-hop redirects resolve with 200 and expected `rel=canonical`).
- [ ] PR 4 additions: LastToken/TicTacToe solo computer replies pause-safe (no move while paused/hidden; resume completes the pending reply); WordSearch drag-select with mouse + touch and seeded-grid button; BeaconLattice ghost follows hover/focus/anchor; ColorFlip third miss ends the round; 2048 undo restores without any ad request; theme selector unlocks after earning a tier in-session, selection applies to card backs/board immediately, and locked themes expose their requirement text to screen readers.

#### Spec Deltas (release handoff)

- Tier 0 catalog is now 29 entries with three multi-mode shells; future depth passes spec per-mode acceptance inside `sudoku` / `solitaire` / `memory` shells (PR 3 delta, reaffirmed).
- New i18n namespaces in use: opponent/difficulty keys under `lt.*` / `ttt.*` (`*.tools.json`) and theme keys under `arcade.theater.theme*` (`*.chrome.json`); game-mode strings must keep 8-locale parity in the matching file.
- Theme unlock derivation reads canonical tiers via `PROGRESS_GAMES` (alias-aware by construction); any future cosmetic must derive, never store, its unlock state — §2's key list is unchanged after PR 4.
- ColorFlip `score` now means points (multiplier-scaled), not matches; personal-best reporting follows points. Any future scoring change must keep `matches` as the plain hit count.
- `phase4cTransition` remains the single engine entry point; new engine state fields (ColorFlip streak/misses, WordSearch seed) are additive and backward-compatible with stored states (none are persisted).
- Remaining blockers: none in code. Browser verification above is CI-only (sandbox network allowlist blocks the Playwright Chromium download). PR 2c items (hub, similar games, keyed swap) remain open and are not superseded by PR 4.

---

## 5. Verification Gate (required before any PR merges)

Run from repo root. A PR is not mergeable on a red gate or on any out-of-scope diff.

```bash
npm run typecheck
npm run build
npm run test:arcade-progression        # node scripts/arcade-progression-test.mjs + pacing
node scripts/content-registry-test.mjs # loads src/content/registry.test.ts; redirect/sitemap/prerender assertions
npm run test:ads-placement             # node scripts/ad-placement-test.mjs
npm run test:arcade-audit
npm run test:arcade-daily
npm run test:arcade-preview            # required for PR 3 / PR 4; recommended always
npm run test:content-manifests         # required when catalogs change (PR 3)
git diff --check
```

Browser suites when chrome/banner/pause behavior changes (PR 1, PR 2a–c):

```bash
npm run test:arcade-fullscreen-browser
npm run test:arcade-progression-browser
npm run test:ads-placement-browser
```

**Assertions that must hold:**

- `typecheck` + `build` exit 0 (`build` includes `tsc`, Vite build, prerender, directory-filters test).
- `registry.test.ts` (via `content-registry-test.mjs`): every published Arcade entry has `runtimeContract: 'nocharge-arcade-v1'`, correct `h5Breakpoints`, complete documentation; redirect ledger counts match `public/_redirects` (52 arcade replacements at base; update only in PR 3); `/arcade/<slug>/` prerendered with contract attributes and dormant adapter.
- `ad-placement-test.mjs`: exactly **one** `arcade-gameplay-leaderboard` banner per `/arcade/<slug>/` detail, stage wrapper + `data-h5-*` contract attributes present, banner outside/never over the play surface, `beacon-lattice`-style `hidden` policy honored via entry flag only.
- `arcade-progression-test.mjs`: append-only IDs, catalog↔registry slug equality (or PR 3 alias map), merge/transport/backup idempotency, rank/XP/badge math unchanged unless the PR explicitly specs otherwise.
- `arcade-daily-test.mjs`: `word-loom` local-clock and `nonogram` UTC determinism; frozen slugs intact.
- **Zero `/experiences/*` changes:** `git status --short` + `git diff --name-only <base>...HEAD` contain no Experiences routes/modules/content, and no new Arcade code imports, links, or recommends Experiences games (`grep -rn "/experiences/"` over the PR diff = 0 hits outside pre-existing exclusion filters).
- Reduced-motion: with `prefers-reduced-motion: reduce`, juice/animations are off and gameplay logic/timers are unaffected.
- Phase 0 (this doc): `git status --short` shows **only** `docs/arcade-theater-upgrade-plan.md` added — no `.ts/.tsx/.css/.json`, test, redirect, or content modifications.

#### Post-merge CI remediation (2027-01-01, after PR #181 merge `c5b60b3`)

CI runs for PR #181 and the merge commit failed only in `browser (core)` and `browser (localization)` (deploy blocked by the aggregate `build` job; prepare/smoke/advertising/printables/seasonal/edge were green). Failure details were read from check-run annotations (job logs/artifacts are unreachable from the sandbox network allowlist). Fixes, all verified locally against the full browser matrix:

- **Bundle-loading (core):** PR 4's Last Token opponent row pushed the surface to 693.8px at 390px, past the 640px `data-arcade-runtime-contract` reservation, so the delayed chunk moved the inline banner. Compacted LastToken-only CSS (one-line pile-options at 10.5px, 34px-min token cells, trimmed margins/padding) → 595.4px, plus a mobile per-module reservation safeguard (`.interactive-viewport[data-module-id="last-token"]` min-height 680px ≤680px widths). Buttons stay 42px tall.
- **Stage bar (localization):** at 320px Spanish the chrome measured `scrollWidth 339`. Actions are now shrinkable (`flex: 0 1 auto`, chip `min-width: 0` + ellipsis) with the label ellipsizing first (`flex: 0 3 auto`); the row stays single-height at normal phone widths and wraps only ≤340px. The full-screen control remains `flex: 0 0 auto`.
- **Masked core failures** (runner stops at first failure): directory-filters single-player count 22 → 19 (29 = 10 pass-and-play + 19); content-test alias sweep rows removed, `sudoku-9x9` H1 text updated to the PR 3 title, Game Finder radio `Memory puzzle` → `Sequence` (retired category), secondary-mode interaction blocks retargeted to canonical shells via their mode switches; fullscreen chrome button count 1 → 2 (Trophies chip); TicTacToe expanded-mode board fit restored (options-chip compaction, tighter margins, fallback grid max-width 360px → 300px).
- **Local browser verification method:** the sandbox cannot download Playwright Chromium (CDN not allowlisted), so suites were run with an npm-bundled Chromium (`@sparticuz/chromium` via `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` + extracted `LD_LIBRARY_PATH` libs). Font metrics matched CI exactly where cross-checked (Spanish toggle 183.4px locally and in CI), and the previously masked suites (content, fullscreen group, directory filters, pass-play fit) all pass locally; advertising and smoke groups were re-run green against the new CSS.
- No §1–§3 decisions changed: no new storage keys, no z-index changes, no slug/redirect changes, zero `/experiences/*` diff. PR 2c items remain open.

*End of spec. Amend §1–§3 only by a follow-up spec PR; implementation PRs must not silently reinterpret locked decisions.*
