import recordsA from './art-design-batch-a.json';
import recordsB from './art-design-batch-b.json';

const records = [...recordsA, ...recordsB];
import type { PaperActivity } from './paperActivities';
import type { PrintableItem, PrintableLayoutVariant } from './schemas';

interface AuthoredSheet {
  leafId: string; slotId: string; slug: string; title: string; summary: string;
  instructions: string; prompts: string[]; answers?: string[]; activity?: PaperActivity;
  /** Shared layout variant declared per sheet, not a per-sheet renderer branch. */
  layout?: PrintableLayoutVariant;
}

const PUBLISHED_ON = '2026-12-31';

/**
 * Art & Design completion sheets (A01-A05, A07-A09 slots) authored by
 * scripts/generate-art-design-batch.mjs from docs/printables/production-plan.json.
 * Each record is an open-ended paper workspace (graph/dot/lined/handwriting
 * grid, symmetry or map grid, or storyboard/comic panels); the mapper supplies
 * the shared publishing fields. The generator checks plan slugs and prompt
 * uniqueness before the JSON is committed; scripts/art-design-printables-test.mjs
 * independently re-verifies the published registry against the plan.
 */
export const artDesignPrintables: readonly PrintableItem[] = (records as unknown as readonly AuthoredSheet[]).map(record => ({
  id: `printable-${record.slug}`, slug: record.slug, title: record.title,
  status: 'published', section: 'printables', kind: 'printable',
  category: 'Art & Design', leafId: record.leafId,
  summary: record.summary, tags: ['printable', 'paper workspace'],
  featured: false, publishedAt: PUBLISHED_ON, updatedAt: PUBLISHED_ON,
  seo: { title: `${record.title} printable | NoCharge`, description: record.summary },
  relatedSlugs: ['printing-browser-sheets-on-letter-and-a4', 'paper-puzzles-without-a-screen'],
  sheetType: 'worksheet', paperSizes: ['letter', 'a4'], orientation: 'portrait',
  instructions: record.instructions, answerKeyAvailable: Boolean(record.answers?.length),
  sheetData: { prompts: record.prompts, answers: record.answers, activity: record.activity, layout: record.layout, responseLines: 2 },
}));
