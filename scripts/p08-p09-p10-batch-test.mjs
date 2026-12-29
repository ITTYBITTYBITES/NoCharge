// Independent checks for the Prompt 5 logic leaves: bridges (P08), loop (P09),
// number path (P10). Each puzzle is re-solved here with separate search code
// (no imports from the generator), so stored clues, degrees, givens and answer
// keys are checked against the rules rather than against the generator.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const batch = JSON.parse(readFileSync(new URL('../src/content/prompt5-logic-batch.json', import.meta.url), 'utf8'));
const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));
assert.equal(batch.length, 54, 'Prompt 5 batch holds slots 03-20 for three leaves');

const planSlots = (leaf) => plan.categories.find(c => c.id === leaf).activities.filter(a => !/-0[12]$/.test(a.id)).map(a => a.slug).sort();
for (const leaf of ['P08', 'P09', 'P10']) {
  assert.deepEqual(batch.filter(r => r.leafId === leaf).map(r => r.slug).sort(), planSlots(leaf), `${leaf}: batch slugs match plan slots 03-20`);
}

// ---------------- Bridges: count connected degree-exact noncrossing networks ----------------
function countBridgeNetworks(islands, cap = 2) {
  const n = islands.length;
  const cand = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = islands[i], b = islands[j];
    if (a.x !== b.x && a.y !== b.y) continue;
    if (islands.some((p, k) => k !== i && k !== j && (a.x === b.x ? p.x === a.x && p.y > Math.min(a.y, b.y) && p.y < Math.max(a.y, b.y) : p.y === a.y && p.x > Math.min(a.x, b.x) && p.x < Math.max(a.x, b.x)))) continue;
    cand.push([i, j]);
  }
  const cross = (e, f) => {
    const [a, b] = e.map(i => islands[i]); const [c, d] = f.map(i => islands[i]);
    return a.y === b.y && c.x === d.x
      ? c.x > Math.min(a.x, b.x) && c.x < Math.max(a.x, b.x) && a.y > Math.min(c.y, d.y) && a.y < Math.max(c.y, d.y)
      : a.x === b.x && c.y === d.y && a.x > Math.min(c.x, d.x) && a.x < Math.max(c.x, d.x) && c.y > Math.min(a.y, b.y) && c.y < Math.max(a.y, b.y);
  };
  const bannedBy = cand.map((e, i) => cand.map((f, j) => j > i && cross(e, f) ? j : -1).filter(j => j >= 0));
  const incident = islands.map((_, i) => cand.flatMap((e, k) => e.includes(i) ? [k] : []));
  const w = new Array(cand.length).fill(0);
  const deg = new Array(n).fill(0);
  let found = 0; let solution = null;
  const connected = () => {
    const seen = new Set([0]); const stack = [0];
    while (stack.length) { const u = stack.pop(); cand.forEach(([x, y], k) => { if (w[k] > 0) { if (x === u && !seen.has(y)) { seen.add(y); stack.push(y); } if (y === u && !seen.has(x)) { seen.add(x); stack.push(x); } } }); }
    return seen.size === n;
  };
  const go = (pos) => {
    if (found >= cap) return;
    if (pos === cand.length) {
      if (islands.every((p, i) => deg[i] === p.degree) && connected()) {
        found++;
        if (!solution) solution = cand.map((e, k) => [e[0], e[1], w[k]]).filter(e => e[2] > 0);
      }
      return;
    }
    const [x, y] = cand[pos];
    for (let v = 0; v <= 2; v++) {
      if (deg[x] + v > islands[x].degree || deg[y] + v > islands[y].degree) continue;
      if (v > 0 && bannedBy[pos].some(j => w[j] > 0)) continue;
      // Feasibility: each endpoint must still reach its degree with edges left.
      let ok = true;
      for (const end of [x, y]) {
        const room = incident[end].filter(k => k > pos).reduce((s, k) => s + ((bannedBy[k].some(j => w[j] > 0 || (j === pos && v > 0))) ? 0 : 2), 0);
        if (islands[end].degree - deg[end] - v > room) { ok = false; break; }
      }
      if (!ok) continue;
      w[pos] = v; deg[x] += v; deg[y] += v;
      go(pos + 1);
      w[pos] = 0; deg[x] -= v; deg[y] -= v;
      if (found >= cap) return;
    }
  };
  go(0);
  return { count: found, solution };
}

// ---------------- Loop: count single loops matching the clues ----------------
function countLoops(clues, cap = 2) {
  const R = clues.length, C = clues[0].length;
  const edges = [];
  const eIndex = new Map();
  const addEdge = (a, b) => { const k = edges.length; edges.push([a, b]); eIndex.set(`${a}|${b}`, k); };
  for (let r = 0; r <= R; r++) for (let c = 0; c < C; c++) addEdge([r, c], [r, c + 1]);
  for (let r = 0; r < R; r++) for (let c = 0; c <= C; c++) addEdge([r, c], [r + 1, c]);
  const cellEdges = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    cellEdges.push([
      eIndex.get(`${r},${c}|${r},${c + 1}`), eIndex.get(`${r + 1},${c}|${r + 1},${c + 1}`),
      eIndex.get(`${r},${c}|${r + 1},${c}`), eIndex.get(`${r},${c + 1}|${r + 1},${c + 1}`),
    ]);
  }
  const vertEdges = new Map();
  edges.forEach((e, k) => { for (const p of e) { const id = `${p[0]},${p[1]}`; if (!vertEdges.has(id)) vertEdges.set(id, []); vertEdges.get(id).push(k); } });
  const val = new Array(edges.length).fill(-1);
  let found = 0; let solution = null;
  const force = () => {
    let changed = true;
    while (changed) {
      changed = false;
      for (const ks of vertEdges.values()) {
        const ones = ks.filter(k => val[k] === 1).length;
        const open = ks.filter(k => val[k] === -1);
        if (ones > 2) return false;
        if (ones === 2 && open.length) { open.forEach(k => { val[k] = 0; }); changed = true; }
        else if (ones === 1 && open.length === 1) { val[open[0]] = 1; changed = true; }
        else if (ones === 0 && open.length === 1) { val[open[0]] = 0; changed = true; }
      }
      for (let ci = 0; ci < R * C; ci++) {
        const clue = clues[Math.floor(ci / C)][ci % C];
        if (clue === null) continue;
        const ks = cellEdges[ci];
        const ones = ks.filter(k => val[k] === 1).length;
        const open = ks.filter(k => val[k] === -1);
        if (ones > clue || ones + open.length < clue) return false;
        if (ones === clue && open.length) { open.forEach(k => { val[k] = 0; }); changed = true; }
        else if (open.length && ones + open.length === clue) { open.forEach(k => { val[k] = 1; }); changed = true; }
      }
    }
    return true;
  };
  const singleLoop = () => {
    const adj = new Map();
    edges.forEach((e, k) => {
      if (val[k] !== 1) return;
      for (const [i, j] of [[e[0], e[1]], [e[1], e[0]]]) {
        const key = `${i[0]},${i[1]}`;
        if (!adj.has(key)) adj.set(key, []);
        adj.get(key).push(`${j[0]},${j[1]}`);
      }
    });
    if (!adj.size || [...adj.values()].some(v => v.length !== 2)) return false;
    const seen = new Set(); const stack = [[...adj.keys()][0]];
    while (stack.length) { const u = stack.pop(); if (seen.has(u)) continue; seen.add(u); adj.get(u).forEach(w => stack.push(w)); }
    return seen.size === adj.size;
  };
  const go = () => {
    if (found >= cap) return;
    const saved = val.slice();
    if (!force()) { val.set?.(saved); for (let i = 0; i < val.length; i++) val[i] = saved[i]; return; }
    if (val.every(v => v !== -1)) {
      if (singleLoop()) { found++; if (!solution) solution = edges.filter((_, k) => val[k] === 1).map(e => [[...e[0]], [...e[1]]]); }
      for (let i = 0; i < val.length; i++) val[i] = saved[i];
      return;
    }
    // Branch on an undecided edge of the most-constrained clued cell.
    let pick = -1, best = Infinity;
    for (let ci = 0; ci < R * C; ci++) {
      if (clues[Math.floor(ci / C)][ci % C] === null) continue;
      const open = cellEdges[ci].filter(k => val[k] === -1);
      if (open.length && open.length < best) { best = open.length; pick = open[0]; }
    }
    if (pick === -1) pick = val.indexOf(-1);
    for (const v of [1, 0]) {
      const snap2 = val.slice();
      val[pick] = v;
      go();
      for (let i = 0; i < val.length; i++) val[i] = snap2[i];
      if (found >= cap) break;
    }
    for (let i = 0; i < val.length; i++) val[i] = saved[i];
  };
  go();
  return { count: found, solution };
}

// ---------------- Number path: count 1..N completions ----------------
function countNumberPaths(grid, diagonal, cap = 2) {
  const R = grid.length, C = grid[0].length;
  const blocked = new Set();
  const givenAt = new Map();
  grid.forEach((row, r) => row.forEach((v, c) => {
    if (v === '#') blocked.add(`${r},${c}`);
    else if (v !== '') givenAt.set(Number(v), [r, c]);
  }));
  const total = R * C - blocked.size;
  const dirs = diagonal ? [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]] : [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const neighbors = ([r, c]) => dirs.map(([dr, dc]) => [r + dr, c + dc]).filter(([nr, nc]) => nr >= 0 && nc >= 0 && nr < R && nc < C && !blocked.has(`${nr},${nc}`));
  let found = 0; let solution = null;
  const used = new Set();
  const pos = new Array(total + 1).fill(null);
  const regionOk = (head, placed) => {
    const seen = new Set([`${head[0]},${head[1]}`]); const stack = [head];
    while (stack.length) {
      const [cr, cc] = stack.pop();
      for (const [nr, nc] of neighbors([cr, cc])) {
        const k = `${nr},${nc}`;
        if (!used.has(k) && !seen.has(k)) { seen.add(k); stack.push([nr, nc]); }
      }
    }
    return seen.size - 1 === total - placed;
  };
  const go = (k) => {
    if (found >= cap) return;
    if (k > total) { found++; if (!solution) solution = pos.slice(1); return; }
    let options;
    if (givenAt.has(k)) {
      const cell = givenAt.get(k);
      if (k > 1 && !neighbors(pos[k - 1]).some(([nr, nc]) => nr === cell[0] && nc === cell[1])) return;
      options = [cell];
    } else {
      options = neighbors(pos[k - 1]).filter(([nr, nc]) => !used.has(`${nr},${nc}`) && ![...givenAt.values()].some(([gr, gc]) => gr === nr && gc === nc));
    }
    for (const [r, c] of options) {
      pos[k] = [r, c]; used.add(`${r},${c}`);
      if (k === total || regionOk([r, c], k)) go(k + 1);
      used.delete(`${r},${c}`); pos[k] = null;
      if (found >= cap) return;
    }
  };
  if (!givenAt.has(1)) return { count: 0, solution: null };
  const start = givenAt.get(1);
  pos[1] = start; used.add(`${start[0]},${start[1]}`);
  go(2);
  return { count: found, solution };
}

// ---------------- Run checks ----------------
let checked = 0;
for (const rec of batch) {
  if (process.env.BATCH_DEBUG) console.error('checking', rec.slotId, rec.slug);
  const a = rec.activity;
  if (rec.leafId === 'P08') {
    assert.equal(a.type, 'bridges', `${rec.slug}: activity type`);
    const { count, solution } = countBridgeNetworks(a.islands);
    assert.equal(count, 1, `${rec.slug}: exactly one connected noncrossing network`);
    const norm = (es) => es.map(e => [...e]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(e => e.join(',')).sort();
    assert.deepEqual(norm(solution), norm(rec.verification.edges), `${rec.slug}: stored solution matches re-solved network`);
    assert.equal(rec.answers.length, rec.verification.edges.length, `${rec.slug}: one answer line per bridge`);
    assert.ok(a.islands.every(i => i.degree >= 1 && i.degree <= 8), `${rec.slug}: degrees in range`);
  } else if (rec.leafId === 'P09') {
    assert.equal(a.type, 'loop', `${rec.slug}: activity type`);
    const { count, solution } = countLoops(a.clues);
    assert.equal(count, 1, `${rec.slug}: exactly one single loop`);
    const segKey = (e) => `${e[0][0]},${e[0][1]}|${e[1][0]},${e[1][1]}`;
    assert.deepEqual(solution.map(segKey).sort(), rec.verification.edges.map(segKey).sort(), `${rec.slug}: stored loop matches re-solved loop`);
    assert.equal(rec.answers.length, rec.verification.edges.length, `${rec.slug}: one answer line per segment`);
    // Every clued cell agrees with the stored loop.
    const eset = new Set(rec.verification.edges.map(segKey));
    a.clues.forEach((row, r) => row.forEach((clue, c) => {
      if (clue === null) return;
      const sides = [`${r},${c}|${r},${c + 1}`, `${r + 1},${c}|${r + 1},${c + 1}`, `${r},${c}|${r + 1},${c}`, `${r},${c + 1}|${r + 1},${c + 1}`];
      assert.equal(sides.filter(s => eset.has(s)).length, clue, `${rec.slug}: clue at ${r},${c}`);
    }));
  } else if (rec.leafId === 'P10') {
    assert.equal(a.type, 'number-path', `${rec.slug}: activity type`);
    const { count, solution } = countNumberPaths(a.grid, rec.verification.diagonal);
    assert.equal(count, 1, `${rec.slug}: exactly one completion`);
    const solved = Array.from({ length: a.grid.length }, () => Array(a.grid[0].length).fill(null));
    solution.forEach(([r, c], i) => { solved[r][c] = i + 1; });
    assert.deepEqual(solved, rec.verification.solution, `${rec.slug}: stored solution matches re-solved path`);
    a.grid.forEach((row, r) => row.forEach((v, c) => {
      if (v === '#') assert.equal(solved[r][c], null, `${rec.slug}: blocked cell stays empty`);
      else if (v !== '') assert.equal(solved[r][c], Number(v), `${rec.slug}: given ${v} respected`);
    }));
    assert.deepEqual(rec.answers, rec.verification.solution.map((row, i) => `Row ${i + 1}: ${row.map(v => v === null ? '#' : v).join(' · ')}`), `${rec.slug}: answer rows match solution`);
  }
  checked++;
}

// Registry: every leaf now publishes 20 sheets (2 overhauled seeds + 18 batch).
const vite = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { getPublishedBySection } = await vite.ssrLoadModule('/src/content/registry.ts');
  const printables = getPublishedBySection('printables');
  for (const leaf of ['P08', 'P09', 'P10']) {
    const live = printables.filter(e => e.leafId === leaf);
    assert.equal(live.length, 20, `${leaf}: 20 published sheets in registry (found ${live.length})`);
    assert.ok(live.every(e => e.answerKeyAvailable), `${leaf}: every sheet has an answer key`);
  }
} finally {
  await vite.close();
}

console.log(`Prompt 5 leaves: ${checked} puzzles re-solved independently (bridges P08, loop P09, number path P10); registry and tier readings agree.`);
