import data from './logic-grid-puzzles.json';
import type { PrintableItem } from './schemas';

export interface LogicPuzzle {
  slug: string;
  title: string;
  labels: string[];
  groups: string[][];
  story: string;
  /** group, member, group, member, paired (false means excluded). */
  clues: [number, number, number, number, boolean][];
  solution: string[][];
}

/** Fixed original instances. No runtime puzzle generation or solver. */
export const logicPuzzles = data as unknown as readonly LogicPuzzle[];
export function logicClueText(puzzle: LogicPuzzle, [g, i, h, j, paired]: LogicPuzzle['clues'][number]): string {
  return `“${puzzle.groups[g][i]}” is ${paired ? '' : 'not '}paired with “${puzzle.groups[h][j]}”.`;
}
export const logicPrintables: readonly PrintableItem[] = logicPuzzles.map((puzzle) => {
  const summary = `${puzzle.story} Includes three deduction matrices and a separate answer key for checking your reasoning.`;
  return {
    id: `printable-${puzzle.slug}`, slug: puzzle.slug, title: puzzle.title, summary,
    status: 'published', section: 'printables', kind: 'printable',
    category: 'Puzzles & Logic', leafId: 'P04',
    tags: ['printable', 'logic grids', 'deduction', `${puzzle.groups[0].length} by ${puzzle.groups[0].length}`],
    featured: false, publishedAt: '2026-12-09', updatedAt: '2026-12-09',
    seo: { title: `${puzzle.title} printable | NoCharge`, description: summary },
    relatedSlugs: ['paper-puzzles-without-a-screen', 'printing-browser-sheets-on-letter-and-a4'],
    sheetType: 'worksheet', paperSizes: ['letter', 'a4'], orientation: 'portrait', answerKeyAvailable: true,
    instructions: 'Match one item from each group. Every item is used exactly once. All clues refer to the same complete set of matches. Mark X for an impossible pair and O for a confirmed pair; each row and column of each matrix must contain exactly one O. Carry matches between the three matrices. Check every clue before opening the separate answer key.',
    sheetData: {
      passage: puzzle.story,
      logicGroups: puzzle.groups.map((members, i) => ({ label: puzzle.labels[i], members })),
      prompts: puzzle.clues.map(clue => logicClueText(puzzle, clue)),
      answers: puzzle.solution.map(row => row.map((value, i) => `${puzzle.labels[i]}: ${value}`).join(' · ')),
    },
  };
});
