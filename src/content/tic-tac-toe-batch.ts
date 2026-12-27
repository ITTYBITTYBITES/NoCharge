import records from './tic-tac-toe-batch.json';
import type { TicTacToeActivity } from './paperActivities';
import type { PrintableItem, PrintableSheetType } from './schemas';

interface AuthoredTicTacToe {
  slotId: string;
  slug: string;
  title: string;
  summary: string;
  featured: boolean;
  tier: 'starter' | 'standard' | 'challenge';
  instructions: string;
  prompts: string[];
  answerKeyAvailable: boolean;
  answers?: string[];
  activity: TicTacToeActivity;
}

const PUBLISHED_ON = '2026-12-25';
/** The retained Ultimate seed keeps its sheet type; every other sheet in this batch uses 'tic-tac-toe'. */
const ULTIMATE_SEED_SLUG = 'ultimate-tic-tac-toe-board';
const RELATED_SLUGS = ['tic-tac-toe', 'tournament-bracket', 'printing-browser-sheets-on-letter-and-a4', 'tic-tac-toe-alignment-games-guide'];

/** T02 Tic-Tac-Toe & Alignment sheets; positions and answers are solved by scripts/generate-t01-t02-batches.mjs. */
export const ticTacToePrintables: readonly PrintableItem[] = (records as unknown as readonly AuthoredTicTacToe[]).map(record => {
  const { activity } = record;
  const sheetType: PrintableSheetType = record.slug === ULTIMATE_SEED_SLUG ? 'ultimate-tic-tac-toe' : 'tic-tac-toe';
  return {
    id: `printable-${record.slug}`,
    slug: record.slug,
    status: 'published',
    title: record.title,
    summary: record.summary,
    section: 'printables',
    kind: 'printable',
    category: 'Tabletop & Game Night',
    leafId: 'T02',
    tags: ['tic tac toe', 'alignment game', activity.format, `${activity.size}x${activity.size}`, 'printable'],
    featured: record.featured,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
    seo: { title: `${record.title} printable | NoCharge Printables`, description: record.summary },
    relatedSlugs: RELATED_SLUGS,
    sheetType,
    paperSizes: ['letter', 'a4'],
    orientation: 'portrait',
    answerKeyAvailable: record.answerKeyAvailable,
    instructions: record.instructions,
    sheetData: { prompts: record.prompts, answers: record.answers, activity },
  };
});
