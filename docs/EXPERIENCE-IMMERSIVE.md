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
