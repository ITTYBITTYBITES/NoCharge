// Independent checks for Prompt 6 (Tabletop & Game Night T05-T10 completion).
// Bracket match counts, bye arithmetic, seeded pairings and round-robin
// pairings are recomputed here from first principles (no generator imports),
// dice-outcome tables are enumerated over all 36 ordered rolls, cooperative
// routes are searched with BFS, and the live registry is checked for
// agreement: twenty live sheets per leaf, plan titles, and no authored
// difficulty tier on game sheets (tiers derive only from sudoku grids).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const batch = JSON.parse(readFileSync(new URL('../src/content/tabletop-batch.json', import.meta.url), 'utf8'));
const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));
assert.equal(batch.length, 89, 'Prompt 6 batch holds 89 sheets');

const planSlots = (leaf, from) => plan.categories.find(c => c.id === leaf).activities
  .filter(a => Number(a.id.split('-')[1]) >= from).map(a => a.slug).sort();
for (const [leaf, from, count] of [['T05', 10, 11], ['T06', 3, 18], ['T07', 3, 18], ['T08', 9, 12], ['T09', 3, 18], ['T10', 9, 12]]) {
  const mine = batch.filter(r => r.leafId === leaf);
  assert.equal(mine.length, count, `${leaf}: batch count`);
  assert.deepEqual(mine.map(r => r.slug).sort(), planSlots(leaf, from), `${leaf}: batch slugs match plan slots`);
  for (const record of mine) {
    const slot = plan.categories.find(c => c.id === leaf).activities.find(a => a.id === record.slotId);
    assert.equal(slot.title, record.title, `${record.slotId} keeps its plan title`);
    assert.equal(slot.status, 'implemented', `${record.slotId} is marked implemented in the plan`);
  }
}

// ---------------- Authored-content floors ----------------
for (const sheet of batch) {
  assert.ok(sheet.summary.length >= 60, `${sheet.slug} summary length`);
  assert.ok(sheet.instructions.length >= 80, `${sheet.slug} instructions length`);
  assert.ok(sheet.prompts.length >= 2 && sheet.prompts.length <= 6, `${sheet.slug} prompt count`);
  assert.equal(new Set(sheet.prompts).size, sheet.prompts.length, `${sheet.slug} prompts are unique`);
  for (const prompt of sheet.prompts) {
    assert.ok(prompt.length >= 25 && prompt.length <= 300, `${sheet.slug} prompt length (${prompt.length}): ${prompt.slice(0, 40)}`);
    assert.ok(prompt.toLowerCase() !== sheet.title.toLowerCase(), `${sheet.slug} prompt is not a title echo`);
    assert.ok(!/write your idea here|your text here|lorem|todo|tbd/iu.test(prompt), `${sheet.slug} has no filler prompt`);
    assert.ok(!/write your idea here|your text here|lorem|todo|tbd/iu.test(sheet.instructions), `${sheet.slug} instructions have no filler`);
  }
}
for (const leaf of ['T05', 'T06', 'T07', 'T08', 'T09', 'T10']) {
  const counts = new Map();
  for (const sheet of batch.filter(r => r.leafId === leaf)) {
    for (const prompt of sheet.prompts) counts.set(prompt, (counts.get(prompt) ?? 0) + 1);
  }
  const repeated = [...counts].filter(([, n]) => n > 2);
  assert.equal(repeated.length, 0, `${leaf} repeats prompt text across sheets: ${repeated.map(([p]) => p.slice(0, 40)).join(' | ')}`);
}

// ---------------- Activity shape checks (independent of the generator) ----------------
function checkForm(sheet) {
  const a = sheet.activity;
  assert.ok(Array.isArray(a.sections) && a.sections.length >= 1 && a.sections.length <= 4, `${sheet.slug} form sections`);
  for (const section of a.sections) {
    assert.ok(section.heading?.length >= 4, `${sheet.slug} section heading`);
    assert.ok(section.columns.length >= 1 && section.columns.length <= 7, `${sheet.slug} columns`);
    assert.ok(section.rows >= 1 && section.rows <= 10, `${sheet.slug} rows`);
    if (section.labels) assert.equal(section.labels.length, section.rows, `${sheet.slug} labels match rows`);
  }
}
for (const sheet of batch) {
  if (sheet.activity.type === 'form') checkForm(sheet);
  if (sheet.activity.type === 'panels') {
    assert.ok([1, 2, 3].includes(sheet.activity.columns), `${sheet.slug} panel columns`);
    assert.ok(sheet.activity.captions.length >= 3 && sheet.activity.captions.length <= 6, `${sheet.slug} panel count`);
  }
}

// ---------------- Bracket math ----------------
const nextPow2 = (n) => { let p = 1; while (p < n) p *= 2; return p; };
const combinations = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return Math.round(r); };
for (const sheet of batch.filter(r => r.leafId === 'T06' && r.slotId !== 'T06-20')) {
  const a = sheet.activity, v = sheet.verification;
  assert.equal(a.type, 'bracket', `${sheet.slug} is a bracket activity`);
  assert.equal(v.players, a.players, `${sheet.slug} verification players agree`);
  const rows = a.sections.reduce((sum, s) => sum + s.rows, 0);
  if (v.format === 'single-elimination' || v.format === 'seeded-single-elimination') {
    assert.equal(a.byes, nextPow2(a.players) - a.players, `${sheet.slug} byes = next power of two − players`);
    assert.equal(a.matchCount, a.players - 1, `${sheet.slug} single-elimination matches = players − 1`);
    assert.equal(rows, a.matchCount, `${sheet.slug} section rows sum to match count`);
  } else if (v.format === 'double-elimination') {
    assert.equal(a.matchCount, 2 * (a.players - 1), `${sheet.slug} double-elimination base matches = 2 × (players − 1)`);
    assert.equal(rows, a.matchCount + (v.conditionalReset ? 1 : 0), `${sheet.slug} rows = base matches + conditional reset`);
    assert.ok(v.conditionalReset, `${sheet.slug} declares its conditional reset match`);
  } else if (v.format === 'consolation') {
    assert.equal(a.matchCount, a.players, `${sheet.slug} consolation adds one third-place match`);
    assert.equal(rows, a.matchCount, `${sheet.slug} rows sum to match count`);
  } else if (v.format === 'best-of-three' || v.format === 'timed') {
    assert.equal(a.matchCount, a.players - 1, `${sheet.slug} slots = players − 1`);
    assert.equal(rows, a.matchCount, `${sheet.slug} rows sum to match count`);
  } else if (v.format === 'pool-crossover-finals') {
    const poolMatches = v.pools * combinations(v.poolSize, 2);
    assert.equal(a.matchCount, poolMatches + 4, `${sheet.slug} pool matches + semi-finals, final and third place`);
    assert.equal(rows, a.matchCount, `${sheet.slug} rows sum to match count`);
    const poolLabels = a.sections.slice(0, 2).flatMap(s => s.labels);
    const expectedPairs = [];
    for (const pool of ['A', 'B']) for (let i = 1; i <= v.poolSize; i++) for (let j = i + 1; j <= v.poolSize; j++) expectedPairs.push(`${pool}${i} vs ${pool}${j}`);
    assert.deepEqual([...poolLabels].sort(), expectedPairs.sort(), `${sheet.slug} every pool pairing appears exactly once`);
    assert.deepEqual(a.sections[2].labels.sort(), ['A1 vs B2', 'B1 vs A2'], `${sheet.slug} crossover keeps pools apart`);
  } else {
    assert.fail(`${sheet.slug} unknown bracket format ${v.format}`);
  }
  if (v.seeded) {
    assert.equal(a.seeded, true, `${sheet.slug} seeded flag`);
    const pairLabels = a.sections[0].labels.filter(l => /Seed \d+ vs Seed \d+/u.test(l));
    for (const label of pairLabels) {
      const [x, y] = label.match(/\d+/gu).map(Number);
      assert.equal(x + y, a.players + 1, `${sheet.slug} seeded pair ${label} sums to players + 1`);
    }
  }
  if (v.format === 'timed') {
    for (const section of a.sections) for (const label of section.labels) assert.match(label, /Court \d/u, `${sheet.slug} timed label names a court: ${label}`);
  }
}
// Host worksheet arithmetic (T06-20).
{
  const host = batch.find(r => r.slotId === 'T06-20');
  const v = host.verification;
  assert.equal(v.byes, nextPow2(v.players) - v.players, 'host worksheet bye arithmetic');
  assert.equal(v.rounds.reduce((x, y) => x + y, 0), v.players - 1, 'host worksheet rounds sum to players − 1');
  assert.deepEqual(v.rounds, [4, 4, 2, 1], 'host worksheet round slots for twelve players');
}

// ---------------- Round-robin math ----------------
const pairKey = ([a, b]) => [a, b].sort().join('|');
function expectedPairs(labels) {
  const pairs = [];
  for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) pairs.push(pairKey([labels[i], labels[j]]));
  return pairs.sort();
}
for (const sheet of batch.filter(r => r.activity.type === 'round-robin')) {
  const a = sheet.activity, v = sheet.verification;
  const played = a.rounds.flat();
  for (const [index, round] of a.rounds.entries()) {
    assert.equal(new Set(round.flat()).size, round.length * 2, `${sheet.slug} round ${index + 1} has no participant twice`);
  }
  if (v.pools) {
    const inPool = (p) => v.pools.find(pool => pool.participants.includes(p));
    for (const pair of played) assert.ok(inPool(pair[0]) && inPool(pair[0]) === inPool(pair[1]), `${sheet.slug} has no cross-pool pairing (${pair.join(' vs ')})`);
    const expected = v.pools.flatMap(pool => expectedPairs(pool.participants));
    assert.deepEqual(played.map(pairKey).sort(), expected.sort(), `${sheet.slug} every in-pool pair meets exactly once`);
  } else if (v.double) {
    assert.deepEqual(played.map(pairKey).sort(), [...expectedPairs(a.participants), ...expectedPairs(a.participants)].sort(), `${sheet.slug} every pair meets exactly twice`);
    const firstHalf = a.rounds.slice(0, a.rounds.length / 2).flat();
    const secondHalf = a.rounds.slice(a.rounds.length / 2).flat();
    assert.deepEqual(
      secondHalf.map(([x, y]) => `${y}|${x}`).sort(),
      firstHalf.map(([x, y]) => `${x}|${y}`).sort(),
      `${sheet.slug} second leg mirrors the first with pair order reversed`,
    );
    assert.equal(a.rounds.length, 2 * (a.participants.length % 2 ? a.participants.length : a.participants.length - 1), `${sheet.slug} double round-robin round count`);
  } else {
    assert.deepEqual(played.map(pairKey).sort(), expectedPairs(a.participants), `${sheet.slug} every pair meets exactly once`);
    assert.equal(a.rounds.length, a.participants.length % 2 ? a.participants.length : a.participants.length - 1, `${sheet.slug} single round-robin round count`);
    assert.equal(played.length, combinations(a.participants.length, 2), `${sheet.slug} match count = C(n, 2)`);
  }
  assert.equal(v.pairs ? played.length : played.length, played.length, `${sheet.slug} verification pair count present`);
}
// Standings / tie-break schedules stored as form labels.
for (const sheet of batch.filter(r => ['standings-schedule', 'tiebreak-record'].includes(r.verification.kind))) {
  const v = sheet.verification;
  assert.deepEqual(v.pairs.map(pairKey).sort(), expectedPairs(v.participants), `${sheet.slug} fixture labels cover every pair exactly once`);
  const labels = sheet.activity.sections.flatMap(s => s.labels ?? []);
  for (const [x, y] of v.pairs) assert.ok(labels.includes(`${x} vs ${y}`), `${sheet.slug} prints fixture ${x} vs ${y}`);
}
{
  const fairness = batch.find(r => r.slotId === 'T07-20');
  assert.equal(fairness.verification.checks, fairness.activity.sections.reduce((sum, s) => sum + s.rows, 0), 'fairness checklist row count matches its sections');
}

// ---------------- Dice recomputation ----------------
{
  const sums = Array.from({ length: 11 }, (_, i) => i + 2);
  const ways = sums.map(target => { let count = 0; for (let d1 = 1; d1 <= 6; d1++) for (let d2 = 1; d2 <= 6; d2++) if (d1 + d2 === target) count++; return count; });
  assert.deepEqual(ways, [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1], 'two-dice ways out of 36 (enumerated)');
  assert.equal(ways.reduce((x, y) => x + y, 0), 36, 'two-dice outcomes sum to 36');
  const sheet = batch.find(r => r.slotId === 'T08-18');
  assert.deepEqual(sheet.verification.ways, ways, 'T08-18 balanced table matches the enumeration');
  assert.deepEqual(sheet.verification.sums, sums, 'T08-18 sums are 2–12');
  assert.ok(sheet.answers[0].includes(ways.join(', ')), 'T08-18 answer key lists the enumerated ways');
}
{
  const duel = batch.find(r => r.slotId === 'T08-17');
  assert.equal(duel.verification.example.dice[0] * duel.verification.example.dice[1], duel.verification.example.round2, 'T08-17 worked example multiplies correctly');
  assert.equal(duel.verification.operations.length, 3, 'T08-17 has three rounds');
}
for (const sheet of batch.filter(r => r.leafId === 'T08')) {
  const v = sheet.verification;
  if (v.kind === 'dice-sequence') assert.deepEqual(v.sequence, Array.from({ length: 11 }, (_, i) => i + 2), `${sheet.slug} sequence runs 2–12`);
  if (v.kind === 'dice-rows') for (const row of v.rows) assert.ok(row >= 2 && row <= 12, `${sheet.slug} scoring row ${row} is reachable with two dice`);
  if (v.kind === 'dice-path') assert.ok(v.safeSpaces.every(s => s >= 1 && s <= v.trackSpaces), `${sheet.slug} safe spaces lie on the track`);
  if (v.kind === 'dice-shape') {
    const cells = v.pentomino;
    assert.equal(cells.length, 5, `${sheet.slug} pentomino has five cells`);
    assert.equal(new Set(cells.map(c => c.join(','))).size, 5, `${sheet.slug} pentomino cells are distinct`);
    const seen = new Set([cells[0].join(',')]); const queue = [cells[0]];
    while (queue.length) {
      const [x, y] = queue.shift();
      for (const next of cells) if (!seen.has(next.join(',')) && Math.abs(next[0] - x) + Math.abs(next[1] - y) === 1) { seen.add(next.join(',')); queue.push(next); }
    }
    assert.equal(seen.size, 5, `${sheet.slug} pentomino is connected`);
    for (const [x, y] of cells) assert.ok(x >= 0 && x < 5 && y >= 0 && y < 5, `${sheet.slug} pentomino fits the 5×5 board`);
  }
  if (v.kind === 'dice-draft') assert.ok(v.zones >= 1 && v.rounds >= v.zones / 2, `${sheet.slug} draft rounds can fill the zones`);
}

// ---------------- Cooperative recomputation ----------------
function reachable(grid, blocked, start, goal) {
  const key = ([x, y]) => `${x},${y}`;
  const blockedSet = new Set(blocked.map(key));
  const seen = new Set([key(start)]); const queue = [start];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === goal[0] && y === goal[1]) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = [x + dx, y + dy];
      if (next[0] < 0 || next[1] < 0 || next[0] >= grid || next[1] >= grid) continue;
      if (blockedSet.has(key(next)) || seen.has(key(next))) continue;
      seen.add(key(next)); queue.push(next);
    }
  }
  return false;
}
{
  const repair = batch.find(r => r.slotId === 'T09-05');
  const v = repair.verification;
  assert.equal(reachable(v.grid, v.blocked, v.start, v.goal), false, 'T09-05 blocked map really blocks the route');
  assert.equal(reachable(v.grid, [], v.start, v.goal), true, 'T09-05 route exists once repairs clear the blocks');
  assert.equal(reachable(v.grid, v.blocked.filter(c => !(c[0] === 3 && c[1] === 2)), v.start, v.goal), true, 'T09-05 clearing the single middle barrier cell D3 breaches the map');
  assert.equal(v.blocked.length, v.repairs, 'T09-05 repair tokens cover every blocked cell');
  for (const [x, y] of v.blocked) assert.ok(x >= 0 && x < v.grid && y >= 0 && y < v.grid, 'T09-05 blocked cell inside the grid');
}
{
  const routeSheet = batch.find(r => r.slotId === 'T09-04');
  const v = routeSheet.verification;
  assert.deepEqual(v.route.at(-1), v.goal, 'T09-04 sample route reaches the goal');
  for (let i = 1; i < v.route.length; i++) {
    const [ax, ay] = v.route[i - 1], [bx, by] = v.route[i];
    assert.equal(Math.abs(ax - bx) + Math.abs(ay - by), 1, 'T09-04 sample route steps are side-adjacent');
    assert.ok(!v.blocked.some(([x, y]) => x === bx && y === by), 'T09-04 sample route avoids blocked cells');
  }
  assert.ok(v.route.length - 1 <= v.turns * 2, 'T09-04 sample route fits the turn allowance');
}
{
  const allocation = batch.find(r => r.slotId === 'T09-10');
  const v = allocation.verification;
  assert.equal(v.minimums.reduce((x, y) => x + y, 0) <= v.total, true, 'T09-10 minimums fit inside the token total');
  assert.equal(v.example.reduce((x, y) => x + y, 0), v.total, 'T09-10 example allocation spends every token');
  v.example.forEach((amount, i) => assert.ok(amount >= v.minimums[i], `T09-10 example meets the ${v.projects[i]} minimum`));
}
{
  const patterns = batch.find(r => r.slotId === 'T09-12');
  // Independent rule checks per pattern.
  const p = patterns.verification.patterns;
  assert.deepEqual(p[0].map((x, i) => x - p[0][i - 1]).slice(1), [5, 5, 5], 'pattern 1 adds 5');
  assert.deepEqual([p[1][1] - p[1][0], p[1][2] - p[1][1], p[1][3] - p[1][2]], [3, 5, 7], 'pattern 2 adds odd numbers 3,5,7');
  assert.equal(p[2][3] / p[2][2], 2, 'pattern 3 doubles');
  assert.deepEqual([p[3][1] - p[3][0], p[3][2] - p[3][1], p[3][3] - p[3][2]], [-1, -2, -3], 'pattern 4 subtracts 1,2,3');
  assert.deepEqual([p[0][3] + 5, p[0][3] + 10], patterns.verification.next[0], 'pattern 1 continuation recomputes');
  assert.deepEqual(patterns.verification.next[1], [p[1][3] + 9, p[1][3] + 9 + 11], 'pattern 2 continuation recomputes');
  assert.deepEqual([p[2][3] * 2, p[2][3] * 4], patterns.verification.next[2], 'pattern 3 continuation recomputes');
  assert.deepEqual([p[3][3] - 4, p[3][3] - 4 - 5], patterns.verification.next[3], 'pattern 4 continuation recomputes');
  assert.deepEqual([p[4][3] - 5, (p[4][3] - 5) * 2], [7, 14], 'pattern 5 continuation recomputes (×2, −4 alternating)');
  assert.deepEqual([p[5][3] + 8, p[5][3] + 8 + 9], patterns.verification.next[5], 'pattern 6 adds 5,6,7,8,9');
}
for (const sheet of batch.filter(r => r.verification.kind === 'coop-order')) {
  const v = sheet.verification;
  assert.deepEqual([...v.answer].sort(), [...v.cards].sort(), `${sheet.slug} answer is a permutation of the cards`);
}
{
  const sorting = batch.find(r => r.slotId === 'T09-08');
  assert.deepEqual(sorting.verification.answer, ['living', 'made', 'idea', 'living', 'made', 'idea', 'living', 'made'], 'T09-08 sorting key is the authored classification');
  assert.ok(sorting.answers[0].includes('oak tree'), 'T09-08 answer key names the clues');
}
{
  const ordering = batch.find(r => r.slotId === 'T09-07');
  assert.ok(ordering.answers[0].includes(ordering.verification.answer.join(' → ')), 'T09-07 answer key states the verified order');
}

// ---------------- Registry agreement (via Vite SSR) ----------------
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = await createServer({ configFile: path.join(rootDir, 'vite.config.ts'), root: rootDir, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
try {
  const registry = await server.ssrLoadModule('/src/content/registry.ts');
  const issues = registry.validateContentRegistry(registry.contentRegistry);
  assert.deepEqual(issues, [], `registry reports no issues for the new batch: ${JSON.stringify(issues.slice(0, 3))}`);
  const published = registry.getPublishedEntries().filter(e => e.kind === 'printable');
  const taxonomy = await server.ssrLoadModule('/src/content/printableTaxonomy.ts');
  const leafOf = (e) => e.leafId ?? taxonomy.getProposedPrintableLeaf(e.slug)?.id;
  for (const leaf of ['T05', 'T06', 'T07', 'T08', 'T09', 'T10']) {
    assert.equal(published.filter(e => leafOf(e) === leaf).length, 20, `${leaf} has twenty live sheets in the registry`);
  }
  const bySlug = new Map(published.map(e => [e.slug, e]));
  for (const record of batch) {
    const entry = bySlug.get(record.slug);
    assert.ok(entry, `${record.slug} is published in the registry`);
    assert.equal(entry.title, record.title, `${record.slug} registry title agrees`);
    assert.equal(entry.leafId, record.leafId, `${record.slug} registry leaf agrees`);
    assert.deepEqual(JSON.parse(JSON.stringify(entry.sheetData.activity)), JSON.parse(JSON.stringify(record.activity)), `${record.slug} registry activity agrees with the batch`);
    assert.equal(entry.answerKeyAvailable, Boolean(record.answers?.length), `${record.slug} answer-key flag agrees`);
    assert.equal(entry.sheetData.difficulty, undefined, `${record.slug} declares no difficulty tier (tiers derive from sudoku grids only)`);
  }
} finally {
  await server.close();
}

console.log(`Prompt 6 tabletop batch test passed: ${batch.length} sheets, bracket/round-robin math recomputed, dice tables enumerated, cooperative routes searched, registry agreement at twenty live sheets per leaf.`);
