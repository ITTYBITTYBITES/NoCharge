/**
 * Targeted checks for the PR #3 workspace engine's pure logic
 * (docs/studio/contracts.md §4 codec, §5 persistence planners).
 *
 * Run: npm run test:studio-engine
 * Imports the TypeScript engine modules directly via Node type
 * stripping; DOM/IndexedDB code paths stay guarded at import time.
 */
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./studio-engine-hooks.mjs', import.meta.url);

const codec = await import('../src/studio/engine/codec.ts');
const history = await import('../src/studio/engine/history.ts');
const palette = await import('../src/studio/engine/palette.ts');
const storage = await import('../src/studio/engine/storage.ts');

// ------------------------------------------------------------- test utils

function varint(value) {
  const out = [];
  let remaining = value;
  do {
    let byte = remaining % 128;
    remaining = Math.floor(remaining / 128);
    if (remaining > 0) byte += 128;
    out.push(byte);
  } while (remaining > 0);
  return out;
}

function tokenFromBytes(bytes) {
  return `v1.${Buffer.from(bytes).toString('base64url')}`;
}

function fillsToObject(map) {
  return Object.fromEntries([...map.entries()].sort((a, b) => a[0] - b[0]));
}

// ------------------------------------------------------------------ codec

{
  // RLE roundtrip: runs, gaps, and a trailing single.
  const state = {
    rev: 7,
    fills: new Map([
      [1, 5], [2, 5], [3, 5], [5, 9], [6, 9], [40, 2],
    ]),
    overrides: new Map(),
  };
  const token = codec.encodeShareToken(state);
  assert.ok(token.startsWith('v1.'), 'token carries the v1 prefix');
  assert.ok(!token.includes('='), 'base64url has no padding');
  const decoded = codec.decodeShareToken(token);
  assert.equal(decoded.status, 'ok');
  assert.equal(decoded.state.rev, 7);
  assert.deepEqual(fillsToObject(decoded.state.fills), fillsToObject(state.fills));
  assert.equal(decoded.droppedUnknownIds, 0);
}

{
  // Overrides roundtrip + override wins over the fixed palette.
  const rgb = 0x123456;
  const state = {
    rev: 1,
    fills: new Map([[10, 29], [11, 3]]),
    overrides: new Map([[29, rgb]]),
  };
  const decoded = codec.decodeShareToken(codec.encodeShareToken(state));
  assert.equal(decoded.status, 'ok');
  assert.equal(decoded.state.overrides.get(29), rgb);
  assert.equal(palette.resolveColorCss(29, decoded.state.overrides), '#123456');
  assert.equal(palette.resolveColorCss(3, new Map([[3, 0xff0000]])), '#ff0000');
}

{
  // Explicit colorIndex 0 is never encoded (0 = unfilled).
  const decoded = codec.decodeShareToken(
    codec.encodeShareToken({ rev: 1, fills: new Map([[1, 0], [2, 3]]), overrides: new Map() }),
  );
  assert.equal(decoded.status, 'ok');
  assert.deepEqual(fillsToObject(decoded.state.fills), { 2: 3 });
}

{
  // Hand-built PLAIN stream (flags bit1 clear): decoder must accept it,
  // and an explicit colorIndex 0 entry decodes as unfilled (skipped).
  const bytes = [
    0x01,
    ...varint(3), // rev
    ...varint(0), // flags: plain, no overrides
    ...varint(1), ...varint(5), // id 1 <- 5
    ...varint(1), ...varint(5), // id 2 <- 5
    ...varint(2), ...varint(0), // id 4 <- 0 (unfilled, skipped)
  ];
  const decoded = codec.decodeShareToken(tokenFromBytes(bytes));
  assert.equal(decoded.status, 'ok');
  assert.equal(decoded.state.rev, 3);
  assert.deepEqual(fillsToObject(decoded.state.fills), { 1: 5, 2: 5 });
}

{
  // Unknown ids beyond the sheet are counted (dropped by the caller).
  const token = codec.encodeShareToken({
    rev: 1,
    fills: new Map([[2, 4], [999, 4]]),
    overrides: new Map(),
  });
  const decoded = codec.decodeShareToken(token, 16);
  assert.equal(decoded.status, 'ok');
  assert.equal(decoded.droppedUnknownIds, 1);
  assert.deepEqual(fillsToObject(decoded.state.fills), { 2: 4 });
}

{
  // Version handling + malformed input degrade honestly.
  assert.equal(codec.decodeShareToken('v2.AAAA').status, 'too-new');
  assert.equal(codec.decodeShareToken('not-a-token').status, 'malformed');
  assert.equal(codec.decodeShareToken('v1.!!!').status, 'malformed');
  assert.equal(codec.decodeShareToken('v1.').status, 'malformed');
  // Rev mismatch is detectable by the caller (contracts §4.2).
  const decoded = codec.decodeShareToken(
    codec.encodeShareToken({ rev: 1, fills: new Map([[1, 2]]), overrides: new Map() }),
  );
  assert.equal(decoded.status === 'ok' && decoded.state.rev !== 2, true);
}

{
  // Hash extraction / building.
  const token = codec.encodeShareToken({
    rev: 2,
    fills: new Map([[3, 7]]),
    overrides: new Map(),
  });
  assert.equal(codec.buildShareHash(token), `#s=${token}`);
  assert.equal(codec.extractShareToken(`#s=${token}`), token);
  assert.equal(codec.extractShareToken(`#s=${token}&other=1`), token);
  assert.equal(codec.extractShareToken('#nothing'), null);
}

{
  // Compact #c= (v2): used-palette table + adaptive slot streams.
  const runs = new Map();
  for (let i = 1; i <= 40; i += 1) runs.set(i, 5);
  runs.set(60, 9);
  const sparse = new Map([[1, 5], [500, 9], [900, 5]]);
  const denseFills = new Map();
  for (let i = 1; i <= 75; i += 1) denseFills.set(i, (i % 9) + 1);
  for (const fills of [runs, sparse, denseFills]) {
    const state = { rev: 2, fills, overrides: new Map() };
    const token = codec.encodeCompactShareToken(state);
    assert.ok(token.startsWith('v2.'), 'compact token carries the v2 prefix');
    const decoded = codec.decodeShareToken(token);
    assert.equal(decoded.status, 'ok');
    assert.deepEqual(fillsToObject(decoded.state.fills), fillsToObject(fills));
  }
  // Dense sheets shrink substantially vs the v1 RLE token.
  const denseState = { rev: 2, fills: denseFills, overrides: new Map() };
  assert.ok(
    codec.encodeCompactShareToken(denseState).length <
      codec.encodeShareToken(denseState).length,
    'compact token is shorter than v1 for a dense sheet',
  );
  // Custom colors travel as code-0 table entries and resolve identically.
  const customState = {
    rev: 1,
    fills: new Map([[10, 29], [11, 3]]),
    overrides: new Map([[29, 0x123456]]),
  };
  const customDecoded = codec.decodeShareToken(codec.encodeCompactShareToken(customState));
  assert.equal(customDecoded.status, 'ok');
  assert.equal(
    palette.resolveColorCss(customDecoded.state.fills.get(10), customDecoded.state.overrides),
    '#123456',
  );
  assert.equal(
    palette.resolveColorCss(customDecoded.state.fills.get(11), customDecoded.state.overrides),
    palette.resolveColorCss(3, new Map()),
  );
  // Unknown ids beyond the sheet are counted under #c= too.
  const withUnknown = codec.decodeShareToken(
    codec.encodeCompactShareToken({ rev: 1, fills: new Map([[2, 4], [999, 4]]), overrides: new Map() }),
    16,
  );
  assert.equal(withUnknown.status, 'ok');
  assert.equal(withUnknown.droppedUnknownIds, 1);
  // Out-of-range slot and unknown stream mode are malformed, never garbage.
  const badSlot = `v2.${Buffer.from([0x02, 1, 2, 1, 5, 1, 9]).toString('base64url')}`;
  assert.equal(codec.decodeShareToken(badSlot).status, 'malformed');
  const badMode = `v2.${Buffer.from([0x02, 1, 7, 0]).toString('base64url')}`;
  assert.equal(codec.decodeShareToken(badMode).status, 'malformed');
  assert.equal(codec.decodeShareToken('v3.AAAA').status, 'too-new');
  // Hash helpers: v2 builds #c=, v1 keeps #s=, extraction prefers #c=.
  const compactToken = codec.encodeCompactShareToken({ rev: 2, fills: new Map([[3, 7]]), overrides: new Map() });
  assert.ok(codec.buildShareHash(compactToken).startsWith('#c=v2.'));
  assert.equal(codec.extractShareToken(`#c=${compactToken}`), compactToken);
  const legacyToken = codec.encodeShareToken({ rev: 2, fills: new Map([[3, 7]]), overrides: new Map() });
  assert.equal(
    codec.extractShareToken(`#s=${legacyToken}#c=${compactToken}`),
    compactToken,
    'compact marker wins when both are present',
  );
}

// ---------------------------------------------------------------- history

{
  const fills = new Map();
  const h = new history.FillHistory();
  assert.equal(h.canUndo, false);
  // Batch ("Fill all seams") is ONE undo step.
  assert.equal(
    h.apply(fills, 'Fill all seams', [
      { regionId: 1, after: 4 },
      { regionId: 2, after: 4 },
      { regionId: 3, after: 4 },
    ]),
    true,
  );
  assert.equal(fills.size, 3);
  assert.equal(h.undo(fills), 'Fill all seams');
  assert.equal(fills.size, 0, 'batch undoes in a single step');
  assert.equal(h.redo(fills), 'Fill all seams');
  assert.equal(fills.size, 3);
  // A new action clears the redo stack.
  h.undo(fills);
  h.apply(fills, 'Fill region', [{ regionId: 9, after: 2 }]);
  assert.equal(h.canRedo, false);
  // No-op apply records nothing.
  assert.equal(h.apply(fills, 'Fill region', [{ regionId: 9, after: 2 }]), false);
  // Erase (after = 0) removes the entry and undoes cleanly.
  h.apply(fills, 'Erase region', [{ regionId: 9, after: 0 }]);
  assert.equal(fills.has(9), false);
  h.undo(fills);
  assert.equal(fills.get(9), 2);
}

{
  const fills = new Map();
  const h = new history.FillHistory(3);
  for (let i = 1; i <= 5; i += 1) {
    h.apply(fills, `Fill ${i}`, [{ regionId: i, after: 1 }]);
  }
  assert.equal(h.undoDepth, 3, 'history is capped');
}

// ---------------------------------------------------------------- palette

{
  assert.equal(palette.COLOR_INDEX_UNFILLED, 0);
  assert.equal(palette.paletteEntry(0), undefined, 'index 0 is reserved unfilled');
  assert.equal(palette.paletteEntry(1)?.name, 'Ink');
  assert.equal(palette.isFixedPaletteIndex(palette.PALETTE_SIZE), true);
  assert.equal(palette.isFixedPaletteIndex(palette.PALETTE_SIZE + 1), false);
  const overrides = new Map();
  const first = palette.ensureOverrideIndex(overrides, 0xabcdef);
  assert.equal(first, palette.PALETTE_SIZE + 1);
  assert.equal(palette.ensureOverrideIndex(overrides, 0xabcdef), first, 'same rgb reuses its index');
  assert.equal(palette.ensureOverrideIndex(overrides, 0x111111), first + 1);
  assert.deepEqual(
    palette.pushRecentSwatch(['p1', 'p2', 'p1'], 'p2'),
    ['p2', 'p1'],
    'recents move-to-front and dedupe',
  );
  assert.equal(palette.pushRecentSwatch([], 'c42', 1).length, 1);
  assert.equal(palette.cssHexToRgb('#123456'), 0x123456);
  assert.equal(palette.cssHexToRgb('blue'), null);
}

// ---------------------------------------------------------------- storage

function fakeRecord(overrides) {
  return {
    key: 'owl-on-branch@1@autosave',
    slug: 'owl-on-branch',
    rev: 1,
    title: 'Owl on a Branch',
    updatedAt: 1000,
    label: null,
    pinned: false,
    fills: [],
    overrides: [],
    ...overrides,
  };
}

{
  const autosave = fakeRecord({});
  const forks = [
    fakeRecord({ key: 'f-old', label: 'Draft A', updatedAt: 100 }),
    fakeRecord({ key: 'f-mid', label: 'Draft B', updatedAt: 200 }),
    fakeRecord({ key: 'f-new', label: 'Draft C', updatedAt: 300 }),
    fakeRecord({ key: 'f-pinned', label: 'Draft D', updatedAt: 400, pinned: true }),
  ];
  const all = [autosave, ...forks];
  // At the 5-record cap: LRU unpinned fork evicted, no export offer needed.
  const plan = storage.planForkEvictions(all, 'owl-on-branch', 1);
  assert.deepEqual(plan.evict.map((r) => r.key), ['f-old']);
  assert.equal(plan.requiresExportOffer, false);
  // Under the cap: nothing evicted.
  const under = storage.planForkEvictions(all.slice(0, 4), 'owl-on-branch', 1);
  assert.equal(under.evict.length, 0);
  // All forks pinned: LRU pinned chosen, export offer required first.
  const pinnedAll = all.map((r) => ({ ...r, pinned: r.label !== null }));
  const pinnedPlan = storage.planForkEvictions(pinnedAll, 'owl-on-branch', 1);
  assert.equal(pinnedPlan.requiresExportOffer, true);
  assert.deepEqual(pinnedPlan.evict.map((r) => r.key), ['f-old']);
  // Other sheets/revs are untouched by the cap.
  const other = storage.planForkEvictions(all, 'mandala-garden', 1);
  assert.equal(other.evict.length, 0);
}

{
  const records = [
    fakeRecord({ key: 'cur-old', slug: 'a', rev: 2, updatedAt: 10 }),
    fakeRecord({ key: 'orphan', slug: 'a', rev: 1, updatedAt: 999 }),
    fakeRecord({ key: 'pinned-old', slug: 'a', rev: 2, updatedAt: 1, pinned: true }),
  ];
  // Keep 1: orphaned rev goes first, then LRU unpinned; pinned survives.
  const evict = storage.planPressureEvictions(records, { a: 2 }, 1);
  assert.deepEqual(evict.map((r) => r.key), ['orphan', 'cur-old']);
}

{
  assert.equal(
    storage.persistCopyMessage({ available: true, persisted: true }).message,
    'Saved on this device.',
  );
  assert.match(
    storage.persistCopyMessage({ available: true, persisted: false }).message,
    /may clear it if storage is low/u,
  );
  assert.match(
    storage.persistCopyMessage({ available: true, persisted: false, usage: 95, quota: 100 }).message,
    /almost full/u,
  );
  assert.match(
    storage.persistCopyMessage({ available: false, persisted: null }).message,
    /couldn.t be stored/u,
  );
  assert.equal(storage.sanitizeSaveRecord(null), null);
  assert.equal(storage.sanitizeSaveRecord({ slug: 42 }), null);
  assert.equal(storage.saveKey('owl-on-branch', 2, null), 'owl-on-branch@2@autosave');
  assert.equal(storage.saveKey('owl-on-branch', 2, 'Draft A'), 'owl-on-branch@2@Draft A');
}

console.log('Studio engine checks passed (codec, history, palette, storage planners).');
