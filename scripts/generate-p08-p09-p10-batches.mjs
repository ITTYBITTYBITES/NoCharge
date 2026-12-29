// Prompt 5 generator: Bridges (P08), Loop/Slitherlink (P09), Number Path (P10).
// Each puzzle is generated from a seeded RNG, then verified with a solver
// (unique solution required) before it is written. Run:
//   node scripts/generate-p08-p09-p10-batches.mjs          (slots 03-20 -> prompt5-logic-batch.json)
//   node scripts/generate-p08-p09-p10-batches.mjs --seeds  (overhaul P08-01..P10-02 in empty-category-printables.json)
import { readFileSync, writeFileSync } from 'node:fs';

const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));
const planActivity = (slotId) => {
  for (const c of plan.categories) { const a = c.activities.find(x => x.id === slotId); if (a) return a; }
  throw new Error('slot not found: ' + slotId);
};

// ---------------- seeded RNG ----------------
function hashSeed(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rngFor = (label) => mulberry32(hashSeed(label));
const shuffle = (rng, arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const randInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

// ================= BRIDGES (Hashiwokakero) =================
function bridgeCandidates(islands) {
  const edges = [];
  for (let i = 0; i < islands.length; i++) for (let j = i + 1; j < islands.length; j++) {
    const a = islands[i], b = islands[j];
    if (a.x !== b.x && a.y !== b.y) continue;
    const blocked = islands.some((p, k) => k !== i && k !== j && (a.x === b.x ? (p.x === a.x && p.y > Math.min(a.y, b.y) && p.y < Math.max(a.y, b.y)) : (p.y === a.y && p.x > Math.min(a.x, b.x) && p.x < Math.max(a.x, b.x))));
    if (!blocked) edges.push([i, j]);
  }
  return edges;
}
const crosses = (islands, e1, e2) => {
  const [a, b] = e1.map(i => islands[i]); const [c, d] = e2.map(i => islands[i]);
  if (a.y === b.y && c.x === d.x) return c.x > Math.min(a.x, b.x) && c.x < Math.max(a.x, b.x) && a.y > Math.min(c.y, d.y) && a.y < Math.max(c.y, d.y);
  if (a.x === b.x && c.y === d.y) return a.x > Math.min(c.x, d.x) && a.x < Math.max(c.x, d.x) && c.y > Math.min(a.y, b.y) && c.y < Math.max(a.y, b.y);
  return false;
};
function bridgeSolve(islands, cap = 2, nodeCap = 600000) {
  const edges = bridgeCandidates(islands);
  const crossOf = edges.map((e, i) => edges.map((f, j) => i < j && crosses(islands, e, f) ? j : -1).filter(j => j >= 0));
  const incident = islands.map((_, i) => edges.map((e, k) => (e[0] === i || e[1] === i) ? k : -1).filter(k => k >= 0));
  const order = [...edges.keys()].sort((x, y) => Math.min(islands[edges[x][0]].degree, islands[edges[x][1]].degree) - Math.min(islands[edges[y][0]].degree, islands[edges[y][1]].degree));
  const posOf = new Array(edges.length); order.forEach((k, idx) => { posOf[k] = idx; });
  const w = new Array(edges.length).fill(-1);
  const deg = islands.map(() => 0);
  let count = 0, nodes = 0, first = null;
  const feasible = (pos) => {
    for (let i = 0; i < islands.length; i++) {
      const need = islands[i].degree - deg[i];
      if (need < 0) return false;
      let room = 0;
      for (const k of incident[i]) {
        if (posOf[k] >= pos && w[k] === -1) {
          if (crossOf[k].some(j => w[j] > 0)) continue;
          room += 2;
        }
      }
      if (need > room) return false;
    }
    return true;
  };
  const go = (pos) => {
    if (count >= cap || nodes > nodeCap) return;
    nodes++;
    if (pos === order.length) {
      if (islands.some((p, i) => deg[i] !== p.degree)) return;
      const seen = new Set([0]); const stack = [0];
      while (stack.length) {
        const u = stack.pop();
        edges.forEach(([x, y], k) => { if (w[k] > 0) { if (x === u && !seen.has(y)) { seen.add(y); stack.push(y); } if (y === u && !seen.has(x)) { seen.add(x); stack.push(x); } } });
      }
      if (seen.size === islands.length) { count++; if (!first) first = edges.map((e, k) => [e[0], e[1], w[k]]).filter(e => e[2] > 0); }
      return;
    }
    const k = order[pos]; const [x, y] = edges[k];
    const orderVals = [0, 1, 2].filter(v => deg[x] + v <= islands[x].degree && deg[y] + v <= islands[y].degree && !(v > 0 && crossOf[k].some(j => w[j] > 0)));
    for (const v of orderVals) {
      w[k] = v; deg[x] += v; deg[y] += v;
      if (feasible(pos + 1)) go(pos + 1);
      w[k] = -1; deg[x] -= v; deg[y] -= v;
      if (count >= cap || nodes > nodeCap) return;
    }
  };
  go(0);
  return { count, solution: first, edges, nodes };
}
function genBridges(rng, profile) {
  const { n, size } = profile;
  for (let attempt = 0; attempt < 300; attempt++) {
    // Alignment-biased placement: each new island often lands on an
    // existing island's row or column, so candidate bridges (and hubs
    // with many visible neighbors) actually exist.
    const placed = [];
    const taken = new Set();
    let guard = 0;
    while (placed.length < n && guard++ < 500) {
      let cell = null;
      if (placed.length && rng() < 0.6) {
        const base = placed[Math.floor(rng() * placed.length)];
        cell = rng() < 0.5 ? [randInt(rng, 0, size - 1), base[1]] : [base[0], randInt(rng, 0, size - 1)];
      } else {
        cell = [randInt(rng, 0, size - 1), randInt(rng, 0, size - 1)];
      }
      const key = `${cell[0]},${cell[1]}`;
      if (taken.has(key)) continue;
      taken.add(key); placed.push(cell);
    }
    if (placed.length < n) continue;
    let islands = placed.map(([x, y]) => ({ x, y, degree: 0 }));
    if (profile.forceCorners) {
      const corners = [[0, 0], [size - 1, 0], [0, size - 1], [size - 1, size - 1]].filter(c => !islands.some(i => i.x === c[0] && i.y === c[1]));
      const needCorners = corners.slice(0, profile.forceCorners);
      islands = [...islands.slice(0, n - needCorners.length), ...needCorners.map(([x, y]) => ({ x, y, degree: 0 }))];
    }
    islands.sort((a, b) => a.y - b.y || a.x - b.x);
    let edges = bridgeCandidates(islands);
    if (edges.length < n - 1) continue;
    if (profile.minHigh) {
      const nb = islands.map((_, i) => edges.filter(e => e[0] === i || e[1] === i).length).filter(v => v >= 3).length;
      if (nb < profile.minHigh) continue;
    }
    // Build a connected solution: spanning tree first, then extras.
    const parent = islands.map((_, i) => i);
    const find = (a) => parent[a] === a ? a : (parent[a] = find(parent[a]));
    const sol = new Map(); // edgeIndex -> weight
    const degOf = islands.map(() => 0);
    const tryAdd = (k, wgt) => {
      const [x, y] = edges[k];
      if (degOf[x] + wgt > 8 || degOf[y] + wgt > 8) return false;
      for (const j of sol.keys()) if (crosses(islands, edges[k], edges[j])) return false;
      sol.set(k, wgt); degOf[x] += wgt; degOf[y] += wgt; return true;
    };
    for (const k of shuffle(rng, edges.keys())) {
      const [x, y] = edges[k];
      if (find(x) !== find(y)) { if (tryAdd(k, rng() < (profile.doubleProb ?? 0.25) ? 2 : 1)) { parent[find(x)] = find(y); } }
    }
    if (new Set(islands.map((_, i) => find(i))).size !== 1) continue;
    const extraTarget = profile.extraEdges ?? Math.max(0, Math.round(n * (profile.extraProb ?? 0.3)));
    let extras = 0;
    // Hub-biased extras: islands with the most visible neighbors attract
    // first (and usually double) bridges, so high-degree profiles can form.
    const nbCount = islands.map((_, i) => edges.filter(e => e[0] === i || e[1] === i).length);
    const hubSet = new Set([...nbCount.keys()].sort((a, b) => nbCount[b] - nbCount[a]).slice(0, 2));
    const extraOrder = shuffle(rng, edges.keys()).sort((a, b) => {
      const ha = hubSet.has(edges[a][0]) || hubSet.has(edges[a][1]) ? 1 : 0;
      const hb = hubSet.has(edges[b][0]) || hubSet.has(edges[b][1]) ? 1 : 0;
      return hb - ha;
    });
    for (const k of extraOrder) {
      if (extras >= extraTarget && !(profile.minHigh && degOf[[...hubSet][0]] < 6)) break;
      if (sol.has(k)) continue;
      const hubEdge = hubSet.has(edges[k][0]) || hubSet.has(edges[k][1]);
      if (tryAdd(k, rng() < (hubEdge ? 0.7 : (profile.doubleProb ?? 0.25)) ? 2 : 1)) extras++;
    }
    islands.forEach((isl, i) => { isl.degree = degOf[i]; });
    if (islands.some(i => i.degree === 0 || i.degree > 8)) continue;
    if (profile.minDoubles && [...sol.values()].filter(v => v === 2).length < profile.minDoubles) continue;
    if (profile.minLeaves && islands.filter(i => i.degree === 1).length < profile.minLeaves) continue;
    if (profile.minHigh && islands.filter(i => i.degree >= 6).length < profile.minHigh) continue;
    if (profile.maxDegree1Only && islands.some(i => i.degree > 2)) continue;
    if (profile.singleOnly && [...sol.values()].some(v => v !== 1)) continue;
    let res = bridgeSolve(islands);
    if (res.count !== 1) {
      // Dig holes: try removing one bridge unit at a time (decrement weight,
      // or drop the edge), keeping the change only while the puzzle stays
      // solvable — and ideally becomes uniquely solvable. Degrees are
      // recomputed from the dug solution, so clues stay exact.
      const dug = new Map(sol);
      const applyDegrees = () => { islands.forEach((isl, i) => { isl.degree = 0; }); for (const [k, w] of dug) { degOf[edges[k][0]]; } islands.forEach((_, i) => { islands[i].degree = [...dug.entries()].reduce((s, [k, w]) => s + ((edges[k][0] === i || edges[k][1] === i) ? w : 0), 0); }); };
      applyDegrees();
      for (let pass = 0; pass < 2 && res.count !== 1; pass++) {
        for (const k of shuffle(rng, [...dug.keys()])) {
          const cur = dug.get(k);
          if (cur === undefined) continue;
          if (cur === 2) dug.set(k, 1); else dug.delete(k);
          applyDegrees();
          if (islands.some(i => i.degree === 0)) { if (cur === 2) dug.set(k, 2); else dug.set(k, 1); applyDegrees(); continue; }
          const r2 = bridgeSolve(islands);
          if (r2.count === 1) { res = r2; }
          else if (r2.count === 0) { if (cur === 2) dug.set(k, 2); else dug.set(k, 1); applyDegrees(); }
          // count>1: keep the dig (sparser clues may still reach uniqueness)
          if (res.count === 1) break;
        }
      }
      if (res.count !== 1) continue;
      if (profile.minDoubles && [...dug.values()].filter(v => v === 2).length < profile.minDoubles) continue;
      if (profile.singleOnly && [...dug.values()].some(v => v !== 1)) continue;
      if (profile.minHigh && islands.filter(i => i.degree >= 6).length < profile.minHigh) continue;
      if (profile.minLeaves && islands.filter(i => i.degree === 1).length < profile.minLeaves) continue;
      return { islands, solution: res.solution };
    }
    return { islands, solution: res.solution };
  }
  return null;
}
const BRIDGE_PROFILES = {
  'P08-03': { n: 5, size: 6, minDoubles: 2, doubleProb: 0.5 },
  'P08-04': { n: 6, size: 7, forceCorners: 2 },
  'P08-05': { n: 7, size: 7 },
  'P08-06': { n: 6, size: 7 },
  'P08-07': { n: 8, size: 8, extraEdges: 0 },
  'P08-08': { n: 8, size: 8, extraEdges: 4 },
  'P08-09': { n: 10, size: 9 },
  'P08-10': { n: 10, size: 9, extraEdges: 1 },
  'P08-11': { n: 12, size: 10, minLeaves: 4 },
  'P08-12': { n: 12, size: 10, minHigh: 2 },
  'P08-13': { n: 12, size: 10 },
  'P08-14': { n: 14, size: 10 },
  'P08-15': { n: 14, size: 10, minHigh: 1 },
  'P08-16': { n: 16, size: 11, extraEdges: 2 },
  'P08-17': { n: 16, size: 11, extraEdges: 1 },
  'P08-18': { n: 18, size: 11 },
  'P08-19': { n: 20, size: 12 },
  'P08-20': { n: 12, size: 10 },
};
function bridgesRecord(slotId, gen, rng) {
  const act = planActivity(slotId);
  const { islands, solution } = gen;
  const size = Math.max(...islands.map(i => Math.max(i.x, i.y))) + 1;
  const answers = solution.map(([x, y, w]) => {
    const a = islands[x], b = islands[y];
    return `Island at column ${a.x + 1}, row ${a.y + 1} → column ${b.x + 1}, row ${b.y + 1}: ${w} bridge${w === 1 ? '' : 's'}.`;
  }).sort();
  const doubles = solution.filter(e => e[2] === 2).length;
  const tight = islands.map((isl, i) => ({ isl, i })).filter(({ isl, i }) => {
    const nb = islands.filter((o, j) => j !== i && (o.x === isl.x || o.y === isl.y));
    return isl.degree >= 5 && nb.length <= 3;
  })[0];
  const prompts = [
    `${islands.length} islands on a ${size}×${size} field. ${doubles} connection${doubles === 1 ? ' is' : 's are'} double. Bridges run only horizontally or vertically between visible neighbors, never cross, and the finished network is one piece.`,
    tight ? `The island at column ${tight.isl.x + 1}, row ${tight.isl.y + 1} needs ${tight.isl.degree} bridges — count its visible neighbors before you draw anything.` : `Start with the island whose degree is hardest to reach from its visible neighbors, then check the whole network stays in one piece.`,
  ];
  return {
    leafId: 'P08', slotId, slug: act.slug, title: act.title,
    summary: `${act.title.replace('Bridges Puzzles: ', '')}: a ${islands.length}-island bridges puzzle on a ${size}×${size} grid with a connected, uniquely solvable network and a coordinate-based bridge key.`,
    instructions: 'Join all islands into one connected network. Draw straight horizontal or vertical bridges only between nearest visible islands in a row or column. Use zero, one or two parallel bridges between neighbors. Bridges cannot cross, pass through another island, or run diagonally. The number on each island is its total bridge count.',
    prompts,
    activity: { type: 'bridges', size, islands: islands.map(i => ({ x: i.x, y: i.y, degree: i.degree })) },
    answers,
    verification: { edges: solution.map(e => [...e]).sort((a, b) => a[0] - b[0] || a[1] - b[1]) },
  };
}

// ================= LOOP (Slitherlink) =================
function loopEdgesOf(cycle) {
  const edges = [];
  for (let i = 0; i < cycle.length; i++) {
    const a = cycle[i], b = cycle[(i + 1) % cycle.length];
    edges.push([a, b]);
  }
  return edges;
}
function genLoopCycle(rng, rows, cols, flips, margin = 0) {
  // Start: perimeter of a random sub-rectangle of the point grid.
  const x0 = randInt(rng, margin, Math.max(margin, cols - margin - 2)), x1 = randInt(rng, x0 + 2, cols - margin);
  const y0 = randInt(rng, margin, Math.max(margin, rows - margin - 2)), y1 = randInt(rng, y0 + 2, rows - margin);
  let cycle = [];
  for (let x = x0; x <= x1; x++) cycle.push([y0, x]);
  for (let y = y0 + 1; y <= y1; y++) cycle.push([y, x1]);
  for (let x = x1 - 1; x >= x0; x--) cycle.push([y1, x]);
  for (let y = y1 - 1; y >= y0 + 1; y--) cycle.push([y, x0]);
  const keyOf = (p) => p[0] * 100 + p[1];
  let made = 0, guard = 0;
  while (made < flips && guard++ < flips * 60) {
    const i = Math.floor(rng() * cycle.length);
    const a = cycle[i], b = cycle[(i + 1) % cycle.length];
    const horiz = a[0] === b[0];
    const dir = rng() < 0.5 ? 1 : -1;
    const n1 = horiz ? [a[0] + dir, a[1]] : [a[0], a[1] + dir];
    const n2 = horiz ? [b[0] + dir, b[1]] : [b[0], b[1] + dir];
    if (n1[0] < margin || n1[1] < margin || n1[0] > rows - margin || n1[1] > cols - margin || n2[0] < margin || n2[1] < margin || n2[0] > rows - margin || n2[1] > cols - margin) continue;
    const used = new Set(cycle.map(keyOf));
    if (used.has(keyOf(n1)) || used.has(keyOf(n2))) continue;
    cycle.splice(i + 1, 0, n1, n2);
    made++;
  }
  return cycle;
}
function loopCluesFromCycle(cycle, rows, cols) {
  const eset = new Set();
  const norm = (a, b) => (a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? `${a[0]},${a[1]}|${b[0]},${b[1]}` : `${b[0]},${b[1]}|${a[0]},${a[1]}`);
  for (const [a, b] of loopEdgesOf(cycle)) eset.add(norm(a, b));
  const clues = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const sides = [
        `${r},${c}|${r},${c + 1}`, `${r + 1},${c}|${r + 1},${c + 1}`,
        `${r},${c}|${r + 1},${c}`, `${r},${c + 1}|${r + 1},${c + 1}`,
      ];
      row.push(sides.filter(s => eset.has(s)).length);
    }
    clues.push(row);
  }
  return clues;
}
function loopSolve(clues, cap = 2, nodeCap = 300000) {
  const rows = clues.length, cols = clues[0].length;
  const edges = []; // [ [r,c],[r,c] ]
  for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) edges.push([[r, c], [r, c + 1]]);
  for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) edges.push([[r, c], [r + 1, c]]);
  const E = edges.length;
  const vId = (r, c) => r * (cols + 1) + c;
  const cellEdges = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    cellEdges.push([
      edges.findIndex(e => e[0][0] === r && e[0][1] === c && e[1][0] === r && e[1][1] === c + 1),
      edges.findIndex(e => e[0][0] === r + 1 && e[0][1] === c && e[1][0] === r + 1 && e[1][1] === c + 1),
      edges.findIndex(e => e[0][0] === r && e[0][1] === c && e[1][0] === r + 1 && e[1][1] === c),
      edges.findIndex(e => e[0][0] === r && e[0][1] === c + 1 && e[1][0] === r + 1 && e[1][1] === c + 1),
    ]);
  }
  const vertEdges = new Map();
  edges.forEach((e, k) => {
    for (const p of [e[0], e[1]]) { const id = vId(p[0], p[1]); if (!vertEdges.has(id)) vertEdges.set(id, []); vertEdges.get(id).push(k); }
  });
  const val = new Array(E).fill(-1);
  let count = 0, nodes = 0, first = null;
  const propagate = () => {
    let changed = true;
    while (changed) {
      changed = false;
      for (const [id, ks] of vertEdges) {
        const ones = ks.filter(k => val[k] === 1).length;
        const open = ks.filter(k => val[k] === -1);
        if (ones > 2) return false;
        if (ones === 2) { for (const k of open) { val[k] = 0; changed = true; } }
        else if (ones === 1 && open.length === 1) { val[open[0]] = 1; changed = true; }
        else if (ones === 0 && open.length < 2) { for (const k of open) { val[k] = 0; changed = true; } }
      }
      for (let ci = 0; ci < cellEdges.length; ci++) {
        const clue = clues[Math.floor(ci / cols)][ci % cols];
        if (clue === null) continue;
        const ks = cellEdges[ci];
        const ones = ks.filter(k => val[k] === 1).length;
        const open = ks.filter(k => val[k] === -1);
        if (ones > clue || ones + open.length < clue) return false;
        if (ones === clue) { for (const k of open) { val[k] = 0; changed = true; } }
        else if (ones + open.length === clue && open.length) { for (const k of open) { val[k] = 1; changed = true; } }
      }
    }
    return true;
  };
  const isSingleLoop = () => {
    const ones = edges.filter((_, k) => val[k] === 1);
    if (!ones.length) return false;
    const adj = new Map();
    for (const [a, b] of ones) {
      const ka = `${a[0]},${a[1]}`, kb = `${b[0]},${b[1]}`;
      if (!adj.has(ka)) adj.set(ka, []);
      if (!adj.has(kb)) adj.set(kb, []);
      adj.get(ka).push(`${b[0]},${b[1]}`);
      adj.get(kb).push(`${a[0]},${a[1]}`);
    }
    if ([...adj.values()].some(v => v.length !== 2)) return false;
    const seen = new Set(); const stack = [[...adj.keys()][0]];
    while (stack.length) { const u = stack.pop(); if (seen.has(u)) continue; seen.add(u); for (const w of adj.get(u) ?? []) stack.push(w); }
    return seen.size === adj.size;
  };
  const snapshot = () => val.slice();
  const restore = (s) => { for (let i = 0; i < E; i++) val[i] = s[i]; };
  const pickEdge = () => {
    let best = -1, bestScore = -1;
    for (let ci = 0; ci < cellEdges.length; ci++) {
      const clue = clues[Math.floor(ci / cols)][ci % cols];
      const open = cellEdges[ci].filter(k => val[k] === -1);
      if (!open.length) continue;
      const score = (clue === null ? 0 : 2) + (4 - open.length);
      if (score > bestScore) { bestScore = score; best = open[0]; }
    }
    if (best === -1) { const k = val.indexOf(-1); return k; }
    return best;
  };
  const go = () => {
    if (count >= cap || nodes++ > nodeCap) return;
    const snap = snapshot();
    if (!propagate()) { restore(snap); return; }
    if (val.every(v => v !== -1)) {
      if (isSingleLoop()) { count++; if (!first) first = edges.filter((_, k) => val[k] === 1).map(e => [[...e[0]], [...e[1]]]); }
      restore(snap); return;
    }
    const k = pickEdge();
    if (k < 0) { restore(snap); return; }
    for (const v of [1, 0]) {
      const snap2 = snapshot();
      val[k] = v;
      go();
      restore(snap2);
      if (count >= cap || nodes > nodeCap) break;
    }
    restore(snap);
  };
  go();
  return { count, solution: first, nodes };
}
const LOOP_PROFILES = {
  'P09-03': { rows: 3, cols: 3, flips: 6, density: 0.85 },
  'P09-04': { rows: 4, cols: 4, flips: 24, density: 0.8, wantThrees: 2 },
  'P09-05': { rows: 4, cols: 4, flips: 20, density: 0.8, inset: 1, borderLed: true },
  'P09-06': { rows: 4, cols: 4, flips: 30, density: 0.85 },
  'P09-07': { rows: 4, cols: 4, flips: 36, density: 0.65 },
  'P09-08': { rows: 5, cols: 5, flips: 40, density: 0.6, checker: true },
  'P09-09': { rows: 5, cols: 5, flips: 44, density: 0.8, centerEmpty: true },
  'P09-10': { rows: 5, cols: 5, flips: 70, density: 0.75, borderLed: true },
  'P09-11': { rows: 5, cols: 5, flips: 55, density: 0.7 },
  'P09-12': { rows: 6, cols: 6, flips: 60, density: 0.75 },
  'P09-13': { rows: 6, cols: 6, flips: 120, density: 0.75 },
  'P09-14': { rows: 6, cols: 6, flips: 14, density: 0.8 },
  'P09-15': { rows: 6, cols: 6, flips: 70, density: 0.8 },
  'P09-16': { rows: 7, cols: 7, flips: 90, density: 0.55 },
  'P09-17': { rows: 7, cols: 7, flips: 90, density: 0.92 },
  'P09-18': { rows: 7, cols: 7, flips: 110, density: 0.72 },
  'P09-19': { rows: 8, cols: 8, flips: 130, density: 0.72 },
  'P09-20': { rows: 6, cols: 6, flips: 80, density: 0.8 },
};
function applyLoopProfile(rng, fullClues, profile) {
  const rows = fullClues.length, cols = fullClues[0].length;
  const clues = fullClues.map(row => row.map(() => null));
  const reveal = (r, c) => { clues[r][c] = fullClues[r][c]; };
  if (profile.borderZeros) {
    for (let c = 0; c < cols; c++) { reveal(0, c); reveal(rows - 1, c); }
    for (let r = 0; r < rows; r++) { reveal(r, 0); reveal(r, cols - 1); }
  }
  if (profile.borderLed) {
    for (let c = 0; c < cols; c++) { reveal(0, c); reveal(rows - 1, c); }
    for (let r = 0; r < rows; r++) { reveal(r, 0); reveal(r, cols - 1); }
  }
  if (profile.centerEmpty) {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const central = r >= 1 && r <= rows - 2 && c >= 1 && c <= cols - 2;
      if (!central) reveal(r, c);
    }
  }
  const rest = [], threes = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (clues[r][c] !== null) continue;
    if (profile.checker && (r + c) % 2 === 1) { reveal(r, c); continue; }
    (fullClues[r][c] === 3 ? threes : rest).push([r, c]);
  }
  if (profile.wantThrees) {
    const adjPairs = threes.filter(([r, c]) => threes.some(([r2, c2]) => Math.abs(r - r2) + Math.abs(c - c2) === 1));
    for (const [r, c] of shuffle(rng, adjPairs).slice(0, profile.wantThrees)) reveal(r, c);
  }
  const target = Math.round(rows * cols * profile.density);
  const current = clues.flat().filter(v => v !== null).length;
  const pool = shuffle(rng, [...rest, ...threes.filter(([r, c]) => clues[r][c] === null)]);
  for (const [r, c] of pool) {
    if (clues.flat().filter(v => v !== null).length >= target) break;
    reveal(r, c);
  }
  void current;
  return clues;
}
function genLoop(rng, profile) {
  // Dig holes from the fully-clued loop: blank clue cells while the solution
  // stays unique. Profile-forced cells (zero border, border-led, central
  // empty area) are pinned in or out before digging starts.
  const rows = profile.rows, cols = profile.cols;
  const target = Math.round(rows * cols * profile.density);
  for (let attempt = 0; attempt < 60; attempt++) {
    const cycle = genLoopCycle(rng, rows, cols, profile.flips, profile.inset ?? 0);
    const full = loopCluesFromCycle(cycle, rows, cols);
    if (profile.inset) {
      // Zero border: most border cells must be 0 (loop held inside the ring).
      const border = [...full[0], ...full[rows - 1], ...full.map(r => r[0]), ...full.map(r => r[cols - 1])];
      if (border.filter(v => v === 0).length < border.length / 2) continue;
    }
    if (profile.wantThrees) {
      const threes = full.flatMap((row, r) => row.map((v, c) => v === 3 ? [r, c] : null)).filter(Boolean);
      const adjacent = threes.some(([r, c]) => threes.some(([r2, c2]) => Math.abs(r - r2) + Math.abs(c - c2) === 1));
      if (!adjacent) continue;
    }
    const clues = full.map(row => [...row]);
    const pinned = new Set();
    const pinBorder = () => { for (let c = 0; c < cols; c++) { pinned.add(`0,${c}`); pinned.add(`${rows - 1},${c}`); } for (let r = 0; r < rows; r++) { pinned.add(`${r},0`); pinned.add(`${r},${cols - 1}`); } };
    if (profile.borderLed) pinBorder();
    if (profile.centerEmpty) {
      for (let r = 1; r <= rows - 2; r++) for (let c = 1; c <= cols - 2; c++) { clues[r][c] = null; pinned.add(`${r},${c}`); }
    }
    if (profile.checker) {
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if ((r + c) % 2 === 0) pinned.add(`${r},${c}`);
    }
    let revealed = clues.flat().filter(v => v !== null).length;
    const order = shuffle(rng, Array.from({ length: rows * cols }, (_, i) => [Math.floor(i / cols), i % cols]));
    for (const [r, c] of order) {
      if (revealed <= target) break;
      if (pinned.has(`${r},${c}`) || clues[r][c] === null) continue;
      const keep = clues[r][c];
      clues[r][c] = null;
      const res = loopSolve(clues, 2, 150000);
      if (res.count !== 1) clues[r][c] = keep; else revealed--;
    }
    const res = loopSolve(clues);
    if (res.count === 1) return { cycle, clues, solution: res.solution };
  }
  return null;
}
function loopRecord(slotId, gen, rng) {
  const act = planActivity(slotId);
  const { clues, solution } = gen;
  const rows = clues.length, cols = clues[0].length;
  const revealed = clues.flat().filter(v => v !== null).length;
  const segments = solution.map(([a, b]) => [a, b]);
  const segKey = (e) => `${e[0][0]},${e[0][1]}|${e[1][0]},${e[1][1]}`;
  const sortedSegs = [...segments].sort((x, y) => segKey(x) < segKey(y) ? -1 : 1);
  const answers = sortedSegs.map(([a, b]) => `Dot row ${a[0] + 1}, column ${a[1] + 1} ↔ row ${b[0] + 1}, column ${b[1] + 1}`);
  const zeroCells = clues.flatMap((row, r) => row.map((v, c) => v === 0 ? [r, c] : null)).filter(Boolean);
  const threeCells = clues.flatMap((row, r) => row.map((v, c) => v === 3 ? [r, c] : null)).filter(Boolean);
  const prompts = [
    `A ${rows}×${cols} dot grid with ${revealed} numbered cells. A number tells how many of that cell's four sides the loop uses; blank cells are unconstrained. The loop is a single closed ring along dots — it never branches or crosses itself.`,
    (threeCells.length ? `Each 3 forces three of its four sides into the loop, which also forces the neighboring edges at its corners. There ${threeCells.length === 1 ? 'is 1' : `are ${threeCells.length}`} such cells here; start from one.` : zeroCells.length ? `A 0 cell forbids all four of its sides, so the loop must pass around it. There ${zeroCells.length === 1 ? 'is 1' : `are ${zeroCells.length}`} here; use them to fence off regions first.` : 'Work cell by cell where numbers touch the border of the grid first, then join the segments into one ring.'),
  ];
  void rng;
  return {
    leafId: 'P09', slotId, slug: act.slug, title: act.title,
    summary: `${act.title.replace('Loop Puzzles: ', '')}: a ${rows}×${cols} single-loop puzzle with ${revealed} edge-count clues, one verified closed loop, and a segment-by-segment key.`,
    instructions: 'Draw one closed loop along horizontal or vertical edges between neighboring dots. A number tells how many of that cell’s four sides belong to the loop. The loop may not branch, cross itself, revisit a dot, or stop short of closing. Blank cells have no constraint.',
    prompts,
    activity: { type: 'loop', clues },
    answers,
    verification: { edges: segments },
  };
}

// ================= NUMBER PATH =================
function pathNeighbors(r, c, rows, cols, diagonal, blocked) {
  const dirs = diagonal
    ? [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
    : [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const out = [];
  for (const [dr, dc] of dirs) {
    const nr = r + dr, nc = c + dc;
    if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || blocked.has(`${nr},${nc}`)) continue;
    out.push([nr, nc]);
  }
  return out;
}
function genHamiltonianPath(rng, rows, cols, diagonal, blocked) {
  const total = rows * cols - blocked.size;
  for (let restart = 0; restart < 400; restart++) {
    const start = [randInt(rng, 0, rows - 1), randInt(rng, 0, cols - 1)];
    if (blocked.has(`${start[0]},${start[1]}`)) continue;
    const path = [start];
    const used = new Set([`${start[0]},${start[1]}`]);
    let stuck = false;
    while (path.length < total) {
      const [r, c] = path[path.length - 1];
      const options = pathNeighbors(r, c, rows, cols, diagonal, blocked)
        .filter(([nr, nc]) => !used.has(`${nr},${nc}`))
        .map(([nr, nc]) => {
          const onward = pathNeighbors(nr, nc, rows, cols, diagonal, blocked).filter(([x, y]) => !used.has(`${x},${y}`)).length;
          return { cell: [nr, nc], onward, jitter: rng() };
        })
        .sort((a, b) => a.onward - b.onward || a.jitter - b.jitter);
      if (!options.length) { stuck = true; break; }
      const next = options[0].cell;
      path.push(next); used.add(`${next[0]},${next[1]}`);
      // Connectivity prune: unvisited cells must remain reachable from the head.
      if (path.length < total) {
        const seen = new Set([`${next[0]},${next[1]}`]);
        const stack = [next];
        while (stack.length) {
          const [cr, cc] = stack.pop();
          for (const [nr, nc] of pathNeighbors(cr, cc, rows, cols, diagonal, blocked)) {
            const k = `${nr},${nc}`;
            if (!used.has(k) && !seen.has(k)) { seen.add(k); stack.push([nr, nc]); }
          }
        }
        if (seen.size - 1 !== total - path.length) { stuck = true; break; }
      }
    }
    if (!stuck && path.length === total) return path;
  }
  return null;
}
function numberPathSolve(givens, rows, cols, diagonal, blocked, cap = 2, nodeCap = 400000) {
  const total = rows * cols - blocked.size;
  const givenAt = new Map(); // number -> [r,c]
  const givenNumAt = new Map(); // "r,c" -> number
  givens.forEach((row, r) => row.forEach((v, c) => {
    if (v !== '' && v !== '#') { givenAt.set(Number(v), [r, c]); givenNumAt.set(`${r},${c}`, Number(v)); }
  }));
  if (!givenAt.has(1)) return { count: 0 };
  const pos = new Array(total + 1).fill(null);
  const used = new Set();
  let count = 0, nodes = 0, first = null;
  const reachableOk = (head, placed) => {
    const seen = new Set([`${head[0]},${head[1]}`]);
    const stack = [head];
    while (stack.length) {
      const [cr, cc] = stack.pop();
      for (const [nr, nc] of pathNeighbors(cr, cc, rows, cols, diagonal, blocked)) {
        const k = `${nr},${nc}`;
        if (!used.has(k) && !seen.has(k)) { seen.add(k); stack.push([nr, nc]); }
      }
    }
    return seen.size - 1 === total - placed;
  };
  const go = (k) => {
    if (count >= cap || nodes++ > nodeCap) return;
    if (k > total) { count++; if (!first) first = pos.slice(1).map(p => [...p]); return; }
    const options = [];
    if (givenAt.has(k)) {
      const [r, c] = givenAt.get(k);
      if (k > 1) {
        const [pr, pc] = pos[k - 1];
        if (!pathNeighbors(pr, pc, rows, cols, diagonal, blocked).some(([nr, nc]) => nr === r && nc === c)) return;
      }
      options.push([r, c]);
    } else {
      const [pr, pc] = pos[k - 1];
      for (const [nr, nc] of pathNeighbors(pr, pc, rows, cols, diagonal, blocked)) {
        const key = `${nr},${nc}`;
        if (used.has(key) || givenNumAt.has(key)) continue;
        options.push([nr, nc]);
      }
    }
    for (const [r, c] of options) {
      const key = `${r},${c}`;
      pos[k] = [r, c]; used.add(key);
      if (k === total || reachableOk([r, c], k)) go(k + 1);
      used.delete(key); pos[k] = null;
      if (count >= cap || nodes > nodeCap) return;
    }
  };
  const [sr, sc] = givenAt.get(1);
  pos[1] = [sr, sc]; used.add(`${sr},${sc}`);
  go(2);
  return { count, solutionKeys: first, nodes };
}
const NUMPATH_PROFILES = {
  'P10-03': { rows: 4, cols: 4, diagonal: false, anchorDensity: 0.3 },
  'P10-04': { rows: 4, cols: 4, diagonal: false, anchorDensity: 0.35, omitMiddle: true },
  'P10-05': { rows: 4, cols: 4, diagonal: false, anchorDensity: 0.3, blocked: [[1, 1]] },
  'P10-06': { rows: 5, cols: 5, diagonal: false, anchorDensity: 0.3 },
  'P10-07': { rows: 5, cols: 5, diagonal: false, anchorDensity: 0.32 },
  'P10-08': { rows: 5, cols: 5, diagonal: false, anchorDensity: 0.3 },
  'P10-09': { rows: 5, cols: 5, diagonal: false, anchorDensity: 0.38 },
  'P10-10': { rows: 5, cols: 5, diagonal: false, anchorDensity: 0.12 },
  'P10-11': { rows: 6, cols: 6, diagonal: false, anchorDensity: 0.26 },
  'P10-12': { rows: 6, cols: 6, diagonal: false, anchorDensity: 0.26 },
  'P10-13': { rows: 6, cols: 6, diagonal: false, anchorDensity: 0.28, blocked: [[0, 0], [0, 5], [5, 0], [5, 5]] },
  'P10-14': { rows: 6, cols: 6, diagonal: false, anchorDensity: 0.28, blocked: [[2, 2], [2, 3], [3, 2], [3, 3]] },
  'P10-15': { rows: 6, cols: 6, diagonal: false, anchorDensity: 0.24 },
  'P10-16': { rows: 7, cols: 7, diagonal: true, anchorDensity: 0.22 },
  'P10-17': { rows: 7, cols: 7, diagonal: true, anchorDensity: 0.24 },
  'P10-18': { rows: 7, cols: 7, diagonal: true, anchorDensity: 0.14 },
  'P10-19': { rows: 8, cols: 8, diagonal: false, anchorDensity: 0.2 },
  'P10-20': { rows: 6, cols: 6, diagonal: false, anchorDensity: 0.28 },
};
function genNumberPath(rng, profile) {
  // Dig holes from the completed path: blank cells one at a time, keeping a
  // blank only while the puzzle still has a unique completion. Every solve
  // during digging is near-complete, so this reaches sparse givens that
  // from-scratch uniqueness search cannot prove in reasonable time.
  const blocked = new Set((profile.blocked ?? []).map(([r, c]) => `${r},${c}`));
  const total = profile.rows * profile.cols - blocked.size;
  const targetGivens = Math.max(4, Math.round(total * profile.anchorDensity));
  for (let attempt = 0; attempt < 24; attempt++) {
    const path = genHamiltonianPath(rng, profile.rows, profile.cols, profile.diagonal, blocked);
    if (!path) continue;
    const solution = Array.from({ length: profile.rows }, () => Array(profile.cols).fill(null));
    path.forEach(([r, c], i) => { solution[r][c] = i + 1; });
    const givens = Array.from({ length: profile.rows }, (_, r) => Array.from({ length: profile.cols }, (_, c) => blocked.has(`${r},${c}`) ? '#' : String(solution[r][c])));
    const interior = shuffle(rng, path.slice(1, -1));
    let givenCount = total;
    for (const [r, c] of interior) {
      if (givenCount <= targetGivens) break;
      const keep = givens[r][c];
      givens[r][c] = '';
      const res = numberPathSolve(givens, profile.rows, profile.cols, profile.diagonal, blocked, 2, 120000);
      if (res.count !== 1) givens[r][c] = keep; else givenCount--;
    }
    const res = numberPathSolve(givens, profile.rows, profile.cols, profile.diagonal, blocked);
    if (res.count === 1) return { givens, solution, blocked };
  }
  return null;
}
function numberPathRecord(slotId, gen, profile) {
  const act = planActivity(slotId);
  const { givens, solution } = gen;
  const rows = givens.length, cols = givens[0].length;
  const total = solution.flat().filter(v => v !== null).length;
  const givenCount = givens.flat().filter(v => v !== '' && v !== '#').length;
  const answers = solution.map(row => `Row ${solution.indexOf(row) + 1}: ${row.map(v => v === null ? '#' : v).join(' · ')}`);
  const rule = profile.diagonal
    ? 'Consecutive numbers must touch horizontally, vertically, or diagonally — sharing a corner is allowed.'
    : 'Consecutive numbers must share a side, not just a corner.';
  const prompts = [
    `A ${rows}×${cols} grid holding the numbers 1 to ${total}${gen.blocked.size ? `; ${gen.blocked.size} cell${gen.blocked.size === 1 ? ' is' : 's are'} blocked` : ''}. ${givenCount} numbers are already placed, including the start at 1. ${rule}`,
    profile.diagonal
      ? 'Because corners count here, a number can step diagonally past a filled cell. Work out from the placed numbers whose neighbors are fewest.'
      : 'Work outward from placed pairs that are already consecutive; each new number must sit beside the previous one, so corners of the grid often decide themselves.',
  ];
  return {
    leafId: 'P10', slotId, slug: act.slug, title: act.title,
    summary: `${act.title.replace('Number Path Puzzles: ', '')}: a ${rows}×${cols} consecutive-number path${profile.diagonal ? ' with diagonal steps allowed (Hidato-style)' : ' (Numbrix-style, side-adjacent steps)'} and a completed checking grid.`,
    instructions: `Place every number from 1 to ${total} exactly once in the ${gen.blocked.size ? 'unblocked ' : ''}grid. ${rule} Keep all printed numbers where they are. The path starts at 1 and finishes at ${total}; it may turn but cannot jump, branch, or revisit a cell.${gen.blocked.size ? ' Blocked cells stay empty.' : ''}`,
    prompts,
    activity: { type: 'number-path', grid: givens },
    answers,
    verification: { solution, diagonal: profile.diagonal },
  };
}

// ================= main =================
const only = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null;
const seedsMode = process.argv.includes('--seeds');

function buildBridges(slotId) {
  const profile = BRIDGE_PROFILES[slotId];
  const rng = rngFor(`prompt5-${slotId}`);
  const gen = genBridges(rng, profile);
  if (!gen) throw new Error(`bridges generation failed: ${slotId}`);
  return bridgesRecord(slotId, gen, rng);
}
function buildLoop(slotId) {
  const profile = LOOP_PROFILES[slotId];
  const rng = rngFor(`prompt5-${slotId}`);
  const gen = genLoop(rng, profile);
  if (!gen) throw new Error(`loop generation failed: ${slotId}`);
  return loopRecord(slotId, gen, rng);
}
function buildNumberPath(slotId) {
  const profile = NUMPATH_PROFILES[slotId];
  const rng = rngFor(`prompt5-${slotId}`);
  const gen = genNumberPath(rng, profile);
  if (!gen) throw new Error(`number-path generation failed: ${slotId}`);
  return numberPathRecord(slotId, gen, profile);
}

if (seedsMode) {
  // Overhaul the six weak seeds in place, within the size limits the
  // empty-category test enumerates (small bridges, 3x3 loops, <=4x4 paths).
  const path = new URL('../src/content/empty-category-printables.json', import.meta.url);
  const records = JSON.parse(readFileSync(path, 'utf8'));
  const bySlug = new Map(records.map(r => [r.slug, r]));
  const setSeed = (slug, patch) => { const r = bySlug.get(slug); if (!r) throw new Error('seed missing: ' + slug); Object.assign(r, patch); console.log('seed overhauled:', slug); };

  { // P08-01: four islands, size 5, one double bridge.
    const rng = rngFor('prompt5-seed-P08-01');
    const gen = genBridges(rng, { n: 4, size: 5, minDoubles: 1, doubleProb: 0.5, extraEdges: 0 });
    if (!gen) throw new Error('seed P08-01 failed');
    const size = Math.max(...gen.islands.map(i => Math.max(i.x, i.y))) + 1;
    setSeed('bridges-puzzles-four-island-introduction', {
      summary: 'A small numbered-island bridges puzzle with one double bridge, a connected solution and explicit no-crossing rules.',
      instructions: 'Join all islands into one connected network. Draw straight horizontal or vertical bridges only between nearest visible islands. Use zero, one or two parallel bridges between neighbors. Bridges cannot cross, pass through another island, or run diagonally. The number on each island is its total bridge count.',
      activity: { type: 'bridges', size, islands: gen.islands },
      answers: gen.solution.map(([x, y, w]) => { const a = gen.islands[x], b = gen.islands[y]; return `Island at column ${a.x + 1}, row ${a.y + 1} → column ${b.x + 1}, row ${b.y + 1}: ${w} bridge${w === 1 ? '' : 's'}.`; }).sort(),
      verification: { edges: gen.solution.map(e => [...e]).sort((a, b) => a[0] - b[0] || a[1] - b[1]) },
    });
  }
  { // P08-02: six islands, size 7, bent route with a branch.
    const rng = rngFor('prompt5-seed-P08-02');
    const gen = genBridges(rng, { n: 6, size: 7, extraEdges: 1 });
    if (!gen) throw new Error('seed P08-02 failed');
    const size = Math.max(...gen.islands.map(i => Math.max(i.x, i.y))) + 1;
    setSeed('bridges-puzzles-single-bridge-starter', {
      summary: 'Connect six numbered islands on a bent route, checking each degree and whole-network connectivity; includes a coordinate-based bridge key.',
      instructions: 'Join all islands into one connected network. Draw straight horizontal or vertical bridges only between nearest visible islands. Use zero, one or two parallel bridges between neighbors. Bridges cannot cross, pass through another island, or run diagonally. The number on each island is its total bridge count.',
      activity: { type: 'bridges', size, islands: gen.islands },
      answers: gen.solution.map(([x, y, w]) => { const a = gen.islands[x], b = gen.islands[y]; return `Island at column ${a.x + 1}, row ${a.y + 1} → column ${b.x + 1}, row ${b.y + 1}: ${w} bridge${w === 1 ? '' : 's'}.`; }).sort(),
      verification: { edges: gen.solution.map(e => [...e]).sort((a, b) => a[0] - b[0] || a[1] - b[1]) },
    });
  }
  for (const [slotId, slug, profile] of [
    ['P09-01', 'loop-puzzles-3x3-zero-clue-introduction', { rows: 3, cols: 3, flips: 10, density: 0.9 }],
    ['P09-02', 'loop-puzzles-3x3-three-clue-introduction', { rows: 3, cols: 3, flips: 16, density: 1.0, wantThrees: 2 }],
  ]) {
    const rng = rngFor(`prompt5-seed-${slotId}`);
    const gen = genLoop(rng, profile);
    if (!gen) throw new Error('seed ' + slotId + ' failed');
    const segKey = (e) => `${e[0][0]},${e[0][1]}|${e[1][0]},${e[1][1]}`;
    const segments = [...gen.solution].sort((x, y) => segKey(x) < segKey(y) ? -1 : 1);
    setSeed(slug, {
      activity: { type: 'loop', clues: gen.clues },
      answers: segments.map(([a, b]) => `Dot row ${a[0] + 1}, column ${a[1] + 1} ↔ row ${b[0] + 1}, column ${b[1] + 1}`),
      verification: { edges: segments },
    });
  }
  for (const [slotId, slug] of [
    ['P10-01', 'number-paths-3x3-consecutive-path-starter'],
    ['P10-02', 'number-paths-4x4-corner-to-corner-path'],
  ]) {
    const profile = slotId === 'P10-01'
      ? { rows: 3, cols: 3, diagonal: false, anchorDensity: 0.45 }
      : { rows: 4, cols: 4, diagonal: false, anchorDensity: 0.35 };
    const rng = rngFor(`prompt5-seed-${slotId}`);
    const gen = genNumberPath(rng, profile);
    if (!gen) throw new Error('seed ' + slotId + ' failed');
    setSeed(slug, {
      summary: `A ${profile.rows}×${profile.cols} consecutive-number path with printed endpoints, interior anchors and a completed checking grid.`,
      instructions: `Place every number from 1 to ${profile.rows * profile.cols} exactly once in the grid. Consecutive numbers must share a side, not just a corner. Keep all printed numbers. The path starts at 1 and finishes at ${profile.rows * profile.cols}; it may turn but cannot jump, branch, or revisit a cell.`,
      activity: { type: 'number-path', grid: gen.givens },
      answers: gen.solution.map((row, i) => `Row ${i + 1}: ${row.join(' · ')}`),
      verification: { solution: gen.solution },
    });
  }
  writeFileSync(path, JSON.stringify(records, null, 2) + '\n');
  console.log('empty-category-printables.json updated');
} else {
  const builders = { P08: buildBridges, P09: buildLoop, P10: buildNumberPath };
  const profiles = { P08: BRIDGE_PROFILES, P09: LOOP_PROFILES, P10: NUMPATH_PROFILES };
  const records = [];
  for (const leaf of ['P08', 'P09', 'P10']) {
    if (only && !only.startsWith(leaf)) continue;
    for (const slotId of Object.keys(profiles[leaf])) {
      if (only && only.includes('-') && only !== slotId) continue;
      const t0 = Date.now();
      const rec = builders[leaf](slotId);
      records.push(rec);
      console.log(`${slotId} ${rec.slug} (${Date.now() - t0}ms)`);
    }
  }
  const out = new URL('../src/content/prompt5-logic-batch.json', import.meta.url);
  let existing = [];
  if (only) { try { existing = JSON.parse(readFileSync(out, 'utf8').toString() || '[]'); } catch { existing = []; } }
  const merged = only ? existing.filter(r => !records.some(n => n.slotId === r.slotId)).concat(records) : records;
  merged.sort((a, b) => a.slotId.localeCompare(b.slotId, 'en'));
  writeFileSync(out, JSON.stringify(merged, null, 2) + '\n');
  console.log(`wrote ${merged.length} records to prompt5-logic-batch.json`);
}
