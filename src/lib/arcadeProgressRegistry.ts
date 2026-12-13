/** Append only. Never recycle/reorder IDs: backups refer to these numbers. */
const slugs = [
  'pattern-pairs',
  'sum-sprint',
  'simon',
  'lights-out',
  'last-token',
  'hangman',
  'tic-tac-toe',
  'four-in-a-row',
  'twenty-forty-eight',
  'word-loom',
  'warehouse-push',
  'pipe-connect',
  'mancala',
  'slitherlink',
  'beacon-lattice',
  'checkers',
  'color-flip',
  'dots-and-boxes',
  'freecell',
  'gomoku',
  'klondike',
  'memory-match',
  'minesweeper',
  'mini-sudoku',
  'nine-mens-morris',
  'nonogram',
  'pass-the-picture',
  'reversi',
  'sudoku-9x9',
  'tile-garden',
  'word-search',
  'word-tile-rush',
] as const;
export interface SkillBenchmark {
  metric: 'score' | 'milliseconds';
  /** Silver through Obsidian. Scores ascend; successful completion times descend. */
  thresholds: readonly [number, number, number, number];
  mode?: string;
  difficulty?: string;
}
export interface MasteryRule {
  metric: 'sessions' | 'wins';
  thresholds: readonly number[];
  labels: readonly string[];
  skill?: readonly SkillBenchmark[];
}
export interface ProgressGame {
  id: number;
  slug: string;
  family: string;
  shared: boolean;
  mastery: MasteryRule;
}
export const DEFAULT_MASTERY: MasteryRule = {
  metric: 'sessions',
  thresholds: [1, 5, 15, 40, 100],
  labels: ['Bronze', 'Silver', 'Gold', 'Platinum', 'Obsidian'],
};
// Initial optional benchmarks, not competitive rankings. Never invent a score for
// a game without one. Exact scopes prevent comparing differently sized boards.
const skillBySlug: Partial<
  Record<(typeof slugs)[number], readonly SkillBenchmark[]>
> = {
  'sum-sprint': [{ metric: 'score', thresholds: [12, 20, 30, 45] }],
  'twenty-forty-eight': [
    { metric: 'score', thresholds: [2000, 6000, 12000, 20000] },
  ],
  'pattern-pairs': [
    { metric: 'milliseconds', thresholds: [180000, 120000, 90000, 60000] },
  ],
  'word-loom': ['practice', 'daily'].map((mode) => ({
    metric: 'milliseconds',
    mode,
    thresholds: [240000, 150000, 90000, 45000],
  })),
  nonogram: [
    {
      metric: 'milliseconds',
      mode: 'size-5',
      thresholds: [180000, 120000, 75000, 45000],
    },
    {
      metric: 'milliseconds',
      mode: 'size-10',
      thresholds: [600000, 420000, 300000, 180000],
    },
  ],
};
const shared = new Set([
  'last-token',
  'tic-tac-toe',
  'four-in-a-row',
  'mancala',
  'checkers',
  'dots-and-boxes',
  'gomoku',
  'nine-mens-morris',
  'reversi',
  'pass-the-picture',
]);
export const PROGRESS_GAMES: readonly ProgressGame[] = slugs.map(
  (slug, id) => ({
    id,
    slug,
    shared: shared.has(slug),
    mastery: skillBySlug[slug]
      ? { ...DEFAULT_MASTERY, skill: skillBySlug[slug] }
      : DEFAULT_MASTERY,
    family: shared.has(slug)
      ? slug === 'pass-the-picture'
        ? 'creative'
        : 'strategy'
      : ['hangman', 'word-loom', 'word-search', 'word-tile-rush'].includes(slug)
        ? 'word'
        : ['freecell', 'klondike'].includes(slug)
          ? 'cards'
          : ['pattern-pairs', 'simon', 'memory-match'].includes(slug)
            ? 'memory'
            : slug === 'sum-sprint'
              ? 'quick'
              : 'logic',
  }),
);
export const progressGame = (slug: string) =>
  PROGRESS_GAMES.find((game) => game.slug === slug);
