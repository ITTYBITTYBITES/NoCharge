import records from './words-language-batch.json';
import type { PaperActivity } from './paperActivities';
import type { PrintableItem, PrintableLayoutVariant, PrintableSheetType } from './schemas';

interface AuthoredWordsLanguageSheet {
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
  W03: 'word ladder',
  W04: 'word scramble',
  W05: 'cipher',
  W09: 'conversation game',
};
const LEAF_RELATED: Readonly<Record<string, readonly string[]>> = {
  W03: ['word-ladders-three-letter-two-step-chain', 'anagrams-kitchen-word-scrambles', 'paper-puzzles-without-a-screen'],
  W04: ['anagrams-garden-word-scrambles', 'anagrams-kitchen-word-scrambles', 'paper-puzzles-without-a-screen'],
  W05: ['caesar-cipher-cryptogram', 'word-ladders-three-letter-two-step-chain', 'printing-browser-sheets-on-letter-and-a4'],
  W09: ['language-games-describe-without-the-key-word', 'language-games-build-a-shared-sentence', 'game-night-kit'],
};
const LEAF_SHEET_TYPE: Readonly<Record<string, PrintableSheetType>> = {
  W03: 'worksheet',
  W04: 'worksheet',
  W05: 'cryptogram',
  W09: 'worksheet',
};

/**
 * Prompt 7 sheets (Words & Language batch 1: W03 Word Ladders, W04 Anagrams &
 * Word Scrambles, W05 Cryptograms & Ciphers, W09 Language & Conversation
 * Games) authored by scripts/generate-w03-w04-w05-w09-batches.mjs. Ladder
 * chains, scramble letter sets and cipher texts are computed in the
 * generator and stored in each record's `verification` metadata, which
 * scripts/w03-w04-w05-w09-batch-test.mjs recomputes independently. The
 * mapper supplies only shared publishing fields.
 */
export const wordsLanguagePrintables: readonly PrintableItem[] = (
  records as unknown as { sheets: readonly AuthoredWordsLanguageSheet[] }
).sheets.map(record => ({
  id: `printable-${record.slug}`,
  slug: record.slug,
  title: record.title,
  status: 'published',
  section: 'printables',
  kind: 'printable',
  category: 'Words & Language',
  leafId: record.leafId,
  summary: record.summary,
  tags: ['printable', LEAF_TAGS[record.leafId] ?? 'word games', 'word games', 'pencil activity'],
  featured: false,
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  seo: { title: `${record.title} printable | NoCharge`, description: record.summary },
  relatedSlugs: LEAF_RELATED[record.leafId] ?? ['paper-puzzles-without-a-screen'],
  sheetType: LEAF_SHEET_TYPE[record.leafId] ?? 'worksheet',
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
