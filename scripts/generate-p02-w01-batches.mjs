// Builds the authored P02 nonogram and W01 word-search batches. Every nonogram clue is derived from its
// bitmap and must have exactly one solution; every word search is placed by seeded RNG and rejected unless
// each word appears once in all eight directions and no blocked letter sequence appears. Run with --check
// to fail when the committed JSON is stale.
import { readFileSync, writeFileSync } from 'node:fs';
import { cluesFromPicture, solveNonogram } from './lib/nonogram-solver.mjs';

const NONOGRAM_OUT = new URL('../src/content/nonogram-batch.json', import.meta.url);
const WORD_OUT = new URL('../src/content/word-search-batch.json', import.meta.url);

// ---------- Nonograms (P02). Picture: '#' filled, '.' empty. Slot 01 keeps its published slug and title. ----------
const NONOGRAMS = [
  { slotId: 'P02-01', slug: 'flower-garden-nonogram', title: 'Flower Garden 5×5 Nonogram', featured: true,
    summary: 'Use the row and column clues to uncover a small flower picture. Mark filled squares and empty Xs with a pencil; the outline stays readable in monochrome.',
    picture: ['.#.#.', '.###.', '#####', '.###.', '..#..'] },
  { slotId: 'P02-02', slug: 'nonograms-5x5-full-line-starter', title: 'Dot in a Frame 5×5 Nonogram',
    summary: 'A 5×5 starter with a full outer frame and one centre dot. The whole edge rows and columns come first.',
    picture: ['#####', '#...#', '#.#.#', '#...#', '#####'] },
  { slotId: 'P02-03', slug: 'nonograms-5x5-overlap-starter', title: 'Balloon 5×5 Nonogram',
    summary: 'A 5×5 balloon with a three-cell middle row. Long clues overlap the centre, so some squares are certain before you check the rest.',
    picture: ['.###.', '#####', '#.#.#', '.###.', '..#..'] },
  { slotId: 'P02-04', slug: 'nonograms-5x5-separated-runs', title: 'Tree 5×5 Nonogram',
    summary: 'A 5×5 tree with a full crown row and a one-column trunk. Keep the single-square runs apart when you fill the trunk.',
    picture: ['..#..', '.###.', '#####', '..#..', '..#..'] },
  { slotId: 'P02-05', slug: 'nonograms-5x5-edge-led-deductions', title: 'Window Panes 5×5 Nonogram',
    summary: 'A 5×5 window with full top and bottom rows. The edge clues fix the frame before you place the inner panes.',
    picture: ['#####', '#.#.#', '#####', '#.#.#', '#####'] },
  { slotId: 'P02-06', slug: 'nonograms-5x5-cross-checking-practice', title: 'Cross-Check Path 5×5 Nonogram',
    summary: 'A 5×5 path that the row and column clues alone do not finish. Test a guess against both clue sets before you commit to it.',
    picture: ['..#.#', '...##', '##..#', '###..', '###..'] },
  { slotId: 'P02-07', slug: 'nonograms-6x6-two-run-rows', title: 'Mushroom 6×6 Nonogram',
    summary: 'A 6×6 mushroom whose cap rows hold two runs each. Place each cap run from both ends of its row.',
    picture: ['..##..', '.####.', '######', '..##..', '..##..', '.####.'] },
  { slotId: 'P02-08', slug: 'nonograms-6x6-empty-line-deductions', title: 'Sailboat 6×6 Nonogram',
    summary: 'A 6×6 sailboat with an empty top row. Zero clues clear whole lines first, which narrows the sail and hull.',
    picture: ['......', '..#...', '..##..', '######', '.#####', '..###.'] },
  { slotId: 'P02-09', slug: 'nonograms-6x6-alternating-clue-lengths', title: 'Star 6×6 Nonogram',
    summary: 'A 6×6 star with clue lengths that alternate between short and long. Compare each long run with the short runs beside it.',
    picture: ['..#...', '.###..', '#####.', '.###..', '..#...', '......'] },
  { slotId: 'P02-10', slug: 'nonograms-6x6-asymmetric-silhouette', title: 'Kite 6×6 Nonogram',
    summary: 'A 6×6 kite with a tail on one side only. Mirror-copying either half of the grid will not solve it.',
    picture: ['..#...', '.###..', '#####.', '..###.', '..#.#.', '.#....'] },
  { slotId: 'P02-11', slug: 'nonograms-6x6-center-overlap', title: 'Heart 6×6 Nonogram',
    summary: 'A 6×6 heart with long centre rows. The overlap in those rows fixes the middle squares before the edges.',
    picture: ['.##.##', '######', '######', '.####.', '..##..', '......'] },
  { slotId: 'P02-12', slug: 'nonograms-8x8-three-run-practice', title: 'Garden Bird 8×8 Nonogram',
    summary: 'An 8×8 garden bird with several rows of three-cell runs. Check each three-run clue against the neighbouring rows.',
    picture: ['..##....', '.####...', '##.###..', '#.####..', '######..', '.####.#.', '..##.###', '...##...'] },
  { slotId: 'P02-13', slug: 'nonograms-8x8-border-led-puzzle', title: 'Window Frame 8×8 Nonogram',
    summary: 'An 8×8 window with a filled border. The edge clues lock the frame, and the inner panes follow from it.',
    picture: ['########', '#......#', '#.####.#', '#.#..#.#', '#.#..#.#', '#.####.#', '#......#', '########'] },
  { slotId: 'P02-14', slug: 'nonograms-8x8-sparse-silhouette', title: 'Pine Tree 8×8 Nonogram',
    summary: 'An 8×8 pine tree on a sparse grid. Empty rows and columns around the tree become useful clues.',
    picture: ['........', '...#....', '..###...', '.#####..', '..###...', '..#.#...', '........', '........'] },
  { slotId: 'P02-15', slug: 'nonograms-8x8-intersecting-overlaps', title: 'Padlock 8×8 Nonogram',
    summary: 'An 8×8 padlock whose shackle and body cross the same rows and columns. Each solved line helps the next one.',
    picture: ['........', '.#####..', '#.....#.', '#.###.#.', '#.#...#.', '#.#####.', '#.......', '.######.'] },
  { slotId: 'P02-16', slug: 'nonograms-8x8-empty-cell-reasoning', title: 'Stepping Stones 8×8 Nonogram',
    summary: 'An 8×8 scatter of stones that needs trial and check. Test one cell, follow the clues, and keep it only if no line breaks.',
    picture: ['.#....##', '###.##..', '.....##.', '##...#.#', '....#.##', '##.##..#', '...#...#', '..###...'] },
  { slotId: 'P02-17', slug: 'nonograms-10x10-framed-silhouette', title: 'Framed Lantern 10×10 Nonogram',
    summary: 'A 10×10 lantern inside a full frame. The frame gives the first complete lines; the lantern needs careful inner runs.',
    picture: ['##########', '#........#', '#.######.#', '#.#....#.#', '#.#.##.#.#', '#.#....#.#', '#.######.#', '#........#', '##########', '..........'] },
  { slotId: 'P02-18', slug: 'nonograms-10x10-many-short-runs', title: 'Checkerboard Stripes 10×10 Nonogram',
    summary: 'A 10×10 striped pattern with many one-cell runs. Count each gap carefully in every row and column.',
    picture: ['#.#.#.#.#.', '.#.#.#.#.#', '#.#.#.#.#.', '.#.#.#.#.#', '##########', '.#.#.#.#.#', '#.#.#.#.#.', '.#.#.#.#.#', '#.#.#.#.#.', '.#.#.#.#.#'] },
  { slotId: 'P02-19', slug: 'nonograms-10x10-long-run-overlaps', title: 'Hand Bell 10×10 Nonogram',
    summary: 'A 10×10 bell with long rows that overlap near the middle. The widest rows are the best place to start.',
    picture: ['..##......', '.####.....', '##########', '##########', '.########.', '..######..', '...####...', '....##....', '..........', '..........'] },
  { slotId: 'P02-20', slug: 'nonograms-10x10-asymmetric-object', title: 'Mug with Handle 10×10 Nonogram',
    summary: 'A 10×10 mug with its handle on one side. The picture is not symmetric, so each clue has to be checked on its own.',
    picture: ['.........#', '#######.##', '#.....#..#', '#.....###.', '#.....#...', '#.....###.', '#########.', '..........', '..........', '..........'] },
];

const runWord = (runs) => runs.join(' ');

export function buildNonogram(spec) {
  const pictureRows = spec.picture;
  const size = pictureRows.length;
  for (const row of pictureRows) if (row.length !== size) throw new Error(`${spec.slotId}: picture must be square`);
  const { rowClues, colClues } = cluesFromPicture(pictureRows);
  const { solutions, lineOnly } = solveNonogram(rowClues, colClues, 2);
  if (solutions.length !== 1) throw new Error(`${spec.slotId}: expected one solution, found ${solutions.length}`);
  const tier = lineOnly ? 'line-logic' : 'trial-check';
  const longestRow = rowClues.reduce((best, runs, index) => (Math.max(...runs, 0) > best.value ? { value: Math.max(...runs), index } : best), { value: -1, index: 0 });
  const longestColumn = colClues.reduce((best, runs, index) => (Math.max(...runs, 0) > best.value ? { value: Math.max(...runs), index } : best), { value: -1, index: 0 });
  const tierNote = lineOnly ? 'Row and column clues alone solve it, with no guessing.' : 'The clues alone need one checked guess; confirm each guess against every row and column.';
  return {
    leafId: 'P02',
    slotId: spec.slotId,
    slug: spec.slug,
    title: spec.title,
    summary: spec.summary,
    featured: Boolean(spec.featured),
    tier,
    instructions: `${tierNote} Fill a square only when a clue proves it; mark proven empty squares with a light X. The answer key shows the finished picture on its own page.`,
    prompts: [
      `The longest row clue is ${longestRow.value} in row ${longestRow.index + 1}; start there.`,
      `The longest column clue is ${longestColumn.value} in column ${longestColumn.index + 1}.`,
    ],
    answers: [`The picture has one solution; the answer key shows it.`],
    activity: {
      type: 'nonogram',
      tier,
      rows: rowClues,
      columns: colClues,
      solution: pictureRows,
    },
  };
}

// ---------- Word searches (W01) ----------
const DIRS = { E: [0, 1], W: [0, -1], S: [1, 0], N: [-1, 0], SE: [1, 1], SW: [1, -1], NE: [-1, 1], NW: [-1, -1] };
const ALL_EIGHT = ['E', 'W', 'S', 'N', 'SE', 'SW', 'NE', 'NW'];
const ORTHO = ['E', 'W', 'S', 'N'];
const FORWARD = ['E', 'S', 'SE'];
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
// Short screen for unintended, offensive letter sequences in random fill; a basic check, not a full filter.
const BLOCKED = ['FUCK', 'SHIT', 'BITCH', 'CUNT', 'COCK', 'DICK', 'PISS', 'SLUT', 'NAZI', 'RAPE', 'TWAT', 'WHORE', 'KIKE', 'SPIC'];

const WORD_SHEETS = [
  { slotId: 'W01-01', slug: 'space-word-search', title: 'Space Word Search', size: 12, dirs: ALL_EIGHT, featured: true,
    words: ['STAR', 'MOON', 'ORBIT', 'COMET', 'ROCKET', 'PLANET'],
    summary: 'Find six space words in a large-print 12×12 grid. Words run in all eight directions, and the word list sits beside the puzzle.' },
  { slotId: 'W01-02', slug: 'word-searches-garden-tool-vocabulary', title: 'Garden Tools Word Search', size: 10, dirs: FORWARD,
    words: ['RAKE', 'HOE', 'SPADE', 'TROWEL', 'HOSE', 'FORK'],
    summary: 'A 10×10 starter with six garden tools, all running forward: left to right, top to bottom, or diagonally down and right.' },
  { slotId: 'W01-03', slug: 'word-searches-woodland-animal-names', title: 'Woodland Animal Word Search', size: 12, dirs: ORTHO,
    words: ['FOX', 'OWL', 'DEER', 'BADGER', 'MOLE', 'WOLF', 'BEAVER'],
    summary: 'A 12×12 search for seven woodland animals. Words read across or down in either direction.' },
  { slotId: 'W01-04', slug: 'word-searches-ocean-habitat-words', title: 'Ocean Habitat Word Search', size: 14, dirs: ALL_EIGHT,
    words: ['REEF', 'KELP', 'CORAL', 'TIDE', 'SHELL', 'CRAB', 'DOLPHIN', 'SQUID'],
    summary: 'A 14×14 search for eight ocean habitat words in every direction, with the list printed next to the grid.' },
  { slotId: 'W01-05', slug: 'word-searches-weather-observation-words', title: 'Weather Words Word Search', size: 10, dirs: FORWARD,
    words: ['RAIN', 'SNOW', 'WIND', 'CLOUD', 'FROST', 'HAIL'],
    summary: 'A 10×10 starter for weather words. Each word runs forward, which makes it a good first search for younger solvers.' },
  { slotId: 'W01-06', slug: 'word-searches-night-sky-vocabulary', title: 'Night Sky Word Search', size: 14, dirs: ALL_EIGHT,
    words: ['ECLIPSE', 'ZENITH', 'METEOR', 'GALAXY', 'DUSK', 'AURORA', 'NEBULA', 'CRATER'],
    summary: 'A 14×14 night sky search with eight vocabulary words, including several longer words that cross the grid.' },
  { slotId: 'W01-07', slug: 'word-searches-musical-instrument-names', title: 'Musical Instrument Word Search', size: 12, dirs: ORTHO,
    words: ['VIOLIN', 'FLUTE', 'DRUM', 'PIANO', 'OBOE', 'TUBA', 'HARP', 'CELLO'],
    summary: 'A 12×12 search for eight instrument names. Words read across or down, forwards or backwards.' },
  { slotId: 'W01-08', slug: 'word-searches-kitchen-utensil-words', title: 'Kitchen Utensil Word Search', size: 10, dirs: FORWARD,
    words: ['LADLE', 'SPATULA', 'WHISK', 'GRATER', 'TONGS', 'SIEVE', 'SKEWER'],
    summary: 'A 10×10 search for seven kitchen utensils, with forward-only words for a quick warm-up.' },
  { slotId: 'W01-09', slug: 'word-searches-library-vocabulary', title: 'Library Words Word Search', size: 12, dirs: ORTHO,
    words: ['CATALOG', 'SHELF', 'INDEX', 'AUTHOR', 'BOOKMARK', 'ATLAS', 'JOURNAL', 'ARCHIVE'],
    summary: 'A 12×12 search for eight library words. Use it before a reading session to name the parts of a library.' },
  { slotId: 'W01-10', slug: 'word-searches-everyday-transport-words', title: 'Everyday Transport Word Search', size: 10, dirs: FORWARD,
    words: ['BUS', 'TRAM', 'FERRY', 'TAXI', 'TRAIN', 'BIKE', 'SCOOTER'],
    summary: 'A 10×10 search for seven ways to get around, with forward-only words and a short list.' },
  { slotId: 'W01-11', slug: 'word-searches-geometric-shape-names', title: 'Geometric Shapes Word Search', size: 14, dirs: ALL_EIGHT,
    words: ['CIRCLE', 'SQUARE', 'TRIANGLE', 'RHOMBUS', 'OVAL', 'PENTAGON', 'HEXAGON', 'CUBE'],
    summary: 'A 14×14 search for eight shape names, with directions that include diagonals in both directions.' },
  { slotId: 'W01-12', slug: 'word-searches-tree-and-leaf-words', title: 'Tree and Leaf Word Search', size: 12, dirs: ORTHO,
    words: ['MAPLE', 'OAK', 'BIRCH', 'WILLOW', 'ASPEN', 'CEDAR', 'LEAF', 'ROOT'],
    summary: 'A 12×12 search for eight tree and leaf words, useful with a nature walk or a leaf-identification sheet.' },
  { slotId: 'W01-13', slug: 'word-searches-birdwatching-vocabulary', title: 'Birdwatching Word Search', size: 14, dirs: ALL_EIGHT,
    words: ['PERCH', 'FEATHER', 'MIGRATE', 'NEST', 'WING', 'BEAK', 'FLOCK', 'TALON'],
    summary: 'A 14×14 search for eight birdwatching words, including the longer word MIGRATE.' },
  { slotId: 'W01-14', slug: 'word-searches-camping-equipment-words', title: 'Camping Gear Word Search', size: 12, dirs: ORTHO,
    words: ['TENT', 'STOVE', 'COMPASS', 'LANTERN', 'HATCHET', 'CANTEEN', 'TARP', 'MAP'],
    summary: 'A 12×12 search for eight camping items. Pack-list practice that stays on paper.' },
  { slotId: 'W01-15', slug: 'word-searches-friendly-community-places', title: 'Community Places Word Search', size: 12, dirs: ORTHO,
    words: ['LIBRARY', 'PARK', 'BAKERY', 'CLINIC', 'MARKET', 'SCHOOL', 'MUSEUM', 'CAFE'],
    summary: 'A 12×12 search for eight places in a neighbourhood, a useful starting point for a map or a local walk.' },
  { slotId: 'W01-16', slug: 'word-searches-theater-backstage-vocabulary', title: 'Backstage Theater Word Search', size: 14, dirs: ALL_EIGHT,
    words: ['CURTAIN', 'CUE', 'WINGS', 'PROMPT', 'SPOTLIGHT', 'SCRIM', 'RIGGING', 'SCENE'],
    summary: 'A 14×14 search for eight backstage terms, with the longer words crossing the grid in every direction.' },
  { slotId: 'W01-17', slug: 'word-searches-board-game-vocabulary', title: 'Board Game Word Search', size: 10, dirs: FORWARD,
    words: ['DICE', 'TOKEN', 'BOARD', 'PAWN', 'TURN', 'DECK', 'SCORE', 'RULES'],
    summary: 'A 10×10 search for eight board-game words. Keep the rules sheet nearby for a quick game-night warm-up.' },
  { slotId: 'W01-18', slug: 'word-searches-building-material-words', title: 'Building Materials Word Search', size: 12, dirs: ORTHO,
    words: ['BRICK', 'MORTAR', 'TIMBER', 'GRAVEL', 'CONCRETE', 'PLASTER', 'STONE', 'SLATE'],
    summary: 'A 12×12 search for eight building materials, with longer words such as CONCRETE and PLASTER.' },
  { slotId: 'W01-19', slug: 'word-searches-river-landscape-words', title: 'River Landscape Word Search', size: 14, dirs: ALL_EIGHT,
    words: ['DELTA', 'BANK', 'RAPIDS', 'CURRENT', 'ISLAND', 'BEND', 'POOL', 'MEADOW'],
    summary: 'A 14×14 search for eight river landscape words in every direction, with a short list of common terms.' },
  { slotId: 'W01-20', slug: 'word-searches-desert-habitat-words', title: 'Desert Habitat Word Search', size: 14, dirs: ALL_EIGHT,
    words: ['DUNE', 'CACTUS', 'MESA', 'OASIS', 'SCORPION', 'LIZARD', 'SANDSTORM', 'CANYON'],
    summary: 'A 14×14 search for eight desert habitat words, including the longest list in this set.' },
];

/** Exact count of a word's occurrences in any of the eight directions, from every start cell. */
function countWordOccurrences(grid, word) {
  const n = grid.length;
  let total = 0;
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      for (const [dr, dc] of Object.values(DIRS)) {
        let match = true;
        for (let i = 0; i < word.length && match; i += 1) {
          const rr = r + dr * i, cc = c + dc * i;
          if (rr < 0 || rr >= n || cc < 0 || cc >= n || grid[rr][cc] !== word[i]) match = false;
        }
        if (match) total += 1;
      }
    }
  }
  return total;
}

/** Each intended word appears exactly once in any direction, and no blocked sequence appears at all. */
function sheetIsClean(grid, words) {
  if (words.some(word => countWordOccurrences(grid, word) !== 1)) return false;
  return BLOCKED.every(bad => countWordOccurrences(grid, bad) === 0);
}

function placeWords(sheet, seed) {
  const n = sheet.size;
  for (let attempt = 0; attempt < 400; attempt += 1) {
    let s = (seed + attempt * 7919) >>> 0;
    const rand = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    const grid = Array.from({ length: n }, () => Array(n).fill(''));
    const placements = [];
    const ordered = [...sheet.words].sort((a, b) => b.length - a.length);
    let ok = true;
    for (const word of ordered) {
      let placed = false;
      for (let tries = 0; tries < 600 && !placed; tries += 1) {
        const dir = sheet.dirs[Math.floor(rand() * sheet.dirs.length)];
        const [dr, dc] = DIRS[dir];
        const r = Math.floor(rand() * n), c = Math.floor(rand() * n);
        const endR = r + dr * (word.length - 1), endC = c + dc * (word.length - 1);
        if (endR < 0 || endR >= n || endC < 0 || endC >= n) continue;
        let fits = true;
        for (let i = 0; i < word.length && fits; i += 1) {
          const cell = grid[r + dr * i][c + dc * i];
          if (cell && cell !== word[i]) fits = false;
        }
        if (!fits) continue;
        for (let i = 0; i < word.length; i += 1) grid[r + dr * i][c + dc * i] = word[i];
        placements.push({ word, row: r + 1, column: c + 1, direction: dir });
        placed = true;
      }
      if (!placed) { ok = false; break; }
    }
    if (!ok) continue;
    for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) if (!grid[r][c]) grid[r][c] = ALPHABET[Math.floor(rand() * 26)];
    const rows = grid.map(row => row.join(''));
    if (!sheetIsClean(rows, sheet.words)) continue;
    return { grid: rows, placements: placements.sort((a, b) => sheet.words.indexOf(a.word) - sheet.words.indexOf(b.word)) };
  }
  throw new Error(`${sheet.slotId}: could not place every word on a clean grid`);
}

const DIRECTION_TEXT = {
  E: 'left to right', W: 'right to left', S: 'top to bottom', N: 'bottom to top',
  SE: 'diagonally down and to the right', SW: 'diagonally down and to the left',
  NE: 'diagonally up and to the right', NW: 'diagonally up and to the left',
};

export function buildWordSearch(sheet, index) {
  const { grid, placements } = placeWords(sheet, 20261225 + index * 104729);
  const dirText = sheet.dirs.length === 8 ? 'in all eight directions' : sheet.dirs.length === 4 ? 'across or down, forwards or backwards' : 'forward only';
  const longest = sheet.words.reduce((a, b) => (b.length > a.length ? b : a));
  const tier = sheet.dirs.length === 8 ? 'challenge' : sheet.dirs.length === 4 ? 'standard' : 'starter';
  return {
    leafId: 'W01',
    slotId: sheet.slotId,
    slug: sheet.slug,
    title: sheet.title,
    summary: sheet.summary,
    featured: Boolean(sheet.featured),
    tier,
    instructions: `Words run ${dirText}. Circle each word as you find it and check it off in the list. The answer key lists where each word starts and which way it runs.`,
    prompts: [
      sheet.dirs.length === 8
        ? 'Words run in all eight directions: across, down, diagonally, and backwards.'
        : `Words run ${sheet.dirs.map(d => DIRECTION_TEXT[d]).join('; ')}.`,
      `The longest word is ${longest} (${longest.length} letters).`,
    ],
    answers: placements.map(p => `${p.word}: row ${p.row}, column ${p.column}, ${DIRECTION_TEXT[p.direction]}.`),
    activity: {
      type: 'word-search',
      tier,
      size: sheet.size,
      directions: sheet.dirs,
      grid,
      words: placements,
    },
  };
}

const LIVE_NONOGRAM = NONOGRAMS.map(buildNonogram);
const LIVE_WORDS = WORD_SHEETS.map(buildWordSearch);

function serialize(records) { return `${JSON.stringify(records, null, 2)}\n`; }

const nonogramText = serialize(LIVE_NONOGRAM);
const wordText = serialize(LIVE_WORDS);

if (process.argv.includes('--check')) {
  const stale = [];
  if (readFileSync(NONOGRAM_OUT, 'utf8') !== nonogramText) stale.push('nonogram-batch.json');
  if (readFileSync(WORD_OUT, 'utf8') !== wordText) stale.push('word-search-batch.json');
  if (stale.length) { console.error(`Stale generated batches: ${stale.join(', ')}. Run node scripts/generate-p02-w01-batches.mjs`); process.exit(1); }
  console.log('P02/W01 batches are current.');
} else {
  writeFileSync(NONOGRAM_OUT, nonogramText);
  writeFileSync(WORD_OUT, wordText);
  const tiers = (records) => records.reduce((acc, r) => ({ ...acc, [r.tier]: (acc[r.tier] ?? 0) + 1 }), {});
  console.log(`Wrote ${LIVE_NONOGRAM.length} nonograms ${JSON.stringify(tiers(LIVE_NONOGRAM))} and ${LIVE_WORDS.length} word searches ${JSON.stringify(tiers(LIVE_WORDS))}.`);
}
