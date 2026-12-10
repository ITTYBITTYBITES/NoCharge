# Printable browsing pagination

The Printables hub now shows only three preview cards per collection, instead of rendering the entire 254-sheet catalog as repeated preview grids. Topic discovery uses compact expandable title/link lists rather than duplicate card grids.

Collection pages, teacher topic pages and selected topic-filter results use the shared `PaginatedPrintables` component:

- 12 visible sheets per page after hydration.
- Results range, total count, numbered pages, ellipses for long lists, and Previous/Next buttons beneath the grid.
- Disabled boundary buttons and current-page indication; wrapping 44px-minimum controls for small screens.
- Page changes move focus and scroll to the result area.
- Fragment-backed state supports reload and browser Back/Forward without introducing indexed query combinations, new server endpoints, analytics events or local storage.
- Separate catalog IDs prevent unrelated grids from sharing a page selection. Changing topic mounts a new grid and defaults to its own first page unless its fragment was explicitly saved.
- Progressive enhancement intentionally keeps all collection/topic links in SSR and no-JavaScript output, with no dead pagination controls. Hydration reduces the grid to the selected slice. This improves browsing length, not the size of the static catalog payload.
- Existing detail URLs, canonical paths, sitemap inventory, advertising positions and print controls are unchanged. Pagination controls are excluded from printing.

The dedicated browser regression covers the 200-sheet collection's first/next/final pages, reload/back, 20-sheet topic pages, filter reset, compact hub previews, narrow-screen overflow, and no-JavaScript link availability. The teacher browser suite expects 12 visible cards on each 20-sheet hub after enhancement, while SSR tests continue to verify all 20 crawlable entries.

## Printable-only search

The hub has a top search field across published printables only. Collection and topic grids have scoped search. Title, summary, category, sheet type and tags are matched using all query words with case/accent normalization. Search is client-side with no new analytics events, storage, backend or search-query URLs. Changing the query resets pagination; clearing the hub search returns to compact previews. Empty matches explain how to recover. Search controls are disabled before hydration and no-JavaScript visitors retain browsing links.

## Next-phase feedback (not implemented in this PR)

The reviewer finds accessibility and previews clear. Put the skill and suggested grade level in the page description; put worked examples/models, helpful visuals and vocabulary on the worksheet. Provide a separate answer-key sheet where appropriate. Separate math from reading in navigation. Review K5 Learning's math organization as a reference, without copying materials or transferring its curriculum claims. Grade-level guidance needs careful editorial review; no validated reading-level claim is implied. Await the next instructional-content phase before implementing these changes.
