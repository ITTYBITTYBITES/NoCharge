export type CellPosition = readonly [number, number];
export type MazeCheckpoint = { position: CellPosition; label: string; symbol?: string };
export type MazeBoard = {
  topology: 'square' | 'hex';
  grid: readonly string[];
  start: CellPosition;
  finish: CellPosition;
  route: readonly CellPosition[];
};
export type MazeActivity = MazeBoard & {
  type: 'maze';
  shape?: 'square' | 'circle';
  entrances?: readonly { position: CellPosition; label: string }[];
  checkpoints?: readonly MazeCheckpoint[];
  forbidden?: readonly CellPosition[];
  oneWay?: readonly { from: CellPosition; to: CellPosition }[];
  keyGate?: { key: CellPosition; gate: CellPosition };
  coordinates?: boolean;
  companion?: MazeBoard;
};
export type NonogramTier = 'line-logic' | 'trial-check';
/** Picture-logic sheet. `solution` is the bitmap ('#' filled, '.' empty); clues are derived from it and must match. */
export type NonogramActivity = {
  type: 'nonogram';
  tier: NonogramTier;
  rows: readonly (readonly number[])[];
  columns: readonly (readonly number[])[];
  solution: readonly string[];
};
export type WordDirection = 'E' | 'W' | 'S' | 'N' | 'SE' | 'SW' | 'NE' | 'NW';
export type WordSearchTier = 'starter' | 'standard' | 'challenge';
/** Letter grid with coordinates for each word (1-based row and column, read from its first letter). */
export type WordSearchActivity = {
  type: 'word-search';
  tier: WordSearchTier;
  size: number;
  directions: readonly WordDirection[];
  grid: readonly string[];
  words: readonly { word: string; row: number; column: number; direction: WordDirection }[];
};

export type DotsBoxesTier = 'starter' | 'standard' | 'challenge';
export type DotsBoxesVariant = 'classic' | 'chain-bonus' | 'team';
export type DotsBoxesTracker = 'score-rounds' | 'match-of-three' | 'team-par' | 'explain' | 'design' | 'none';
export type DotsEdge = { orientation: 'h' | 'v'; row: number; column: number };
/**
 * Dots & Boxes board. `mask` rows use '#' for a playable box and '.' for empty space; dots are drawn at every corner
 * of a playable box. `drawn` lists edges already on the board for practice positions (none for blank play sheets).
 */
export type DotsBoxesActivity = {
  type: 'dots-and-boxes';
  tier: DotsBoxesTier;
  variant: DotsBoxesVariant;
  heading: string;
  mask: readonly string[];
  drawn: readonly DotsEdge[];
  tracker: DotsBoxesTracker;
  rounds: number;
  /** Labelled undrawn edges for comparison exercises (A, B, C, D). */
  candidates?: readonly { label: string; edge: DotsEdge }[];
};
export type TicTacToeFormat = 'multi' | 'ultimate' | 'position' | 'alignment';
export type TicTacToePanel = 'tally' | 'macro' | 'routing' | 'blitz' | 'design' | 'none';
/** `cells` has one string per row, using '.' for empty, 'X' and 'O'. `toMove` is set on practice positions only. */
export type TicTacToeBoard = { label: string; toMove?: 'X' | 'O'; cells: readonly string[] };
export type TicTacToeActivity = {
  type: 'tic-tac-toe';
  format: TicTacToeFormat;
  panel: TicTacToePanel;
  heading: string;
  size: number;
  winLength: number;
  misere: boolean;
  blitzSeconds?: number;
  boards: readonly TicTacToeBoard[];
};

/** Shared geometry for Dots & Boxes: dots, edges, and boxes derived from the mask. Used by the renderer and validators. */
export function dotsBoardGeometry(mask: readonly string[]) {
  const rows = mask.length, columns = mask[0]?.length ?? 0;
  const playable = (r: number, c: number) => r >= 0 && c >= 0 && r < rows && c < columns && mask[r][c] === '#';
  const edges: DotsEdge[] = [];
  const index = new Map<string, number>();
  const add = (orientation: 'h' | 'v', row: number, column: number) => {
    index.set(`${orientation}${row},${column}`, edges.length);
    edges.push({ orientation, row, column });
  };
  for (let r = 0; r <= rows; r++) for (let c = 0; c < columns; c++) if (playable(r - 1, c) || playable(r, c)) add('h', r, c);
  for (let r = 0; r < rows; r++) for (let c = 0; c <= columns; c++) if (playable(r, c - 1) || playable(r, c)) add('v', r, c);
  const boxes: { row: number; column: number; edgeIds: number[] }[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    if (!playable(r, c)) continue;
    boxes.push({ row: r, column: c, edgeIds: [index.get(`h${r},${c}`)!, index.get(`h${r + 1},${c}`)!, index.get(`v${r},${c}`)!, index.get(`v${r},${c + 1}`)!] });
  }
  const dots: { row: number; column: number }[] = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= columns; c++) {
    if (playable(r - 1, c - 1) || playable(r - 1, c) || playable(r, c - 1) || playable(r, c)) dots.push({ row: r, column: c });
  }
  return { rows, columns, edges, index, boxes, dots };
}

/** T03 Fleet Grid Games: square coordinate boards, a fleet roster and a shot tracker. */
export interface FleetGridActivity {
  type: 'fleet-grid';
  /** Side length of the square board (5 to 10). */
  size: number;
  /** One board for a solo grid; two boards for a defense grid plus an attack grid. */
  boards: 1 | 2;
  ships: readonly { name: string; length: number }[];
  /** Rows in the shot tracker; zero omits it. */
  trackerRows: number;
  /** Squares to mark off before ships are placed (hidden-obstacle variant). */
  obstacles?: number;
  legend: readonly string[];
}

/** T04 Hangman & Letter Guessing Games: letter bank, word blanks, miss markers and a match tracker. */
export interface LetterBankActivity {
  type: 'letter-bank';
  category: string;
  /** Letters in each word or group; a phrase uses one entry per word. */
  blankGroups: readonly number[];
  missMarkers: number;
  rounds: number;
  players: readonly string[];
}

export type PaperActivity =
  | FleetGridActivity
  | LetterBankActivity
  | { type: 'kakuro'; across: readonly number[]; down: readonly number[] }
  | { type: 'futoshiki'; grid: readonly (readonly string[])[]; inequalities: readonly { a: CellPosition; b: CellPosition; sign: '<' | '>' }[] }
  | { type: 'binary' | 'number-path'; grid: readonly (readonly string[])[] }
  | { type: 'bridges'; size: number; islands: readonly { x: number; y: number; degree: number }[] }
  | { type: 'loop'; clues: readonly (readonly (number | null)[])[] }
  | { type: 'crossword'; grid: readonly (readonly string[])[]; clues: readonly { number: number; direction: 'Across' | 'Down'; text: string; row: number; column: number; answer: string }[] }
  | MazeActivity
  | NonogramActivity
  | WordSearchActivity
  | { type: 'workspace'; style: 'square' | 'coordinate' | 'dots' | 'ruled' | 'cornell' | 'handwriting'; caption: string; sample?: string }
  | { type: 'panels'; captions: readonly string[]; columns: 1 | 2 | 3 }
  | { type: 'bracket'; players: 4 | 8 }
  | { type: 'round-robin'; participants: readonly string[]; rounds: readonly (readonly (readonly [string, string])[])[] }
  | { type: 'form'; sections: readonly { heading: string; columns: readonly string[]; rows: number; labels?: readonly string[] }[] }
  | DotsBoxesActivity
  | TicTacToeActivity;

function validDotsBoxes(a: Record<string, unknown>): boolean {
  const { tier, variant, heading, mask, drawn, tracker, rounds, candidates } = a as Record<string, unknown>;
  if (tier !== 'starter' && tier !== 'standard' && tier !== 'challenge') return false;
  if (variant !== 'classic' && variant !== 'chain-bonus' && variant !== 'team') return false;
  if (typeof heading !== 'string' || heading.trim().length < 12) return false;
  if (!Array.isArray(mask) || mask.length < 1 || mask.length > 7) return false;
  const width = (mask[0] as string).length;
  if (!mask.every(row => typeof row === 'string' && row.length === width && width >= 1 && width <= 8 && /^[#.]+$/u.test(row))) return false;
  if (!mask.some(row => row.includes('#'))) return false;
  const geometry = dotsBoardGeometry(mask as string[]);
  if (geometry.boxes.length > 40) return false;
  if (!Array.isArray(drawn)) return false;
  const seen = new Set<number>();
  for (const edge of drawn as DotsEdge[]) {
    const id = geometry.index.get(`${edge?.orientation}${edge?.row},${edge?.column}`);
    if (id === undefined || seen.has(id)) return false;
    seen.add(id);
  }
  // A practice position may not start with a box already closed.
  if (geometry.boxes.some(box => box.edgeIds.every(id => seen.has(id)))) return false;
  if (candidates !== undefined && (!Array.isArray(candidates) || candidates.length < 2 || candidates.length > 4)) return false;
  if (candidates !== undefined) {
    const labels = new Set<string>();
    for (const candidate of candidates as { label: unknown; edge: DotsEdge }[]) {
      const id = geometry.index.get(`${candidate?.edge?.orientation}${candidate?.edge?.row},${candidate?.edge?.column}`);
      if (typeof candidate?.label !== 'string' || !/^[A-D]$/u.test(candidate.label) || labels.has(candidate.label) || id === undefined || seen.has(id)) return false;
      labels.add(candidate.label);
    }
  }
  if (!['score-rounds', 'match-of-three', 'team-par', 'explain', 'design', 'none'].includes(String(tracker))) return false;
  return Number.isInteger(rounds) && Number(rounds) >= 0 && Number(rounds) <= 6;
}

function validTicTacToe(a: Record<string, unknown>): boolean {
  const { format, panel, heading, size, winLength, misere, blitzSeconds, boards } = a as Record<string, unknown>;
  if (!['multi', 'ultimate', 'position', 'alignment'].includes(String(format))) return false;
  if (!['tally', 'macro', 'routing', 'blitz', 'design', 'none'].includes(String(panel))) return false;
  if (typeof heading !== 'string' || heading.trim().length < 12) return false;
  if (!Number.isInteger(size) || Number(size) < 3 || Number(size) > 5) return false;
  if (!Number.isInteger(winLength) || Number(winLength) < 3 || Number(winLength) > Number(size)) return false;
  if (typeof misere !== 'boolean') return false;
  if (blitzSeconds !== undefined && (!Number.isInteger(blitzSeconds) || Number(blitzSeconds) < 3 || Number(blitzSeconds) > 60)) return false;
  if (!Array.isArray(boards) || boards.length < 1 || boards.length > 9) return false;
  if (format === 'ultimate' && (boards.length !== 9 || size !== 3 || winLength !== 3)) return false;
  if (format === 'alignment' && boards.length !== 1) return false;
  if (format === 'position' && (boards.length < 1 || boards.length > 6)) return false;
  return boards.every((board: unknown) => {
    const b = board as { label?: unknown; toMove?: unknown; cells?: unknown };
    if (typeof b.label !== 'string' || b.label.trim().length === 0) return false;
    if (b.toMove !== undefined && b.toMove !== 'X' && b.toMove !== 'O') return false;
    if ((format === 'position') !== (b.toMove !== undefined)) return false;
    return Array.isArray(b.cells) && b.cells.length === Number(size)
      && b.cells.every(row => typeof row === 'string' && row.length === Number(size) && /^[.XO]+$/u.test(row));
  });
}

function validMazeBoard(grid: unknown, topology: unknown, start: unknown, finish: unknown, route: unknown): boolean {
  if (!Array.isArray(grid) || grid.length < 5 || grid.length > 21 || grid.some(row => typeof row !== 'string' || row.length < 5 || row.length > 21 || row.length !== grid[0]?.length)) return false;
  if (topology !== 'square' && topology !== 'hex') return false;
  if (!Array.isArray(start) || start.length !== 2 || !start.every(Number.isInteger)
    || !Array.isArray(finish) || finish.length !== 2 || !finish.every(Number.isInteger)) return false;
  const height = grid.length, width = grid[0].length;
  const position = (value: unknown): value is number[] => Array.isArray(value) && value.length === 2 && value.every(Number.isInteger)
    && value[0] >= 0 && value[0] < height && value[1] >= 0 && value[1] < width;
  const open = (value: unknown) => position(value) && grid[value[0]][value[1]] === '.';
  if (!open(start) || !open(finish) || start[0] === finish[0] && start[1] === finish[1]
    || !Array.isArray(route) || route.length < 2 || route.length > height * width || route.some(p => !open(p))) return false;
  const key = (p: readonly number[]) => `${p[0]},${p[1]}`;
  if (key(route[0]) !== key(start) || key(route.at(-1)) !== key(finish) || new Set(route.map(key)).size !== route.length) return false;
  const neighbors = (a: readonly number[], b: readonly number[]) => {
    const [r, c] = a, [nr, nc] = b;
    if (topology === 'square') return Math.abs(r - nr) + Math.abs(c - nc) === 1;
    const dc = r % 2 === 0 ? [-1, 0] : [0, 1];
    return r === nr && Math.abs(c - nc) === 1
      || Math.abs(r - nr) === 1 && (nc === c + dc[0] || nc === c + dc[1]);
  };
  return route.every((p, index) => index === 0 || neighbors(route[index - 1], p));
}

/** Shape guards are also publication gates; maze route semantics are exhaustively checked in release tests. */
const WORD_VECTORS: Readonly<Record<WordDirection, readonly [number, number]>> = {
  E: [0, 1], W: [0, -1], S: [1, 0], N: [-1, 0], SE: [1, 1], SW: [1, -1], NE: [-1, 1], NW: [-1, -1],
};

/** Run lengths of filled ('#') cells, read left to right or top to bottom. */
export function nonogramRuns(line: string): number[] {
  const runs: number[] = [];
  let count = 0;
  for (const cell of line) {
    if (cell === '#') count += 1;
    else if (count) { runs.push(count); count = 0; }
  }
  if (count) runs.push(count);
  return runs;
}

function validNonogram(a: Record<string, unknown>): boolean {
  const solution = a.solution;
  if (a.tier !== 'line-logic' && a.tier !== 'trial-check') return false;
  if (!Array.isArray(solution) || solution.length < 5 || solution.length > 10) return false;
  const n = solution.length;
  const rows = solution as string[];
  if (!rows.every(row => typeof row === 'string' && row.length === n && /^[#.]+$/u.test(row))) return false;
  const columns = Array.from({ length: n }, (_, c) => rows.map(row => row[c]).join(''));
  const matches = (clues: unknown, lines: readonly string[]) => Array.isArray(clues) && clues.length === lines.length
    && lines.every((line, index) => JSON.stringify(clues[index]) === JSON.stringify(nonogramRuns(line)));
  return matches(a.rows, rows) && matches(a.columns, columns);
}

function validWordSearch(a: Record<string, unknown>): boolean {
  const { size, grid, directions, words } = a as { size: unknown; grid: unknown; directions: unknown; words: unknown };
  if (a.tier !== 'starter' && a.tier !== 'standard' && a.tier !== 'challenge') return false;
  if (!Number.isInteger(size) || Number(size) < 10 || Number(size) > 14) return false;
  if (!Array.isArray(grid) || grid.length !== size || !grid.every(row => typeof row === 'string' && row.length === size && /^[A-Z]+$/u.test(row))) return false;
  if (!Array.isArray(directions) || directions.length < 1 || !directions.every(d => typeof d === 'string' && d in WORD_VECTORS)) return false;
  if (!Array.isArray(words) || words.length < 1 || words.length > 12) return false;
  const letters = grid as string[];
  return words.every((p: { word?: unknown; row?: unknown; column?: unknown; direction?: unknown }) => {
    if (typeof p.word !== 'string' || !/^[A-Z]{2,}$/u.test(p.word) || !Number.isInteger(p.row) || !Number.isInteger(p.column)) return false;
    if (typeof p.direction !== 'string' || !(p.direction in WORD_VECTORS) || !directions.includes(p.direction)) return false;
    const [dr, dc] = WORD_VECTORS[p.direction as WordDirection];
    const row = Number(p.row) - 1, column = Number(p.column) - 1;
    return [...p.word].every((letter, i) => {
      const r = row + dr * i, c = column + dc * i;
      return r >= 0 && r < letters.length && c >= 0 && c < letters.length && letters[r][c] === letter;
    });
  });
}

export function isPaperActivity(value: unknown): value is PaperActivity {
  if (!value || typeof value !== 'object') return false;
  const a = value as Record<string, unknown>;
  const text = (s: unknown): s is string => typeof s === 'string' && s.trim().length > 0;
  const integer = (n: unknown, min: number, max: number): n is number => Number.isInteger(n) && Number(n) >= min && Number(n) <= max;
  const matrix = (v: unknown): v is string[][] => Array.isArray(v) && v.length >= 2 && v.length <= 16 && v.every(row => Array.isArray(row) && row.length >= 2 && row.length <= 16 && row.length === v[0].length && row.every(cell => typeof cell === 'string' && cell.length <= 3));
  switch (a.type) {
    case 'maze': {
      const maze = a as unknown as MazeActivity;
      const grid = maze.grid;
      if (!validMazeBoard(grid, maze.topology, maze.start, maze.finish, maze.route)
        || maze.shape !== undefined && maze.shape !== 'square' && maze.shape !== 'circle'
        || maze.coordinates !== undefined && typeof maze.coordinates !== 'boolean') return false;
      const height = grid.length, width = grid[0].length;
      const pos = (p: unknown): p is CellPosition => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger)
        && p[0] >= 0 && p[0] < height && p[1] >= 0 && p[1] < width && grid[p[0]][p[1]] === '.';
      const same = (left: CellPosition, right: CellPosition) => left[0] === right[0] && left[1] === right[1];
      if (maze.topology === 'square' && grid.some(row => [...row].some(cell => cell !== '#' && cell !== '.'))
        || maze.topology === 'hex' && grid.some(row => [...row].some(cell => cell !== '#' && cell !== '.' && cell !== '~'))) return false;
      if (maze.entrances !== undefined && (!Array.isArray(maze.entrances) || maze.entrances.length < 1 || maze.entrances.length > 2
        || maze.entrances.some(entrance => !entrance || !pos(entrance.position) || !text(entrance.label))
        || !maze.entrances.some(entrance => same(entrance.position, maze.start)))) return false;
      if (maze.checkpoints !== undefined && (!Array.isArray(maze.checkpoints) || maze.checkpoints.length < 1 || maze.checkpoints.length > 6
        || maze.checkpoints.some(checkpoint => !checkpoint || !pos(checkpoint.position) || !text(checkpoint.label)
          || checkpoint.symbol !== undefined && !text(checkpoint.symbol))
        || maze.checkpoints.map(checkpoint => maze.route.findIndex(p => same(p, checkpoint.position))).some((index, order, all) => index < 0 || order > 0 && index <= all[order - 1]))) return false;
      if (maze.forbidden !== undefined && (!Array.isArray(maze.forbidden) || maze.forbidden.length < 1 || maze.forbidden.length > 8
        || maze.forbidden.some(p => !pos(p)) || maze.forbidden.some(p => maze.route.some(q => same(p, q))))) return false;
      const adjacent = (p: CellPosition, q: CellPosition) => validMazeBoard(grid, maze.topology, p, q, [p, q]);
      if (maze.oneWay !== undefined && (!Array.isArray(maze.oneWay) || maze.oneWay.length < 1 || maze.oneWay.length > 4
        || maze.oneWay.some(arrow => !arrow || !pos(arrow.from) || !pos(arrow.to) || !adjacent(arrow.from, arrow.to)
          || !maze.route.some((p, index) => same(p, arrow.from) && same(maze.route[index + 1] ?? [-1, -1], arrow.to))))) return false;
      if (maze.keyGate !== undefined && (!maze.keyGate || !pos(maze.keyGate.key) || !pos(maze.keyGate.gate)
        || same(maze.keyGate.key, maze.keyGate.gate)
        || maze.route.findIndex(p => same(p, maze.keyGate!.key)) < 0
        || maze.route.findIndex(p => same(p, maze.keyGate!.key)) >= maze.route.findIndex(p => same(p, maze.keyGate!.gate)))) return false;
      if (maze.companion !== undefined && !validMazeBoard(maze.companion.grid, maze.topology, maze.companion.start, maze.companion.finish, maze.companion.route)) return false;
      return true;
    }
    case 'dots-and-boxes': return validDotsBoxes(a);
    case 'tic-tac-toe': return validTicTacToe(a);
    case 'kakuro': return Array.isArray(a.across) && Array.isArray(a.down) && [a.across, a.down].every(sums => sums.length >= 2 && sums.length <= 4 && sums.every(n => integer(n, 3, 30)));
    case 'futoshiki': return matrix(a.grid) && a.grid.length === 4 && a.grid.every(row => row.length === 4 && row.every(c => c === '' || /^[1-4]$/.test(c))) && Array.isArray(a.inequalities) && a.inequalities.length > 0 && a.inequalities.every((v: { a?: unknown; b?: unknown; sign?: unknown }) => {
      const pos = (p: unknown): p is number[] => Array.isArray(p) && p.length === 2 && p.every(n => integer(n, 0, 3));
      return v && pos(v.a) && pos(v.b) && Math.abs(v.a[0] - v.b[0]) + Math.abs(v.a[1] - v.b[1]) === 1 && (v.sign === '<' || v.sign === '>');
    });
    case 'binary': return matrix(a.grid) && a.grid.length === 4 && a.grid.every(row => row.length === 4 && row.every(c => c === '' || c === '0' || c === '1'));
    case 'number-path': return matrix(a.grid) && [3, 4].includes(a.grid.length) && a.grid.every(row => row.length === (a.grid as string[][]).length && row.every(c => c === '' || integer(Number(c), 1, (a.grid as string[][]).length ** 2)));
    case 'bridges': return integer(a.size, 3, 9) && Array.isArray(a.islands) && a.islands.length >= 4 && a.islands.length <= 9 && a.islands.every((i: { x?: unknown; y?: unknown; degree?: unknown }) => i && integer(i.x, 0, Number(a.size) - 1) && integer(i.y, 0, Number(a.size) - 1) && integer(i.degree, 1, 8)) && new Set(a.islands.map((i: {x: number; y: number}) => `${i.x},${i.y}`)).size === a.islands.length;
    case 'loop': return Array.isArray(a.clues) && a.clues.length === 3 && a.clues.every(row => Array.isArray(row) && row.length === 3 && row.every(n => n === null || integer(n, 0, 3)));
    case 'crossword': return matrix(a.grid) && Array.isArray(a.clues) && a.clues.length >= 3 && a.clues.every((c: Record<string, unknown>) => c && integer(c.number, 1, 30) && (c.direction === 'Across' || c.direction === 'Down') && text(c.text) && text(c.answer) && integer(c.row, 0, (a.grid as string[][]).length - 1) && integer(c.column, 0, (a.grid as string[][])[0].length - 1));
    case 'workspace': return ['square', 'coordinate', 'dots', 'ruled', 'cornell', 'handwriting'].includes(String(a.style)) && text(a.caption) && (a.sample === undefined || text(a.sample));
    case 'panels': return [1, 2, 3].includes(Number(a.columns)) && Array.isArray(a.captions) && a.captions.length >= 3 && a.captions.length <= 6 && a.captions.every(text);
    case 'bracket': return a.players === 4 || a.players === 8;
    case 'round-robin': return Array.isArray(a.participants) && [3, 4].includes(a.participants.length) && a.participants.every(text) && new Set(a.participants).size === a.participants.length && Array.isArray(a.rounds) && a.rounds.length === 3 && a.rounds.every(round => Array.isArray(round) && round.length >= 1 && round.length <= 2 && round.every(pair => Array.isArray(pair) && pair.length === 2 && pair[0] !== pair[1] && pair.every(p => (a.participants as string[]).includes(p))));
    case 'form': return Array.isArray(a.sections) && a.sections.length >= 1 && a.sections.length <= 4 && a.sections.every((s: Record<string, unknown>) => s && text(s.heading) && Array.isArray(s.columns) && s.columns.length >= 1 && s.columns.length <= 7 && s.columns.every(text) && integer(s.rows, 1, 10) && (s.labels === undefined || Array.isArray(s.labels) && s.labels.length === s.rows && s.labels.every(text)));
    case 'fleet-grid': {
      const fleet = a as unknown as FleetGridActivity;
      if (!integer(fleet.size, 5, 10) || (fleet.boards !== 1 && fleet.boards !== 2)) return false;
      if (!Array.isArray(fleet.ships) || fleet.ships.length < 1 || fleet.ships.length > 6) return false;
      if (fleet.ships.some(ship => !ship || !text(ship.name) || !integer(ship.length, 2, 6) || ship.length > fleet.size)) return false;
      if (new Set(fleet.ships.map(ship => ship.name)).size !== fleet.ships.length) return false;
      if (fleet.ships.reduce((sum, ship) => sum + ship.length, 0) > Math.floor(fleet.size * fleet.size / 2)) return false;
      if (!integer(fleet.trackerRows, 0, 24)) return false;
      if (fleet.obstacles !== undefined && !integer(fleet.obstacles, 0, 6)) return false;
      return Array.isArray(fleet.legend) && fleet.legend.length <= 6 && fleet.legend.every(text);
    }
    case 'letter-bank': {
      const bank = a as unknown as LetterBankActivity;
      if (!text(bank.category) || !Array.isArray(bank.blankGroups) || bank.blankGroups.length < 1 || bank.blankGroups.length > 4) return false;
      if (bank.blankGroups.some(n => !integer(n, 1, 12)) || bank.blankGroups.reduce((sum, n) => sum + n, 0) > 24) return false;
      if (!integer(bank.missMarkers, 3, 10) || !integer(bank.rounds, 1, 8)) return false;
      return Array.isArray(bank.players) && bank.players.length >= 1 && bank.players.length <= 3 && bank.players.every(text) && new Set(bank.players).size === bank.players.length;
    }
    case 'nonogram': return validNonogram(a);
    case 'word-search': return validWordSearch(a);
    default: return false;
  }
}
