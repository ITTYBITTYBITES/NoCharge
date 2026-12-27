import records from './nonogram-batch.json';
import type { NonogramActivity } from './paperActivities';
import type { PrintableItem } from './schemas';

interface AuthoredNonogram {
  leafId: 'P02';
  slotId: string;
  slug: string;
  title: string;
  summary: string;
  featured: boolean;
  tier: NonogramActivity['tier'];
  instructions: string;
  prompts: string[];
  answers: string[];
  activity: NonogramActivity;
}

const PUBLISHED_ON = '2026-12-25';

/** P02 nonograms; clues are generated from verified bitmaps by scripts/generate-p02-w01-batches.mjs. */
export const nonogramPrintables: readonly PrintableItem[] = (records as unknown as readonly AuthoredNonogram[]).map(record => {
  const size = record.activity.solution.length;
  return {
    id: `printable-${record.slug}`,
    slug: record.slug,
    status: 'published',
    title: record.title,
    summary: record.summary,
    section: 'printables',
    kind: 'printable',
    category: 'Puzzles & Logic',
    leafId: record.leafId,
    tags: ['nonogram', 'picture logic', 'logic puzzle', 'printable', `${size}x${size}`],
    featured: record.featured,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
    seo: { title: `${record.title} printable | NoCharge Printables`, description: record.summary },
    relatedSlugs: [
      'nonogram',
      'nonogram-clue-calculator',
      'paper-puzzles-without-a-screen',
      'printing-browser-sheets-on-letter-and-a4',
      'how-to-solve-nonograms-on-paper',
    ],
    sheetType: 'nonogram',
    paperSizes: ['letter', 'a4'],
    orientation: 'portrait',
    answerKeyAvailable: true,
    instructions: record.instructions,
    sheetData: { prompts: record.prompts, answers: record.answers, activity: record.activity },
  };
});
