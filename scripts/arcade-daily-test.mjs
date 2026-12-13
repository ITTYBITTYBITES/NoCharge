import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const d = await vite.ssrLoadModule('/src/lib/arcadeDaily.ts');
  assert.ok(d.validDay('2028-02-29')); assert.ok(!d.validDay('2026-02-29')); assert.ok(!d.validDay('2026-13-01'));
  const data = new Map(); const storage = { getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,v) };
  assert.deepEqual(d.readDaily(storage), []);
  assert.ok(d.completeDaily('word-loom', '2026-12-09', storage));
  d.completeDaily('word-loom', '2026-12-09', storage);
  d.completeDaily('nonogram', '2026-12-09', storage);
  assert.equal(d.readDaily(storage).length, 2);
  assert.ok(!d.completeDaily('barn-road-chronicles', '2026-12-09', storage));
  assert.ok(!d.completeDaily('word-loom', '2026-02-30', storage));
  assert.ok(!d.completeDaily('word-loom', '2026-12-09', { getItem(){throw Error();}, setItem(){throw Error();} }));
  data.set(d.DAILY_KEY, '{'); assert.deepEqual(d.readDaily(storage), []);
  assert.notEqual(d.spotlightIndex('2026-12-09'), d.spotlightIndex('2026-12-10'));
  const engine = await vite.ssrLoadModule('/src/modules/arcade/nonogram-puzzles.ts');
  assert.equal(engine.dailyNonogram(new Date('2026-12-09T00:00:01Z')).id, engine.dailyNonogram(new Date('2026-12-09T23:59:59Z')).id);
  const html = await readFile('dist/arcade/daily/index.html', 'utf8');
  assert.ok(html.includes('Daily Arcade Challenges')); assert.ok(!html.includes('Completed on this device'));
  console.log('PASS daily dates, invalid/corrupt/blocked storage, deduplicated completion, deterministic spotlight and Nonogram, private SSR');
} finally { await vite.close(); }
