import recordsA from './planning-logs-batch-a.json';
import recordsB from './planning-logs-batch-b.json';

const records = [...recordsA, ...recordsB];
import type { PaperActivity } from './paperActivities';
import type { PrintableItem, PrintableLayoutVariant } from './schemas';

interface AuthoredSheet {
  leafId: string; slotId: string; slug: string; title: string; summary: string;
  instructions: string; prompts: string[]; answers?: string[]; activity?: PaperActivity;
  /** Shared layout variant declared per sheet, not a per-sheet renderer branch. */
  layout?: PrintableLayoutVariant;
}

const PUBLISHED_ON = '2026-12-30';

/**
 * Planning & Logs completion sheets (O02-O08, O10 slots) authored by
 * scripts/generate-planning-logs-batch.mjs from docs/printables/production-plan.json.
 * Each record is an open-ended form worksheet; the mapper supplies the shared
 * publishing fields. The generator checks plan slugs and prompt uniqueness
 * before the JSON is committed; scripts/planning-logs-printables-test.mjs
 * independently re-verifies the published registry against the plan.
 */
export const planningLogsPrintables: readonly PrintableItem[] = (records as unknown as readonly AuthoredSheet[]).map(record => ({
  id: `printable-${record.slug}`, slug: record.slug, title: record.title,
  status: 'published', section: 'printables', kind: 'printable',
  category: 'Planning & Logs', leafId: record.leafId,
  summary: record.summary, tags: ['printable', 'planning'],
  featured: false, publishedAt: PUBLISHED_ON, updatedAt: PUBLISHED_ON,
  seo: { title: `${record.title} printable | NoCharge`, description: record.summary },
  relatedSlugs: ['printing-browser-sheets-on-letter-and-a4', 'paper-puzzles-without-a-screen'],
  sheetType: 'worksheet', paperSizes: ['letter', 'a4'], orientation: 'portrait',
  instructions: record.instructions, answerKeyAvailable: Boolean(record.answers?.length),
  sheetData: { prompts: record.prompts, answers: record.answers, activity: record.activity, layout: record.layout, responseLines: 2 },
}));
