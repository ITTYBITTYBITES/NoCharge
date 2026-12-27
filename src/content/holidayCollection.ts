import { getSectionEntries } from './catalogCache';
import type { PublishedPrintableItem } from './schemas';

/**
 * The December collection is a *curation* of sheets that already exist: the same
 * published records, the same artwork, the same letter/A4 controls. Nothing here
 * mints a new printable or a new asset, so the collection can be rebuilt from
 * the registry at any time and cannot drift from what the library actually ships.
 */
export const HOLIDAY_COLLECTION_PATH = '/printables/holiday/';

/** Slow-evening sheets: mazes, sudokus, writing prompts, journals, one scorecard. */
export const HOLIDAY_COLLECTION_SLUGS = [
  'mazes-circular-ring-route',
  'mazes-spiral-branch-route',
  'mazes-rectangular-garden-route',
  'acorn-4x4-sudoku',
  'birch-4x4-sudoku',
  'cedar-4x4-sudoku',
  'creative-writing-unexpected-object-at-the-door',
  'creative-writing-a-map-with-one-missing-place',
  'reflection-journals-what-worked-today-reflection',
  'reflection-journals-one-useful-lesson-reflection',
  'rainy-window-cipher',
  'game-night-scorecard',
  /* Christmas-themed maze batch (P03-21 to P03-30). */
  'mazes-sleigh-bell-route',
  'mazes-candy-cane-lane-maze',
  'mazes-gingerbread-path-maze',
  'mazes-snowflake-star-route',
  'mazes-ornament-hallway-maze',
  'mazes-reindeer-trail-maze',
  'mazes-holly-wreath-route',
  'mazes-chimney-tunnel-maze',
  'mazes-stocking-stuffer-maze',
  'mazes-mistletoe-corner-route',
  /* Christmas-themed sudoku sheets (planned P01-11 to P01-14). */
  'snowflake-4x4-sudoku',
  'gingerbread-4x4-sudoku',
  'ornament-4x4-sudoku',
  'candlelight-4x4-sudoku',
] as const;

export function getHolidayCollectionEntries(): readonly PublishedPrintableItem[] {
  const published = getSectionEntries('printables');
  const bySlug = new Map(published.map((entry) => [entry.slug, entry]));
  return HOLIDAY_COLLECTION_SLUGS
    .map((slug) => bySlug.get(slug))
    .filter((entry): entry is PublishedPrintableItem => Boolean(entry));
}
