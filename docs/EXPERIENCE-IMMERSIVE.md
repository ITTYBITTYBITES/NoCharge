# Experience presentation (Pass 2)

`ExperienceStage` wraps the existing mounted game in Shattered Foil, Yearglass Sanctuary and Barn Road Chronicles. Enter/exit changes presentation only; it does not recreate the engine, change save keys, reset audio or start a new deal. Immersive mode fills the dynamic viewport, respects safe-area insets and makes surrounding page content inert until exit/unmount. The toolbar wraps at narrow widths. Help and optional native browser fullscreen are separate controls. Native rejection leaves immersive presentation usable. No orientation lock is requested.

Keyboard entry focuses Exit Experience. Tab cycles within the stage. Escape closes shell help first, yields to visible game dialogs, and otherwise exits immersive mode when native fullscreen is not active. Native browser Escape is left to the browser. Page scroll/inert state and entry focus are restored on exit. Route unmount restores page state too.

Solitaire retains the five source modes and gameplay rules. Resize observes the game root; immersive fans retain minimum exposed card offsets and scroll rather than compressing without limit. Legacy solitaire fullscreen routes into the shared shell. Its standalone orientation-lock switch is hidden in the website integration, without changing the stored preference.

## Verification

- Build/typecheck, dictionary/placeholder parity, content and CI inventory contracts pass locally.
- New browser suite: 24 game/theme/viewport visits, eight narrow localized toolbars, all five solitaire modes at portrait/landscape, engine/deal identity during resize, Help/Escape, native rejection, inert background, route cleanup, unchanged contrast probe.
- Existing spatial suite passes including BRC expansion/fullscreen/Escape and state checks.
- Existing migrated-Experience gameplay/save suite passes on rerun. First concurrent run timed out on Yearglass mute persistence after reload; keep this observed timing sensitivity visible rather than claiming an unconditional first-run pass.
- Real mobile browser chrome/safe areas and supported native fullscreen need device review; automated native coverage here tests rejection, not all browser implementations.

The PR remains draft. Full release CI at the final SHA is mandatory before merge, followed by successful production verification. This pass adds no banner slots and leaves existing advertising contracts untouched. Active banners across presentations belong to Pass 3; Google H5 remains disabled for Pass 4 readiness work.

## Pass 3: persistent display banner

The shared stage now owns one `experience-detail-after-interaction` Adsterra
slot. Normal, immersive and native browser fullscreen use that same React slot;
it stays inside the native fullscreen element and outside the game surface.
There is no portal, second banner or banner overlay. Existing Experience unit
selection (728×90 or 320×50), iframe sandbox and network/consent behavior are
unchanged. A creative is replaced only when its selected size changes.

The normal-mode rail is centered with viewport gutters so an inset game can
still show a 320px banner on 390px phones. Containers too narrow to fit the
creative omit it without cropping/scaling. In immersive mode a 40px buffer
separates the play surface and ad. At viewport heights up to 500px, the game
surface retains 360px and the stage scrolls to the banner below it, rather than
pinning an ad over controls. Existing Arcade strip CSS is untouched.

The new tests assert single-slot ownership, normal-mode banner availability at
390px and above, unchanged unit sizes, creative identity when size is unchanged,
40px immersive separation and native-fullscreen containment. The spatial suite
measures the board against the space reserved for toolbar and banner, including
the short-landscape scroll fallback. The unchanged general advertising suite
continues to enforce Arcade spacing, iframe containment, sandbox protection,
contrast and overflow.

Game-dialog Escape detection ignores semantically hidden ancestors, including
closing dialogs whose visibility animation has not finished. A visible game
dialog still receives Escape before the immersive shell exits.

Pass 3 remains unreleased pending all-pass completion and full release CI.
Google H5 remains disabled. Coo's Joint merch notice/link work is deferred and
requires separate specific written approval; no merchandise UI is included.

## Pass 4: disabled H5 lifecycle readiness

Google H5 and AdSense remain hard-disabled by monetization configuration, even
when enable-request environment flags are supplied. This pass introduces no
Google SDK loader, publisher setup, requests, automatic breaks or production
reward buttons. Adsterra display banners remain independent. Readiness is not
an assertion of Google approval or a working enabled-provider integration.

The runtime's injected-adapter boundary now has a two-minute safety deadline
(test cases use a short injected deadline). A provider that throws, rejects,
returns without filling, or never settles cannot leave the game ad-paused or
grant a late reward. Completion clears only the ad pause reason; hidden/blur
pause reasons remain. Unmount/disposal cancels promptly. Old callbacks and
finalizers cannot pause, resume or reward a replacement game, even if the same
runtime object is reused during effect replay. Reward requests remain explicit,
serialized and at-most-once; natural game-end notifications still do not load ads.

`h5-lifecycle-cases.mjs` is called by the existing advertising contract test, so
it runs in the normal content/static verification inventory. Existing tests also
retain dismissal, duplicate-view, restart and unmount reward gating. Browser
advertising checks retain their Google-network prohibition and iframe sandbox
assertions. Development-only reward previews are simulations, not live ads.

Future activation requires a separate approved provider integration and review
of eligibility, provider timeouts, focus/audio restoration and actual provider
outcomes. Switching banner providers is a separate decision too. Release still
requires the final all-pass full CI run and production verification after merge.
