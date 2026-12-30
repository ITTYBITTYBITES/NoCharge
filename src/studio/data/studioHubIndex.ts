/**
 * Studio hub index — metadata only (docs/studio/architecture.md §2.4).
 *
 * This module is the single source for which artworks exist, whether they
 * are ready to color, and how many are ready. It deliberately carries no
 * region geometry: the workspace route loads geometry per artwork via
 * `artworkManifest.ts`, and the hub must never pull region data (or the
 * main site catalogs) into its chunk.
 */

export interface StudioArtworkSummary {
  readonly slug: string;
  readonly title: string;
  readonly subject: string;
  readonly style: string;
  readonly regionCount: number;
  readonly hasSeams: boolean;
  readonly webReady: boolean;
  readonly printOnly: boolean;
  /** 0..1 printable counterpart in v1 (docs/studio/contracts.md §2.2). */
  readonly printableSlug?: string;
}

/**
 * Published Studio artworks. Entries are added only by the pipeline + QA
 * flow (pipeline.md §7), never by hand-editing flags alone.
 *
 * PR #2 pilot (2026-12-26): four sheets promoted to `webReady` after
 * clean qa-contact-sheet review — geometry in
 * `public/studio/art/{slug}/` (regions.json / label-map.png /
 * outline.webp). The deliberately leaky `broken-sun-pilot` sheet stays
 * print-only in `pipeline/pilot-output/` and is intentionally absent
 * here. Pilot sources are procedural (no `/printables/` counterpart
 * yet), so `printableSlug` is omitted (0..1 allows none).
 *
 * Wave 2 (pipeline/run_batch2.py): four more procedural sheets promoted
 * to `webReady` with zero seams and no sub-735px sliver regions —
 * cozy-lighthouse (35), terrarium-jar (31), mushroom-cottage (39),
 * geometric-koi (36). Count (8) is still below the 12-sheet indexable
 * threshold: hubs and artwork pages stay `noindex`, artwork routes
 * remain dynamic-only.
 */
export const STUDIO_ARTWORKS: readonly StudioArtworkSummary[] = [
  {
    slug: 'stained-glass-sun',
    title: 'Stained Glass Sun',
    subject: 'abstract',
    style: 'stained-glass',
    regionCount: 75,
    hasSeams: true,
    webReady: true,
    printOnly: false,
  },
  {
    slug: 'mandala-garden',
    title: 'Mandala Garden',
    subject: 'botanical',
    style: 'mandala',
    regionCount: 173,
    hasSeams: true,
    webReady: true,
    printOnly: false,
  },
  {
    slug: 'botanical-leaves',
    title: 'Botanical Leaves',
    subject: 'botanical',
    style: 'botanical',
    regionCount: 66,
    hasSeams: false,
    webReady: true,
    printOnly: false,
  },
  {
    slug: 'owl-on-branch',
    title: 'Owl on a Branch',
    subject: 'animals',
    style: 'storybook',
    regionCount: 16, // rev 2: beak-tip sliver removed in the PR #3 source check
    hasSeams: true,
    webReady: true,
    printOnly: false,
  },
  {
    slug: 'cozy-lighthouse',
    title: 'Cozy Lighthouse',
    subject: 'scene',
    style: 'storybook',
    regionCount: 35,
    hasSeams: false,
    webReady: true,
    printOnly: false,
  },
  {
    slug: 'terrarium-jar',
    title: 'Terrarium Jar',
    subject: 'botanical',
    style: 'storybook',
    regionCount: 31,
    hasSeams: false,
    webReady: true,
    printOnly: false,
  },
  {
    slug: 'mushroom-cottage',
    title: 'Mushroom Cottage',
    subject: 'scene',
    style: 'storybook',
    regionCount: 39,
    hasSeams: false,
    webReady: true,
    printOnly: false,
  },
  {
    slug: 'geometric-koi',
    title: 'Geometric Koi',
    subject: 'animals',
    style: 'geometric',
    regionCount: 36,
    hasSeams: false,
    webReady: true,
    printOnly: false,
  },
];

export const STUDIO_WEBREADY_COUNT: number = STUDIO_ARTWORKS.filter(
  (artwork) => artwork.webReady,
).length;

/** Hubs/site pages stay noindex below 12 webReady sheets (architecture.md §2.5). */
export const STUDIO_HUB_MIN_INDEXABLE_SHEETS = 12;

export const STUDIO_HUB_INDEXABLE: boolean =
  STUDIO_WEBREADY_COUNT >= STUDIO_HUB_MIN_INDEXABLE_SHEETS;

export function getStudioArtwork(
  slug: string,
): StudioArtworkSummary | undefined {
  return STUDIO_ARTWORKS.find((artwork) => artwork.slug === slug);
}

export function studioArtworkPath(slug: string): string {
  return `/studio/color-studio/art/${slug}/`;
}
