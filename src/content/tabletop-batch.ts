import records from './tabletop-batch.json';
import type { PaperActivity } from './paperActivities';
import type { PrintableItem, PrintableLayoutVariant } from './schemas';

interface AuthoredTabletopSheet {
  leafId: string;
  slotId: string;
  slug: string;
  title: string;
  summary: string;
  instructions: string;
  prompts: string[];
  answers?: string[];
  activity: PaperActivity;
  layout?: PrintableLayoutVariant;
  verification: Record<string, unknown>;
}

const LEAF_TAGS: Readonly<Record<string, string>> = {
  T05: 'scorecard',
  T06: 'tournament bracket',
  T07: 'round robin',
  T08: 'dice game',
  T09: 'cooperative game',
  T10: 'game design',
};
const LEAF_RELATED: Readonly<Record<string, readonly string[]>> = {
  T05: ['game-night-scorecard', 'best-of-five-match-sheet', 'game-night-kit'],
  T06: ['tournament-brackets-four-player-single-elimination', 'tournament-bracket', 'game-night-kit'],
  T07: ['round-robin-schedules-four-participant-single-round-robin', 'tournament-bracket', 'game-night-kit'],
  T08: ['dice-roller', 'game-night-scorecard', 'game-night-kit'],
  T09: ['game-night-scorecard', 'game-night-kit', 'paper-puzzles-without-a-screen'],
  T10: ['game-night-kit', 'paper-puzzles-without-a-screen', 'printing-browser-sheets-on-letter-and-a4'],
};

/**
 * Prompt 6 sheets (T05–T10 completion to twenty per leaf) authored by
 * scripts/generate-t05-t10-tabletop-batches.mjs. Each record carries its own
 * playable activity (bracket sections, computed round-robin pairings, dice
 * ledgers, cooperative boards, design worksheets) plus `verification`
 * metadata that scripts/t05-t10-tabletop-batch-test.mjs recomputes
 * independently. The mapper supplies only shared publishing fields.
 */
export const tabletopPrintables: readonly PrintableItem[] = (records as unknown as readonly AuthoredTabletopSheet[]).map(record => ({
  id: `printable-${record.slug}`,
  slug: record.slug,
  title: record.title,
  status: 'published',
  section: 'printables',
  kind: 'printable',
  category: 'Tabletop & Game Night',
  leafId: record.leafId,
  summary: record.summary,
  tags: ['printable', LEAF_TAGS[record.leafId] ?? 'paper games', 'paper games', 'pencil activity'],
  featured: false,
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  seo: { title: `${record.title} printable | NoCharge`, description: record.summary },
  relatedSlugs: LEAF_RELATED[record.leafId] ?? ['game-night-kit'],
  sheetType: 'worksheet',
  paperSizes: ['letter', 'a4'],
  orientation: 'portrait',
  instructions: record.instructions,
  answerKeyAvailable: Boolean(record.answers?.length),
  sheetData: {
    prompts: record.prompts,
    answers: record.answers,
    activity: record.activity,
    layout: record.layout,
    responseLines: 2,
  },
}));
