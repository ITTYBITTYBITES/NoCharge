/**
 * Remembers the height of the last committed page so the pending state can hold
 * that space while the next route chunk downloads. Without it the footer jumps
 * up to the header for the length of the fetch, which is exactly the layout
 * shift the pending state exists to avoid.
 *
 * Module state, not context: it is written once per committed route (in the
 * layout) and read once per pending render, and nothing re-renders on change.
 */
let lastMainContentHeight = 0;

/** Records the committed `<main>` height in CSS pixels. */
export function recordMainContentHeight(px: number): void {
  if (!Number.isFinite(px)) return;
  lastMainContentHeight = px > 0 ? px : 0;
}

/** The held height as a CSS value, or `undefined` before the first commit. */
export function mainContentHeight(): string | undefined {
  return lastMainContentHeight > 0 ? `${lastMainContentHeight}px` : undefined;
}

/** Test helper. */
export function resetMainContentHeight(): void {
  lastMainContentHeight = 0;
}
