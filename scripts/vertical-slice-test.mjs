import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { moveBoard, addTile, hasLegalMove, directionForSwipe } = await vite.ssrLoadModule('/src/modules/arcade/TwentyFortyEight.tsx');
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
