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
export type PaperActivity =
  | { type: 'kakuro'; across: readonly number[]; down: readonly number[] }
  | { type: 'futoshiki'; grid: readonly (readonly string[])[]; inequalities: readonly { a: CellPosition; b: CellPosition; sign: '<' | '>' }[] }
  | { type: 'binary' | 'number-path'; grid: readonly (readonly string[])[] }
  | { type: 'bridges'; size: number; islands: readonly { x: number; y: number; degree: number }[] }
  | { type: 'loop'; clues: readonly (readonly (number | null)[])[] }
  | { type: 'crossword'; grid: readonly (readonly string[])[]; clues: readonly { number: number; direction: 'Across' | 'Down'; text: string; row: number; column: number; answer: string }[] }
  | MazeActivity
  | { type: 'workspace'; style: 'square' | 'coordinate' | 'dots' | 'ruled' | 'cornell' | 'handwriting'; caption: string; sample?: string }
  | { type: 'panels'; captions: readonly string[]; columns: 1 | 2 | 3 }
  | { type: 'bracket'; players: 4 | 8 }
  | { type: 'round-robin'; participants: readonly string[]; rounds: readonly (readonly (readonly [string, string])[])[] }
  | { type: 'form'; sections: readonly { heading: string; columns: readonly string[]; rows: number; labels?: readonly string[] }[] };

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
    default: return false;
  }
}
