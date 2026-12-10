# Spatial arcade additions and Barn Road expanded view

## Scope

- `/arcade/warehouse-push/`: five original warehouse layouts, push-only crate movement, move/push counters, undo, same-level restart, level selector and keyboard/touch directions.
- `/arcade/pipe-connect/`: five original 5×5 boards, clockwise rotations, reciprocal edge connectivity, labeled inlet/outlet, direction labels, reachable-tile highlighting, undo, same-level restart and keyboard focus navigation.
- Both are untimed, local-only games in the existing Arcade runtime and expanded-view shell. No persistence, new tracking, audio dependencies or network game service added. Content and game instructions are currently English; no existing locale keys changed.

## Barn Road Chronicles

Inspection confirmed there was no expanded-view control in the local BRC module. Its narrow three-column HUD could crowd the location pill against Audio and Reset. The changes:

- Wrap only the scene frame in the existing ArcadeGameStage, leaving the introductory/reward console outside the expanded scene.
- Reuse the visible exit control, Escape handling and fullscreen cleanup.
- Reserve no empty arcade ad strip on this particular Experience, which has no inline banner. Existing arcade banner contracts and spacing remain untouched.
- Fit the root to the available expanded surface. The game's existing ResizeObserver reprojects art and hotspots; no separate coordinate system is introduced.
- Use two HUD rows in frame containers at most 520px wide so the location and action controls do not overlap.
- Replace the misleading optional-reward-only pause message with a general return-to-window message.

The landscape scene artwork is deliberately contained rather than cropped; portrait expanded mode therefore retains letterboxing. This is a focused layout/access fix, not a rewrite or certification of every Act I puzzle. Story, inventory, saved progress, storage keys, rewards and existing puzzle rules are unchanged.

## Checks completed

- TypeScript and production build; registry/content, locale parity, ad placement, asset and smoke tests.
- Engine tests solve all five warehouses with breadth-first search, verify all five pipeline solutions and unsolved initial scrambles, blocked pushes/walls, terminal movement rules, outlet orientation and reversible rotations. One initial warehouse draft failed the solver and was corrected before release.
- Dedicated browser checks: both games at 320px portrait, 844px landscape and 1440px desktop; all ten levels solved through visible controls; undo/restart and expanded-view/Escape behavior.
- BRC expanded scene dimensions, non-overlapping HUD controls, introduction dismissal, mailbox collection, persistent inventory and expanded-view exit/state retention checked at portrait, landscape and desktop sizes. Portrait/landscape screenshots reviewed.
- Existing Experience/Shop browser regression passed 300 route visits, including four local BRC exercises, theme/contrast checks, and no unexpected page/console/network errors.

Reproduce with `npm run test:spatial-puzzles` and `npm run test:spatial-puzzles-browser` after a production build and Playwright Chromium installation. The spatial browser suite is included in the existing content-browser command. Review screenshots are ignored local artifacts.
