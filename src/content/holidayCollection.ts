import { getPublishedBySection } from './registry';
import type { PublishedPrintableItem } from './schemas';

/**
 * The December collection is a *curation* of sheets that already exist: the same
 * published records, the same artwork, the same letter/A4 controls. Nothing here
 * mints a new printable or a new asset, so the collection can be rebuilt from
 * the registry at any time and cannot drift from what the library actually ships.
 */
export const HOLIDAY_COLLECTION_PATH = '/printables/holiday/';

/** Slow-evening sheets: mazes, sudokus, writing prompts, journals, one scorecard. */
const HOLIDAY_COLLECTION_SLUGS = [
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
] as const;

export function getHolidayCollectionEntries(): readonly PublishedPrintableItem[] {
  const published = getPublishedBySection('printables');
  const bySlug = new Map(published.map((entry) => [entry.slug, entry]));
  return HOLIDAY_COLLECTION_SLUGS
    .map((slug) => bySlug.get(slug))
    .filter((entry): entry is PublishedPrintableItem => Boolean(entry));
}
