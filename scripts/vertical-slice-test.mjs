import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

function contrastAgainstWhite(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return 1.05 / (lum + 0.05);
}

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
try {
  const { readSliceRecords, updateSliceRecords } = await vite.ssrLoadModule('/src/modules/arcade/game-storage.ts');
  const { NONOGRAM_PUZZLES, dailyNonogram, claimStrokeCell } = await vite.ssrLoadModule('/src/modules/arcade/nonogram-puzzles.ts');
  const { makeNonogramState, phase4cTransition } = await vite.ssrLoadModule('/src/modules/arcade/phase4c-engines.ts');
  const { moveBoard, hasLegalMove, directionForSwipe } = await vite.ssrLoadModule('/src/modules/arcade/TwentyFortyEight.tsx');
  const { ArcadeRuntimeCoordinator } = await vite.ssrLoadModule('/src/modules/arcade/runtime.ts');

  const brokenStorage = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
  };
  assert.deepEqual(readSliceRecords(brokenStorage), { best: 0, highest: 0, completed: [] });
  assert.deepEqual(updateSliceRecords(brokenStorage, { best: 32, highest: 16, completed: ['diamond-5'] }), { best: 32, highest: 16, completed: ['diamond-5'] });

  const memory = new Map();
  const memoryStorage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
  };
  assert.deepEqual(updateSliceRecords(memoryStorage, { best: 64, highest: 32, completed: ['heart-5'] }), { best: 64, highest: 32, completed: ['heart-5'] });
  assert.deepEqual(updateSliceRecords(memoryStorage, { best: 16, highest: 64, completed: ['heart-5', 'tree-10'] }), { best: 64, highest: 64, completed: ['heart-5', 'tree-10'] });

  // Twenty Forty-Eight slide kinematics, merge metadata, swipe threshold, and legal-move detection
  const slid = moveBoard([2, 0, 0, 2, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 'left');
  assert.equal(slid.changed, true);
  assert.equal(slid.gained, 4);
  assert.deepEqual(slid.board.slice(0, 8), [4, 0, 0, 0, 4, 0, 0, 0]);
  assert.deepEqual(slid.cellMeta[0], { steps: 3, merged: true });
  assert.deepEqual(slid.cellMeta[4], { steps: 1, merged: false });
  assert.equal(directionForSwipe(12, 8), null);
  assert.equal(directionForSwipe(42, 10), 'right');
  assert.equal(hasLegalMove([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2]), false);
  assert.equal(hasLegalMove([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 4]), true);

  const clues = (line) => line.map(Number).join('').split('0').filter(Boolean).map((run) => run.length);
  function lineOptions(size, target) {
    const out = [];
    for (let mask = 0; mask < (1 << size); mask += 1) {
      const line = Array.from({ length: size }, (_, bit) => Boolean(mask & (1 << (size - 1 - bit))));
      if (JSON.stringify(clues(line)) === JSON.stringify(target)) out.push(line);
    }
    return out;
  }
  function countSolutions(puzzle) {
    const size = puzzle.size;
    const solution = puzzle.rows.join('').split('').map((cell) => cell === '1');
    const rowOpts = Array.from({ length: size }, (_, r) => lineOptions(size, clues(solution.slice(r * size, (r + 1) * size))));
    const colTargets = Array.from({ length: size }, (_, c) => clues(Array.from({ length: size }, (_, r) => solution[r * size + c])));
    let colOpts = colTargets.map((target) => lineOptions(size, target));
    let count = 0;
    function search(row) {
      if (count > 1) return;
      if (row === size) { count += 1; return; }
      const saved = colOpts;
      for (const line of rowOpts[row]) {
        const nextCols = saved.map((opts, c) => opts.filter((col) => col[row] === line[c]));
        if (nextCols.every((opts) => opts.length > 0)) {
          colOpts = nextCols;
          search(row + 1);
        }
      }
      colOpts = saved;
    }
    search(0);
    return count;
  }

  assert.equal(NONOGRAM_PUZZLES.length, 24);
  assert.equal(NONOGRAM_PUZZLES.filter((p) => p.size === 5).length, 12);
  assert.equal(NONOGRAM_PUZZLES.filter((p) => p.size === 10).length, 12);

  for (const puzzle of NONOGRAM_PUZZLES) {
    assert.equal(countSolutions(puzzle), 1, `${puzzle.id} must have exactly one solution`);
    assert.equal(puzzle.cellColors.length, puzzle.size * puzzle.size, `${puzzle.id} has full pixel-art color map`);
    const flatRows = puzzle.rows.join('');
    const usedColors = new Set();
    for (let i = 0; i < flatRows.length; i += 1) {
      if (flatRows[i] === '1') {
        assert.match(puzzle.cellColors[i] ?? '', /^#[0-9a-f]{6}$/i, `${puzzle.id} filled pixel ${i} has hex color`);
        assert.ok(contrastAgainstWhite(puzzle.cellColors[i]) >= 4.5, `${puzzle.id} pixel color ${puzzle.cellColors[i]} clears 4.5:1 WCAG contrast on white glyph`);
        usedColors.add(puzzle.cellColors[i].toLowerCase());
      } else {
        assert.equal(puzzle.cellColors[i], null, `${puzzle.id} empty pixel ${i} has null color`);
      }
    }
    assert.ok(usedColors.size >= 2, `${puzzle.id} uses multi-tone pixel-art reveal colors`);
  }

  assert.equal(dailyNonogram(new Date('2026-12-01T00:00:00Z')).id, dailyNonogram(new Date('2026-12-01T23:59:59Z')).id);
  assert.notEqual(dailyNonogram(new Date('2026-12-01T00:00:00Z')).id, dailyNonogram(new Date('2026-12-02T00:00:00Z')).id);

  // Nonogram fill, mark-empty, hint-assisted, and completion transitions
  let nonogramState = makeNonogramState(5, 'heart-5');
  assert.equal(nonogramState.cellColors.length, 25);
  const hinted = phase4cTransition('nonogram', nonogramState, { type: 'hint', index: 1 });
  assert.equal(hinted.state.assisted, true, 'rewarded cell hint marks run assisted');
  assert.equal(hinted.state.marks[1], 1);

  let cleanSolve = makeNonogramState(5, 'diamond-5');
  cleanSolve.solution.forEach((filled, idx) => {
    if (filled) cleanSolve = phase4cTransition('nonogram', cleanSolve, { type: 'mark', index: idx, mark: 1 }).state;
  });
  assert.equal(cleanSolve.complete, true, 'filling exact required cells solves Nonogram without marking empty cells');

  const seen = new Set();
  assert.equal(claimStrokeCell(seen, 4), true);
  assert.equal(claimStrokeCell(seen, 4), false);

  const events = [];
  const runtime = new ArcadeRuntimeCoordinator({
    contentId: 'arcade-twenty-forty-eight',
    allowedBreakpoints: ['game-over'],
    adapter: {
      requestBreak: async ({ onBeforeAd, onAfterAd, onAdViewed }) => {
        onBeforeAd?.();
        events.push('ad');
        onAdViewed?.();
        onAfterAd?.();
        return { status: 'viewed', granted: true };
      },
    },
  });
  runtime.register({
    init: () => events.push('init'),
    start: () => events.push('start'),
    pause: () => events.push('pause'),
    resume: () => events.push('resume'),
    destroy: () => events.push('destroy'),
  });
  runtime.start();
  await runtime.requestRewardedBreak('undo-last-move', () => events.push('reward'));
  assert.deepEqual(events, ['init', 'start', 'pause', 'ad', 'reward', 'resume']);

  const dismissed = new ArcadeRuntimeCoordinator({
    contentId: 'arcade-nonogram',
    allowedBreakpoints: ['game-over'],
    adapter: {
      requestBreak: async ({ onBeforeAd, onAdDismissed, onAdViewed, onAfterAd }) => {
        onBeforeAd?.();
        onAdDismissed?.();
        onAdViewed?.();
        onAfterAd?.();
        return { status: 'dismissed', granted: false };
      },
    },
  });
  dismissed.register({ init() {}, start() {}, pause() {}, resume() {}, destroy() {} });
  dismissed.start();
  let granted = false;
  await dismissed.requestRewardedBreak('cell-hint', () => { granted = true; });
  assert.equal(granted, false);

  // Clean player-facing copy check (zero raw "Simulate reward:" developer strings)
  const [twentySource, phase4cSource] = await Promise.all([
    readFile(new URL('../src/modules/arcade/TwentyFortyEight.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/modules/arcade/Phase4CGame.tsx', import.meta.url), 'utf8'),
  ]);
  assert.doesNotMatch(twentySource, /Simulate reward:/i, 'TwentyFortyEight uses clean player-facing copy');
  assert.doesNotMatch(phase4cSource, /Simulate reward:/i, 'Phase4CGame uses clean player-facing copy');

  console.log('Vertical slice checks passed: storage guards, 2048 slide/merge kinematics, 24 unique multi-tone Nonogram puzzles, daily UTC picker, drag stroke lock, and rewarded adViewed gating.');
} finally {
  await vite.close();
}
