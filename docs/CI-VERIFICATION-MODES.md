# Development and release verification

## Why the previous run took so long

Pass 1's successful PR run spent approximately 2 hours 36 minutes in one build job. Every PR update executed `npm test`: the build, static checks, all browser suites, and then the entire seasonal matrix, sequentially. That matrix visits the complete route inventory across 16 events, two base modes and two widths. The holiday script already supports `HOLIDAY_ROUTE_BATCH`, but the workflow never used it. A single opaque verification step also concealed per-suite timings.

## Development mode

Keep a work-in-progress PR **draft** while iterating. Every push runs:

1. Production build, all existing non-browser registry/content/asset/locale/engine/consent contracts.
2. A representative production browser smoke across seven routes, light/dark, mobile/desktop and default/Halloween themes. Contrast remains the unchanged 4.5:1 probe.

This is faster feedback, **not a release certificate or a replacement for feature-specific tests**. Run the affected game's interaction suite, locale suite, ad suite, etc. while working on that subsystem. The upcoming immersive-stage suite must be added to both relevant development testing and full release coverage when implemented.

Local command: `npm run test:fast` (requires a Playwright Chromium installation).

## Full release mode

Marking the PR **Ready for review** triggers a full run on its current SHA. Further pushes to a ready PR continue to run full verification. Return it to draft for another development cycle if needed.

The build/static checks run once; their exact `dist` output is shared with independent browser jobs. All original checks are preserved:

- Core browser, advertising/Experience browser, printable browser and localization browser groups run independently.
- The complete seasonal matrix is split into six disjoint route shards. Each still tests all 16 events, both base modes and both widths.
- Live edge-header checks remain a separate full-release job.
- The stable `build` aggregation check fails on any required failure, cancellation, unexpected mode or missing successful dependency. Ready PRs require every browser group and seasonal shard, not just the smoke test.

Local full command: `npm run test:release` or the unchanged `npm test`.

A weekly scheduled main-branch run performs full coverage without deploying. Main pushes now run full coverage, and deploy only after smoke, browser, seasonal and edge checks all succeed. Manual workflow dispatch offers `fast` or `full` (default full); fast runs only smoke and never deploy, while full deployment is restricted to main after the complete gate. Pull requests retain draft-fast and ready-full behavior.

## Guardrails and observability

- GitHub draft PRs cannot merge. A green draft development run must not be represented as a full release result.
- Before merging a substantial pass, require the current PR SHA's **ready-for-review full run**, not a previous SHA or a manual fast run. Do not mark it ready merely to make it mergeable before full checks complete.
- Existing branch protection settings are not modified by this patch. The stable `build` check is retained; repository administrators should keep it required.
- `scripts/verification-groups.mjs` is the canonical verification manifest for the workflow, local runner and contracts. The workflow reads its job groups and seasonal shard list as generated job outputs; the contract checks that every manifest group is routed exactly once and that all referenced commands exist.
- The static group includes `foundations-test.mjs`; core browser coverage includes bundle-loading, recent-hubs and theme-state checks, which had previously been outside the CI groups.
- The Shattered Foil `?sfTest=1` seam is compiled only in Vite development mode; its browser contract runs against Vite's dev server, and the production freshness test confirms the API is absent from built bundles.
- Chromium browser binaries are cached by runner OS and the `package-lock.json` hash (which pins Playwright); each job still installs Chromium's OS dependencies, and downloads the browser only on a cache miss.
- Each command now logs duration and exit status and adds timing to the GitHub job summary. Job names expose which group or shard is still running.
- Failure diagnostics and per-shard seasonal reports are uploaded as short-lived artifacts. No successful test result is cached across different commits; only npm downloads and the current run's built artifact are reused.
- No contrast threshold, ad-spacing assertion, gameplay rule, or runtime storage contract is weakened.

## Expected effect and limits

Draft updates no longer pay for the full matrix. Full release wall-clock time is determined by the slowest parallel group/shard rather than their sum. Exact improvement must be measured in the first remote runs: GitHub runner capacity, queueing and uneven route costs affect it. Parallelization can increase runner-minute usage and is not a claim of lower compute cost. No fixed completion-time promise is made.

## Pass 2 scope

This CI change is the first part of Pass 2. The shared immersive shell is now implemented. `npm run test:immersive-browser` runs in smoke for both fast and full modes (and is not duplicated in the core matrix): three Experiences, portrait/landscape/desktop, both themes, five solitaire modes, eight localized toolbars, engine identity, rejected fullscreen, keyboard exit and route cleanup. Full current-commit CI and device review are still required before release. New Experience banner placements and Google HTML5 activation remain outside this pass.
