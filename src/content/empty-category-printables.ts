import records from './empty-category-printables.json';
import type { PaperActivity } from './paperActivities';
import type { PrintableItem, PrintableLayoutVariant } from './schemas';

interface AuthoredSheet {
  leafId: string; slug: string; title: string; summary: string;
  instructions: string; prompts: string[]; answers?: string[]; activity?: PaperActivity;
  /** Shared layout variant declared per sheet, not a per-sheet renderer branch. */
  layout?: PrintableLayoutVariant;
}
const collections: Record<string, string> = { P: 'Puzzles & Logic', W: 'Words & Language', O: 'Planning & Logs', A: 'Art & Design', T: 'Tabletop & Game Night' };
/** Explicit original records; this mapper supplies shared publishing fields, not page variants. */
export const emptyCategoryPrintables: readonly PrintableItem[] = (records as unknown as readonly AuthoredSheet[]).map(record => ({
  id: `printable-${record.slug}`, slug: record.slug, title: record.title,
  status: 'published', section: 'printables', kind: 'printable',
  category: collections[record.leafId[0]], leafId: record.leafId,
  summary: record.summary, tags: ['printable', record.leafId.startsWith('O') ? 'planning' : record.leafId.startsWith('A') ? 'paper workspace' : record.leafId.startsWith('T') ? 'paper games' : 'pencil activity'],
  featured: false, publishedAt: '2026-12-09', updatedAt: '2026-12-09',
  seo: { title: `${record.title} printable | NoCharge`, description: record.summary },
  relatedSlugs: ['printing-browser-sheets-on-letter-and-a4', 'paper-puzzles-without-a-screen'],
  sheetType: 'worksheet', paperSizes: ['letter', 'a4'], orientation: 'portrait',
  instructions: record.instructions, answerKeyAvailable: Boolean(record.answers?.length),
  sheetData: { prompts: record.prompts, answers: record.answers, activity: record.activity, layout: record.layout, responseLines: 2 },
}));
