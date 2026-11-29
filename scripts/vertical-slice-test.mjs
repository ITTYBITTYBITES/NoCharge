import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { moveBoard, addTile, hasLegalMove, directionForSwipe } = await vite.ssrLoadModule('/src/modules/arcade/TwentyFortyEight.tsx');
  const { readSliceRecords, updateSliceRecords } = await vite.ssrLoadModule('/src/modules/arcade/game-storage.ts');
  const { NONOGRAM_PUZZLES, dailyNonogram, claimStrokeCell } = await vite.ssrLoadModule('/src/modules/arcade/nonogram-puzzles.ts');
  const { makeNonogramState, phase4cTransition } = await vite.ssrLoadModule('/src/modules/arcade/phase4c-engines.ts');
  assert.equal(directionForSwipe(80, 10), 'right');
  assert.equal(directionForSwipe(1, -70), 'up');
  assert.equal(directionForSwipe(10, 10), null);
  const board = [2, 2, 2, 2, ...Array(12).fill(0)];
  const moved = moveBoard(board, 'left');
  assert.deepEqual(moved.board.slice(0, 4), [4, 4, 0, 0]);
  assert.equal(moved.gained, 8);
  assert.deepEqual(board.slice(0, 4), [2, 2, 2, 2], 'moves do not mutate snapshots');
  assert.deepEqual(addTile(moved.board, 42), addTile(moved.board, 42), 'spawn state is reproducible for undo');
  assert.equal(hasLegalMove(Array.from({length: 16}, (_, i) => (Math.floor(i / 4) + i % 4) % 2 ? 2 : 4)), false);
  const stroke = { seen: new Set() };
  assert.equal(claimStrokeCell(stroke, 3), true);
  assert.equal(claimStrokeCell(stroke, 3), false);
  assert.equal(claimStrokeCell(stroke, 4), true);
  assert.equal(claimStrokeCell(stroke, -1), false);
  let raw = null;
  const storage = { getItem: () => raw, setItem: (_key, value) => { raw = value; } };
  updateSliceRecords(storage, { best: 512, highest: 64 });
  updateSliceRecords(storage, { best: 100, completed: ['heart-5'] });
  assert.deepEqual(readSliceRecords(storage), { best: 512, highest: 64, completed: ['heart-5'] });
  const broken = { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } };
  assert.deepEqual(readSliceRecords(broken), { best: 0, highest: 0, completed: [] });
  assert.doesNotThrow(() => updateSliceRecords(broken, { best: 2 }));
  // Enumerate each possible line, prune by column prefixes and stop at two solutions.
  const countSolutions = (puzzle) => {
    const state = makeNonogramState(puzzle.size, puzzle.id); const n = puzzle.size;
    const clue = (line) => line.join('').split('0').filter(Boolean).map((run) => run.length).join(',');
    const candidates = (target) => Array.from({length: 1 << n}, (_, mask) => Array.from({length: n}, (_, i) => (mask >> i) & 1)).filter((line) => clue(line) === target.join(','));
    const rows = state.rowClues.map(candidates); const columns = state.columnClues.map(candidates); let count = 0;
    const walk = (depth, possible) => {
      if (count >= 2) return;
      if (depth === n) { count++; return; }
      for (const row of rows[depth]) {
        const next = possible.map((choices, col) => choices.filter((line) => line[depth] === row[col]));
        if (next.every((choices) => choices.length)) walk(depth + 1, next);
      }
    };
    walk(0, columns); return count;
  };
  for (const puzzle of NONOGRAM_PUZZLES) assert.equal(countSolutions(puzzle), 1, `${puzzle.id} must have exactly one solution`);
  assert.equal(NONOGRAM_PUZZLES.length, 24);
  assert.equal(dailyNonogram(new Date('2026-11-29T01:00:00Z')).id, dailyNonogram(new Date('2026-11-29T23:00:00Z')).id);
  const initial = makeNonogramState(5);
  const picked = phase4cTransition('nonogram', initial, { type: 'puzzle', id: 'heart-10' }).state;
  assert.equal(picked.puzzleId, 'heart-10');
  assert.equal(picked.size, 10);
  assert.equal(phase4cTransition('nonogram', initial, { type: 'puzzle', id: 'invalid' }).state, initial);
  const marked = phase4cTransition('nonogram', picked, { type: 'mark', index: 0, mark: 2 }).state;
  assert.equal(marked.marks[0], 2);
  for (const size of [5, 10]) {
    const state = makeNonogramState(size);
    const index = state.solution.findIndex(Boolean);
    const hint = phase4cTransition('nonogram', state, { type: 'hint', index }).state;
    assert.equal(hint.marks[index], 1);
    assert.equal(hint.assisted, true);
    assert.equal(state.marks[index], 0, 'hint does not mutate old state');
    const blank = state.solution.findIndex((value) => !value);
    assert.equal(phase4cTransition('nonogram', state, { type: 'hint', index: blank }).state.marks[blank], 2);
    assert.equal(phase4cTransition('nonogram', state, { type: 'hint', index: -1 }).state, state);
  }
  console.log('Vertical slice engine checks passed.');
} finally { await vite.close(); }
