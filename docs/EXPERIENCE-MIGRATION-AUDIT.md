# Shattered Foil / Yearglass Sanctuary migration audit

## Scope

Port the publisher's two standalone experiences into native NoCharge Experience modules. This branch excludes Russian/Italian localization and further printable edits. Preserve existing six-locale key/placeholder parity if shared labels change. No arcade inline banners, companion slots, runtime callbacks, arcade storage contracts, affiliate tags, remote assets or new tracking.

## Source provenance

- Shattered Foil: https://github.com/ITTYBITTYBITES/ITTYBITTYBITES-Shattered-Foil at `20bcdc59e43903dbcb77ef5208fe5be837290126`. Publisher repository; no LICENSE file found in this audit. Do not invent a third-party permissive license. README describes this as a standalone copy of the publisher's library experience.
- Yearglass Sanctuary: https://github.com/ITTYBITTYBITES/yearglass-sanctuary at `71b62b15f41423ed140f94f790d267a69b20b432`. MIT notice copyright 2026 YearGlass Sanctuary. Preserve the complete license with adapted source.
- Audit clones were fetched under `/tmp/nocharge-experience-audit/`, outside tracked files, and removed after source adaptation and provenance recording.

## Shattered Foil findings

- Approximately 5,000-line HTML app with inline CSS, markup, global handlers and procedural Web Audio.
- Separate manifest/icons, version-check script and service worker are standalone hosting features, not native module dependencies. Do not register these against the NoCharge origin.
- Uses its own `shattered_foil_*` sound/music preferences; preserve source contracts rather than mixing them with arcade keys.
- Port needs contained selectors, component-scoped DOM access, explicit mount/unmount lifecycle, gesture-only audio initialization, timer/listener/animation/audio cleanup and mobile controls. Do not silently replace the original experience with a simplified lookalike.
- Inspect all inline event handlers before extraction; merely injecting script/HTML into React would leave globals and duplicate listeners across SPA navigation.

## Yearglass findings

- Native TypeScript modules implement procedural WebGL/canvas rendering, room/terrarium scenes, camera, plants, Pip, memory, IndexedDB saves and procedural audio. Package lists Pixi/GSAP/Howler, but the inspected source contains no imports of those packages; do not add unused dependencies.
- Standalone `main.ts` and HTML perform origin-wide CacheStorage deletion and service-worker unregistration, reload on version mismatch and set a global error handler. These startup behaviors must not be copied into the NoCharge module.
- Standalone HTML globally fixes html/body/canvas to the viewport and disables zoom. Replace with local frame sizing; keep site scrolling and browser zoom intact.
- UIOverlay appends drawers and modals to document.body and uses fixed positioning. Reparent to the experience root and make overlay positioning local.
- SimulationEngine offers async mount/destroy; check async unmount races and IndexedDB shutdown. Reset currently reloads location; adapt to an explicit local reset/reinitialization without resetting the host application.
- Inspect renderer/camera resize behavior against element dimensions, DPR and ResizeObserver rather than assuming window-sized canvases.

## Existing v2 integration

- Registry currently lives in `src/content/registry.ts`, not a separate experiences.ts file. Lazy module IDs are declared in two schema unions.
- Existing Barn Road imports ArcadeGameStage/runtime; do NOT replicate that for these additions. Their lifecycle must remain independent.
- The content registry, site metadata/prerender inventory, sitemap and llms generation must all include the new records through the established registry. Avoid manual generated-output edits.
- Existing experience, asset, ad-placement and engine-loading suites contain inventories/assumptions that must be updated together, while retaining full arcade-isolation checks.

## Remaining acceptance gates

1. Native contained modules and local source/assets; license/provenance retained.
2. Authored truthful Experience instructions/metadata/documentation; no fabricated platform/store links.
3. Desktop 1440×900, mobile 390×844 and 320px interaction checks: controls, canvases, sound unlock/mute, resize, navigation cleanup, persistence and no overflow/errors.
4. Zero arcade ad/storage bleed; no new arbitrary external requests; Canvas2D fallback where supplied.
5. Build/content/assets/ad tests and full CI pass before merge; deployment verified afterward.

Status: native modules and route integration implemented; verification in progress, not deployed yet.

## Native port implementation

- Added lazy `ShatteredFoil` and `YearglassSanctuary` Experience modules and registry documentation. Current catalog: seven Experiences and 652 generated sitemap URLs.
- Shattered Foil retains the publisher's controller in a local initializer. Its DOM access is root-scoped, inline attributes are replaced with static event dispatch (no eval), CSS/keyframes are namespaced, and timers/frames/global listeners/audio are torn down. Native fullscreen targets the local root. Added keyboard activation for source auto-move and menu controls.
- Yearglass retains the original TypeScript simulation, shaders, plant/creature logic, journal/database and procedural sound. Component mount/unmount owns the engine; async initialization checks disposal. Element ResizeObservers drive the scene/camera, fixed drawers/modals are parented inside the Experience, audio gesture listeners are root-scoped, and lifecycle cleanup includes visibility listeners and delayed reflections.
- Yearglass journal strings are escaped before markup insertion, note length is bounded, and recording is awaited before rerendering. Reset clears only the original dedicated database and restarts the local component. No origin cache/service-worker logic is copied.
- Both use the Experience shell without Arcade providers, storage, inline banners, companion slots or new display-ad placements. Existing placements/contracts on other routes are unchanged. Shared locale dictionaries are unchanged.
- Metadata uses WebApplication for both, additionally VideoGame for Shattered Foil. Publisher attribution is ITTYBITTYBITES rather than claiming NoCharge authored the source.

## Source limitations disclosed, not fabricated away

Shattered Foil's source has six actual deck designs (the port corrects the 24-deck menu label), illustrative currency/star/streak counters, a daily action that uses a fresh random shuffle, and TriPeaks/Pyramid prototype modes rather than complete standard-rule implementations. The local UI explains these limits. Standalone ad placeholders and the simulated ad-reward forge were removed; locked source decks remain locked. No false ad-completion popup, automatic ad or substitute reward is introduced.

Yearglass radio buttons in the supplied source change only a toast, not the underlying procedural station. The local message now describes that behavior accurately and does not claim a stream is playing. Plant timing remains the source simulation timing, not a real-world gardening or therapeutic claim.

## Verification

Dedicated tests cover registry/metadata/ad isolation, in-memory storage fallback, omission of legacy updater/global cache operations, and escaped journal rendering. Browser coverage exercises card stock/undo, atelier and all five source mode entry points; sanctuary water/focus/journal/mute persistence; 320/390/1440 light/dark geometry, DPR/touch-capable contexts, SPA teardown, and forced no-WebGL/no-IndexedDB fallback. Existing Experience/Shop and ad-placement browser suites remain release gates, alongside build/content/assets and full CI. Local production build, full content checks, asset validation and the dedicated migrated-Experience browser suite have passed; wider browser suites and full CI must pass before merge.

Russian/Italian localization is a separate later PR. Source content remains English; no translation completion is claimed.
