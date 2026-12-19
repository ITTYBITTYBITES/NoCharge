import records from './maze-batch.json';
import type { MazeActivity } from './paperActivities';
import type { PrintableItem } from './schemas';

interface AuthoredMaze {
  leafId: 'P03';
  slotId: string;
  slug: string;
  title: string;
  summary: string;
  instructions: string;
  prompts: string[];
  answers: string[];
  activity: MazeActivity;
}

/** Static, authored P03 maze records; paths are verified by maze-printables-test.mjs. */
export const mazePrintables: readonly PrintableItem[] = (records as unknown as readonly AuthoredMaze[]).map(record => ({
  id: `printable-${record.slug}`,
  slug: record.slug,
  status: 'published',
  title: record.title,
  summary: record.summary,
  section: 'printables',
  kind: 'printable',
  category: 'Puzzles & Logic',
  leafId: record.leafId,
  tags: ['maze', 'path puzzle', 'printable', 'screen-free'],
  featured: false,
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-17',
  seo: { title: `${record.title} printable maze | NoCharge Printables`, description: record.summary },
  relatedSlugs: [
    'paper-puzzles-without-a-screen',
    'printing-browser-sheets-on-letter-and-a4',
    ...(record.slug === 'mazes-sleigh-bell-route' ? ['winter-holiday-printable-activities'] : []),
  ],
  sheetType: 'maze',
  paperSizes: ['letter', 'a4'],
  orientation: 'portrait',
  answerKeyAvailable: true,
  instructions: record.instructions,
  sheetData: { prompts: record.prompts, answers: record.answers, activity: record.activity },
}));
