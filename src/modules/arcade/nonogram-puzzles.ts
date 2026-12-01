/** Hand-authored silhouettes with full-color pixel-art reveal palettes. The 10×10 editions double each pixel of the 5×5 original. */
export interface NonogramPuzzle {
  id: string;
  title: string;
  size: 5 | 10;
  rows: readonly string[];
  color: string;
  cellColors: readonly (string | null)[];
}

interface NonogramOriginal {
  id: string;
  title: string;
  rows: readonly string[];
  color: string;
  art: readonly string[];
  palette: Readonly<Record<string, string>>;
}

const originals: readonly NonogramOriginal[] = [
  {
    id: 'heart',
    title: 'Heart',
    color: '#b5173a',
    rows: ['01010', '11111', '11111', '01110', '00100'],
    art: ['.H.R.', 'HHRRR', 'RRRRD', '.RRD.', '..D..'],
    palette: { H: '#c9184a', R: '#b5173a', D: '#8f112d' },
  },
  {
    id: 'diamond',
    title: 'Diamond',
    color: '#0b6e66',
    rows: ['00100', '01110', '11111', '01110', '00100'],
    art: ['..A..', '.ABA.', 'ABCBA', '.ABA.', '..A..'],
    palette: { A: '#0b6e66', B: '#145da0', C: '#1b4d89' },
  },
  {
    id: 'tree',
    title: 'Tree',
    color: '#1e6b3a',
    rows: ['00100', '01110', '11111', '00100', '00100'],
    art: ['..L..', '.LLL.', 'LLFLL', '..T..', '..T..'],
    palette: { L: '#1e6b3a', F: '#14532d', T: '#6c3f1d' },
  },
  {
    id: 'cup',
    title: 'Cup',
    color: '#8c4a1c',
    rows: ['00000', '11110', '10011', '11110', '01100'],
    art: ['.....', 'BBBB.', 'C..CH', 'CCCC.', '.BB..'],
    palette: { B: '#5c2e0e', C: '#8c4a1c', H: '#2b5876' },
  },
  {
    id: 'house',
    title: 'House',
    color: '#9e2a2b',
    rows: ['00100', '01110', '11111', '11011', '11111'],
    art: ['..R..', '.RRR.', 'RRRRR', 'WW.WW', 'WWDWW'],
    palette: { R: '#9e2a2b', W: '#5c4738', D: '#7f4f24' },
  },
  {
    id: 'arrow',
    title: 'Arrow',
    color: '#184e9e',
    rows: ['00100', '01100', '11111', '01100', '00100'],
    art: ['..P..', '.PP..', 'PPSSS', '.PP..', '..P..'],
    palette: { P: '#184e9e', S: '#126782' },
  },
  {
    id: 'cross',
    title: 'Cross',
    color: '#5e3582',
    rows: ['00100', '00100', '11111', '00100', '00100'],
    art: ['..A..', '..A..', 'AACAA', '..A..', '..A..'],
    palette: { A: '#5e3582', C: '#28587b' },
  },
  {
    id: 'boat',
    title: 'Sailboat',
    color: '#1d4e89',
    rows: ['00100', '01100', '01110', '11111', '01110'],
    art: ['..P..', '.SP..', '.SSP.', 'HHHHH', '.WWW.'],
    palette: { P: '#0f6674', S: '#1d4e89', H: '#6f3b1b', W: '#145da0' },
  },
  {
    id: 'flower',
    title: 'Flower',
    color: '#b02356',
    rows: ['01010', '01110', '11111', '01110', '00100'],
    art: ['.P.P.', '.PCP.', 'PPCPP', '.PPP.', '..S..'],
    palette: { P: '#b02356', C: '#8a4b08', S: '#1e6b3a' },
  },
  {
    id: 'cat',
    title: 'Cat',
    color: '#5b3778',
    rows: ['10001', '11011', '11111', '01110', '00100'],
    art: ['D...D', 'DF.FD', 'FEFEF', '.FFF.', '..D..'],
    palette: { D: '#3c2354', F: '#5b3778', E: '#146356' },
  },
  {
    id: 'frame',
    title: 'Frame',
    color: '#2b4560',
    rows: ['11111', '10001', '10001', '10001', '11111'],
    art: ['GFFFG', 'F...F', 'F...F', 'F...F', 'GFFFG'],
    palette: { F: '#2b4560', G: '#8a4b08' },
  },
  {
    id: 'bell',
    title: 'Bell',
    color: '#8a5209',
    rows: ['00100', '01110', '01110', '11111', '00100'],
    art: ['..T..', '.GGG.', '.GGG.', 'RRRRR', '..C..'],
    palette: { T: '#9e2a2b', G: '#8a5209', R: '#6b3d07', C: '#9e2a2b' },
  },
];

function doubleGrid(rows: readonly string[]): string[] {
  return rows.flatMap((row) => {
    const wide = [...row].map((pixel) => pixel.repeat(2)).join('');
    return [wide, wide];
  });
}

function buildCellColors(rows: readonly string[], art: readonly string[], palette: Readonly<Record<string, string>>, fallback: string): (string | null)[] {
  const flatRows = rows.join('');
  const flatArt = art.join('');
  return Array.from({ length: flatRows.length }, (_, index) => {
    if (flatRows[index] !== '1') return null;
    const key = flatArt[index] ?? '';
    return palette[key] ?? fallback;
  });
}

export const NONOGRAM_PUZZLES: readonly NonogramPuzzle[] = originals.flatMap((item) => {
  const rows10 = doubleGrid(item.rows);
  const art10 = doubleGrid(item.art);
  return [
    {
      id: `${item.id}-5`,
      title: item.title,
      size: 5 as const,
      color: item.color,
      rows: item.rows,
      cellColors: buildCellColors(item.rows, item.art, item.palette, item.color),
    },
    {
      id: `${item.id}-10`,
      title: item.title,
      size: 10 as const,
      color: item.color,
      rows: rows10,
      cellColors: buildCellColors(rows10, art10, item.palette, item.color),
    },
  ];
});

export function dailyNonogram(date = new Date()): NonogramPuzzle {
  const day = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000);
  return NONOGRAM_PUZZLES[((day % NONOGRAM_PUZZLES.length) + NONOGRAM_PUZZLES.length) % NONOGRAM_PUZZLES.length]!;
}

export function getNonogramPuzzle(id: string): NonogramPuzzle | undefined {
  return NONOGRAM_PUZZLES.find((puzzle) => puzzle.id === id);
}

/** A stroke visits a cell only once, even if the pointer crosses it repeatedly. */
export function claimStrokeCell(strokeOrSeen: { seen: Set<number> } | Set<number>, index: number): boolean {
  const seen = strokeOrSeen instanceof Set ? strokeOrSeen : strokeOrSeen.seen;
  if (!Number.isInteger(index) || index < 0 || seen.has(index)) return false;
  seen.add(index);
  return true;
}
