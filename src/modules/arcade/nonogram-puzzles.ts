/** Hand-authored silhouettes. The 10×10 editions double each pixel of the 5×5 original. */
export interface NonogramPuzzle { id: string; title: string; size: 5 | 10; rows: readonly string[]; color: string }
const originals: readonly { id: string; title: string; rows: readonly string[]; color: string }[] = [
  { id: 'heart', title: 'Heart', rows: ['01010', '11111', '11111', '01110', '00100'], color: '#b72e53' },
  { id: 'diamond', title: 'Diamond', rows: ['00100', '01110', '11111', '01110', '00100'], color: '#087d78' },
  { id: 'tree', title: 'Tree', rows: ['00100', '01110', '11111', '00100', '00100'], color: '#287447' },
  { id: 'cup', title: 'Cup', rows: ['00000', '11110', '10011', '11110', '01100'], color: '#a65620' },
  { id: 'house', title: 'House', rows: ['00100', '01110', '11111', '11011', '11111'], color: '#89502d' },
  { id: 'arrow', title: 'Arrow', rows: ['00100', '01100', '11111', '01100', '00100'], color: '#325fa8' },
  { id: 'cross', title: 'Cross', rows: ['00100', '00100', '11111', '00100', '00100'], color: '#8a5796' },
  { id: 'boat', title: 'Sailboat', rows: ['00100', '01100', '01110', '11111', '01110'], color: '#287093' },
  { id: 'flower', title: 'Flower', rows: ['01010', '01110', '11111', '01110', '00100'], color: '#b35b18' },
  { id: 'cat', title: 'Cat', rows: ['10001', '11011', '11111', '01110', '00100'], color: '#754d86' },
  { id: 'frame', title: 'Frame', rows: ['11111', '10001', '10001', '10001', '11111'], color: '#375d90' },
  { id: 'bell', title: 'Bell', rows: ['00100', '01110', '01110', '11111', '00100'], color: '#906008' },
];
export const NONOGRAM_PUZZLES: readonly NonogramPuzzle[] = originals.flatMap((item) => [
  { ...item, id: `${item.id}-5`, size: 5 as const },
  { ...item, id: `${item.id}-10`, size: 10 as const, rows: item.rows.flatMap((row) => { const wide = [...row].map((pixel) => pixel.repeat(2)).join(''); return [wide, wide]; }) },
]);
export function dailyNonogram(date: Date): NonogramPuzzle {
  const day = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000);
  return NONOGRAM_PUZZLES[((day % NONOGRAM_PUZZLES.length) + NONOGRAM_PUZZLES.length) % NONOGRAM_PUZZLES.length]!;
}
export function getNonogramPuzzle(id: string): NonogramPuzzle | undefined { return NONOGRAM_PUZZLES.find((puzzle) => puzzle.id === id); }

/** A stroke visits a cell only once, even if the pointer crosses it repeatedly. */
export function claimStrokeCell(stroke: { seen: Set<number> }, index: number): boolean {
  if (!Number.isInteger(index) || index < 0 || stroke.seen.has(index)) return false;
  stroke.seen.add(index); return true;
}
