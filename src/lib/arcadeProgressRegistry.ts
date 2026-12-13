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
export interface MasteryRule {
  metric: 'sessions' | 'wins';
  thresholds: readonly number[];
  labels: readonly string[];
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
  thresholds: [1, 5, 20, 75, 250],
  labels: ['Bronze', 'Silver', 'Gold', 'Platinum', 'Obsidian'],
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
    mastery: DEFAULT_MASTERY,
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
