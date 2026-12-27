import records from './word-search-batch.json';
import type { WordSearchActivity } from './paperActivities';
import type { PrintableItem } from './schemas';

interface AuthoredWordSearch {
  leafId: 'W01';
  slotId: string;
  slug: string;
  title: string;
  summary: string;
  featured: boolean;
  tier: WordSearchActivity['tier'];
  instructions: string;
  prompts: string[];
  answers: string[];
  activity: WordSearchActivity;
}

const PUBLISHED_ON = '2026-12-25';

/** W01 word searches; grids and coordinates come from scripts/generate-p02-w01-batches.mjs and are checked by its test. */
export const wordSearchPrintables: readonly PrintableItem[] = (records as unknown as readonly AuthoredWordSearch[]).map(record => ({
  id: `printable-${record.slug}`,
  slug: record.slug,
  status: 'published',
  title: record.title,
  summary: record.summary,
  section: 'printables',
  kind: 'printable',
  category: 'Words & Language',
  leafId: record.leafId,
  tags: ['word search', 'vocabulary', 'printable', `${record.activity.size}x${record.activity.size}`],
  featured: record.featured,
  publishedAt: PUBLISHED_ON,
  updatedAt: PUBLISHED_ON,
  seo: { title: `${record.title} printable | NoCharge Printables`, description: record.summary },
  relatedSlugs: [
    'word-search',
    'word-scoring',
    'paper-puzzles-without-a-screen',
    'printing-browser-sheets-on-letter-and-a4',
    'word-search-classroom-and-travel-guide',
  ],
  sheetType: 'word-search',
  paperSizes: ['letter', 'a4'],
  orientation: 'portrait',
  answerKeyAvailable: true,
  instructions: record.instructions,
  sheetData: { prompts: record.prompts, answers: record.answers, activity: record.activity },
}));
