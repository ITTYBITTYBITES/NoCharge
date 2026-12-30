import records from './prompt8-words-language-batch.json';
import type { PaperActivity } from './paperActivities';
import type { PrintableItem, PrintableLayoutVariant, PrintableSheetType } from './schemas';

interface AuthoredPrompt8Sheet {
  leafId: string;
  slotId: string;
  slug: string;
  title: string;
  summary: string;
  instructions: string;
  prompts: string[];
  answers?: string[];
  activity?: PaperActivity;
  layout?: PrintableLayoutVariant;
  verification?: Record<string, unknown>;
}

const LEAF_TAGS: Readonly<Record<string, string>> = {
  W02: 'crossword',
  W06: 'vocabulary builder',
  W07: 'creative writing',
  W10: 'reading response',
};
const LEAF_RELATED: Readonly<Record<string, readonly string[]>> = {
  W02: ['crosswords-garden-mini', 'crosswords-everyday-objects-mini', 'paper-puzzles-without-a-screen'],
  W06: ['vocabulary-builders-synonym-strength-scale', 'vocabulary-builders-antonym-pairs-in-context', 'paper-puzzles-without-a-screen'],
  W07: ['creative-writing-unexpected-object-at-the-door', 'creative-writing-a-map-with-one-missing-place', 'paper-puzzles-without-a-screen'],
  W10: ['character-reading-notes', 'reading-setting-map', 'nonfiction-evidence-log'],
};
// There is no dedicated crossword sheet type in the schema; W02 matches the
// empty-category mapper's 'worksheet' assignment for W02-01/02.
const LEAF_SHEET_TYPE: Readonly<Record<string, PrintableSheetType>> = {
  W02: 'worksheet',
  W06: 'worksheet',
  W07: 'worksheet',
  W10: 'reading-log',
};

/**
 * Prompt 8 sheets (Words & Language batch 2: W02 Crosswords, W06 Vocabulary
 * Builders, W07 Creative Writing Prompts, W10 Reading Response Organizers)
 * authored by scripts/generate-w02-w06-w07-w10-batches.mjs. Crossword
 * placements are searched in the generator and stored in each record's
 * `verification` metadata, which scripts/w02-w06-w07-w10-batch-test.mjs
 * recomputes independently. W06 mirrors W06-01/02 (prompts plus a review
 * guide, no form activity); W07 mirrors W07-01/02 (form, no answer key);
 * W10 uses a form organizer with the reading-log sheet type of its siblings.
 * The mapper supplies only shared publishing fields.
 */
export const prompt8WordsLanguagePrintables: readonly PrintableItem[] = (
  records as unknown as { sheets: readonly AuthoredPrompt8Sheet[] }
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
