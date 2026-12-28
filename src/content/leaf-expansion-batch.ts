import records from './leaf-expansion-batch.json';
import type { PaperActivity } from './paperActivities';
import type { PrintableItem, PrintableSheetType } from './schemas';

interface AuthoredLeafSheet {
  family: 'A06' | 'T03' | 'T04' | 'W08';
  slotId: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  sheetType: PrintableSheetType;
  prompts: string[];
  activity: PaperActivity;
  vocabulary?: { term: string; definition: string }[];
  instructions: string;
}

const PUBLISHED_ON = '2026-12-25';
const FAMILY_TAGS: Record<AuthoredLeafSheet['family'], string> = {
  A06: 'drawing practice',
  T03: 'fleet game',
  T04: 'letter guessing',
  W08: 'poetry writing',
};
const RELATED: Record<AuthoredLeafSheet['family'], string[]> = {
  A06: ['four-tone-landscape', 'zoom-visualizer', 'printing-browser-sheets-on-letter-and-a4'],
  T03: ['fleet-grid-battleship', 'tic-tac-toe', 'tournament-bracket'],
  T04: ['two-player-hangman', 'hangman', 'word-counter'],
  W08: ['poetry-noticing-log', 'session-planner', 'classroom-workshop-timeboxing'],
};
const LEAF_ID: Record<AuthoredLeafSheet['family'], string> = { A06: 'A06', T03: 'T03', T04: 'T04', W08: 'W08' };

/**
 * A06, T03, T04 and W08 sheets authored by scripts/generate-a06-t03-t04-w08-batches.mjs.
 * Each record is a playable paper activity; the generator checks plan slugs, prompt
 * uniqueness and hangman word lengths before the JSON is committed.
 */
export const leafExpansionPrintables: readonly PrintableItem[] = (records as unknown as readonly AuthoredLeafSheet[]).map(record => ({
  id: `printable-${record.slug}`,
  slug: record.slug,
  status: 'published',
  title: record.title,
  summary: record.summary,
  section: 'printables',
  kind: 'printable',
  category: record.category,
  leafId: LEAF_ID[record.family],
  tags: ['printable', FAMILY_TAGS[record.family], record.activity.type, 'pencil activity'],
  featured: false,
  publishedAt: PUBLISHED_ON,
  updatedAt: PUBLISHED_ON,
  seo: { title: `${record.title} printable | NoCharge Printables`, description: record.summary },
  relatedSlugs: RELATED[record.family],
  sheetType: record.sheetType,
  paperSizes: ['letter', 'a4'],
  orientation: 'portrait',
  answerKeyAvailable: false,
  instructions: record.instructions,
  sheetData: {
    prompts: record.prompts,
    activity: record.activity,
    ...(record.vocabulary ? { vocabulary: record.vocabulary } : {}),
  },
}));
