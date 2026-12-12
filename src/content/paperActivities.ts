export type CellPosition = readonly [number, number];
export type PaperActivity =
  | { type: 'kakuro'; across: readonly number[]; down: readonly number[] }
  | { type: 'futoshiki'; grid: readonly (readonly string[])[]; inequalities: readonly { a: CellPosition; b: CellPosition; sign: '<' | '>' }[] }
  | { type: 'binary' | 'number-path'; grid: readonly (readonly string[])[] }
  | { type: 'bridges'; size: number; islands: readonly { x: number; y: number; degree: number }[] }
  | { type: 'loop'; clues: readonly (readonly (number | null)[])[] }
  | { type: 'crossword'; grid: readonly (readonly string[])[]; clues: readonly { number: number; direction: 'Across' | 'Down'; text: string; row: number; column: number; answer: string }[] }
  | { type: 'workspace'; style: 'square' | 'coordinate' | 'dots' | 'ruled' | 'cornell' | 'handwriting'; caption: string; sample?: string }
  | { type: 'panels'; captions: readonly string[]; columns: 1 | 2 | 3 }
  | { type: 'bracket'; players: 4 | 8 }
  | { type: 'round-robin'; participants: readonly string[]; rounds: readonly (readonly (readonly [string, string])[])[] }
  | { type: 'form'; sections: readonly { heading: string; columns: readonly string[]; rows: number; labels?: readonly string[] }[] };

/** Shape guards are also publication gates; mathematical checks live in the independent release tests. */
export function isPaperActivity(value: unknown): value is PaperActivity {
  if (!value || typeof value !== 'object') return false;
  const a = value as Record<string, unknown>;
  const text = (s: unknown): s is string => typeof s === 'string' && s.trim().length > 0;
  const integer = (n: unknown, min: number, max: number): n is number => Number.isInteger(n) && Number(n) >= min && Number(n) <= max;
  const matrix = (v: unknown): v is string[][] => Array.isArray(v) && v.length >= 2 && v.length <= 16 && v.every(row => Array.isArray(row) && row.length >= 2 && row.length <= 16 && row.length === v[0].length && row.every(cell => typeof cell === 'string' && cell.length <= 3));
  switch (a.type) {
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
