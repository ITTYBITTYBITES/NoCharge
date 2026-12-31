import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));
const batch = JSON.parse(readFileSync(new URL('../src/content/maze-batch.json', import.meta.url), 'utf8'));
const server = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });

const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const key = (p) => `${p[0]},${p[1]}`;
function neighbors(board, position) {
  const [row, column] = position;
  const candidates = board.topology === 'square'
    ? [[row - 1, column], [row + 1, column], [row, column - 1], [row, column + 1]]
    : (() => {
      const diagonalColumns = row % 2 === 0 ? [-1, 0] : [0, 1];
      return [
        [row, column - 1], [row, column + 1],
        [row - 1, column + diagonalColumns[0]], [row - 1, column + diagonalColumns[1]],
        [row + 1, column + diagonalColumns[0]], [row + 1, column + diagonalColumns[1]],
      ];
    })();
  return candidates.filter(([r, c]) => r >= 0 && r < board.grid.length && c >= 0 && c < board.grid[0].length
    && board.grid[r][c] === '.');
}

function validateBoard(board, label, entrances = []) {
  const { grid, topology, start, finish, route } = board;
  assert.ok(Array.isArray(grid) && grid.length >= 5 && grid.length <= 21, `${label} has 5–21 rows`);
  assert.ok(grid.every(row => typeof row === 'string' && row.length === grid[0].length && row.length >= 5 && row.length <= 21), `${label} is a rectangular 5–21 column board`);
  assert.ok(topology === 'square' || topology === 'hex', `${label} declares a supported grid topology`);
  assert.ok(grid.every(row => [...row].every(cell => cell === '#' || cell === '.' || topology === 'hex' && cell === '~')), `${label} uses only wall, corridor and valid hex-void cells`);
  const height = grid.length;
  const width = grid[0].length;
  const inBounds = ([row, column]) => Number.isInteger(row) && Number.isInteger(column) && row >= 0 && row < height && column >= 0 && column < width;
  const isOpen = (position) => inBounds(position) && grid[position[0]][position[1]] === '.';
  assert.ok(isOpen(start), `${label} start is an open cell`);
  assert.ok(isOpen(finish), `${label} finish is an open cell`);
  assert.notDeepEqual(start, finish, `${label} start and finish are distinct`);
  assert.ok(route.length >= 2 && route.length <= height * width, `${label} answer route fits within its board`);
  assert.deepEqual(route[0], start, `${label} answer begins at its marked start`);
  assert.deepEqual(route.at(-1), finish, `${label} answer ends at its marked finish`);
  assert.equal(new Set(route.map(key)).size, route.length, `${label} answer never repeats a cell`);
  for (const [index, position] of route.entries()) {
    assert.ok(isOpen(position), `${label} answer cell ${index} is inside the board on an open corridor`);
    if (index > 0) assert.ok(neighbors(board, route[index - 1]).some(candidate => same(candidate, position)), `${label} answer edge ${index - 1} follows its ${topology} neighbor geometry`);
  }

  const markedBoundaryCells = new Set([start, finish, ...entrances].map(key));
  for (let row = 0; row < height; row++) for (let column = 0; column < width; column++) {
    if (row !== 0 && row !== height - 1 && column !== 0 && column !== width - 1) continue;
    if (grid[row][column] === '.' && !markedBoundaryCells.has(`${row},${column}`)) {
      assert.fail(`${label} has an unmarked opening at the outer boundary (${row},${column})`);
    }
  }
  return { isOpen, inBounds };
}

function constrainedRouteExists(activity, start = activity.start, finish = activity.finish, usePrimaryRules = true) {
  const board = { topology: activity.topology, grid: activity.grid };
  const checkpoints = usePrimaryRules ? activity.checkpoints ?? [] : [];
  const forbidden = new Set(usePrimaryRules ? (activity.forbidden ?? []).map(key) : []);
  const oneWay = usePrimaryRules ? activity.oneWay ?? [] : [];
  const keyGate = usePrimaryRules ? activity.keyGate : undefined;
  const queue = [{ position: start, checkpointIndex: 0, hasKey: false }];
  const visited = new Set();
  while (queue.length) {
    const state = queue.shift();
    const stateKey = `${key(state.position)}|${state.checkpointIndex}|${state.hasKey ? 1 : 0}`;
    if (visited.has(stateKey)) continue;
    visited.add(stateKey);
    if (same(state.position, finish) && state.checkpointIndex === checkpoints.length) return true;
    let candidates = neighbors(board, state.position);
    const arrow = oneWay.find(item => same(item.from, state.position));
    if (arrow) candidates = candidates.filter(position => same(position, arrow.to));
    for (const position of candidates) {
      if (forbidden.has(key(position))) continue;
      if (keyGate && same(position, keyGate.gate) && !state.hasKey) continue;
      let checkpointIndex = state.checkpointIndex;
      const checkpointAt = checkpoints.findIndex(checkpoint => same(checkpoint.position, position));
      if (checkpointAt !== -1) {
        if (checkpointAt !== checkpointIndex) continue;
        checkpointIndex += 1;
      }
      queue.push({
        position,
        checkpointIndex,
        hasKey: state.hasKey || Boolean(keyGate && same(position, keyGate.key)),
      });
    }
  }
  return false;
}

function turnCount(route) {
  const directions = route.slice(1).map((position, index) => [position[0] - route[index][0], position[1] - route[index][1]].join(','));
  return directions.reduce((turns, direction, index) => turns + Number(index > 0 && direction !== directions[index - 1]), 0);
}

try {
  const { mazePrintables } = await server.ssrLoadModule('/src/content/maze-batch.ts');
  const { gardenPathMazeRows, gardenPathMazeSolutionPath } = await server.ssrLoadModule('/src/content/garden-path-maze.ts');
  const { isPaperActivity } = await server.ssrLoadModule('/src/content/paperActivities.ts');
  const { contentRegistry, validateContentRegistry } = await server.ssrLoadModule('/src/content/registry.ts');
  const { getPublishedPrintableTopics } = await server.ssrLoadModule('/src/content/printableTopics.ts');
  const site = await server.ssrLoadModule('/src/site.ts');

  assert.equal(batch.length, 29, 'P03-02–30 contains exactly twenty-nine original maze sheets');
  assert.equal(mazePrintables.length, 29, 'all P03-02–30 records are registered as printable items');
  assert.equal(new Set(batch.map(record => record.slotId)).size, 29, 'maze slot IDs are unique');
  assert.equal(new Set(batch.map(record => record.slug)).size, 29, 'maze slugs are unique');
  assert.equal(new Set(batch.map(record => record.title)).size, 29, 'maze titles are unique');
  assert.deepEqual(validateContentRegistry(contentRegistry), [], 'complete content registry has no publication errors');

  const p03 = plan.categories.find(category => category.id === 'P03');
  assert.ok(p03, 'production plan retains the Mazes leaf');
  assert.ok(p03.activities.length >= 30, 'P03 has its retained sheet plus twenty-nine new slots');
  assert.equal(p03.activities[0].id, 'P03-01');
  assert.equal(p03.activities[0].slug, 'garden-path-maze');
  assert.equal(p03.activities[0].status, 'existing-live-reviewed', 'P03-01 remains the original reviewed sheet');
  assert.deepEqual(p03.activities.slice(1).map(activity => activity.id), batch.map(record => record.slotId));
  assert.ok(p03.activities.slice(1).every(activity => activity.status === 'implemented'), 'every new P03 slot is marked implemented only after its path check');
  // The T08/T10 dice and game-design batch moved twelve more briefs to implemented.
  // The Game Level Design hub (A10) then implemented eighteen more briefs; Creature Sprite Workshop and Bridge Route Blueprint moved to A05 and A09.
  assert.equal(plan.implementedNewActivities, 1148, 'the 384 prior implemented slots, the 38 P02 and W01 slots, the 38 T01 and T02 slots, the 76 A06, T03, T04 and W08 slots, the 60 Prompt 4 P01 sudoku, P05 kakuro, P06 futoshiki and P07 binary slots, the 54 Prompt 5 P08 bridges, P09 loop and P10 number-path slots, the 89 Prompt 6 T05-T10 Tabletop & Game Night slots, the 55 Prompt 7 W03, W04, W05 and W09 Words & Language slots, the 69 Prompt 8 W02, W06, W07 and W10 Words & Language slots, the 143 Planning & Logs O02-O05, O06-O08 and O10 completion slots and the 142 Art & Design A01-A05, A07-A09 final slots');
  assert.equal(plan.remainingNewActivities, 0);

  const p03Topic = getPublishedPrintableTopics().find(topic => topic.id === 'P03');
  assert.ok(p03Topic, 'the P03 topic is present in the published topic browser');
  assert.ok(p03Topic.entries.length >= 30, 'Mazes topic contains P03-01 and P03-02–30');
  assert.ok(site.prerenderPaths.includes('/printables/topics/mazes/'), 'the populated Mazes topic route is prerendered');
  assert.ok(site.indexablePaths.includes('/printables/topics/mazes/'), 'the Mazes topic route is indexable');

  for (const record of batch) {
    const planned = p03.activities.find(activity => activity.id === record.slotId);
    const entry = mazePrintables.find(candidate => candidate.slug === record.slug);
    assert.ok(planned && entry, `${record.slotId} has both a plan entry and a registered page`);
    assert.equal(planned.slug, record.slug, `${record.slotId} plan keeps its canonical slug`);
    assert.equal(planned.canonicalPath, `/printables/${record.slug}/`, `${record.slotId} plan keeps its canonical path`);
    assert.equal(entry.leafId, 'P03', `${record.slotId} is assigned to Mazes`);
    assert.equal(entry.title, record.title);
    assert.equal(entry.sheetType, 'maze');
    assert.deepEqual(entry.paperSizes, ['letter', 'a4']);
    assert.equal(entry.orientation, 'portrait');
    assert.equal(entry.answerKeyAvailable, true);
    assert.ok(record.summary.trim().length >= 40 && entry.instructions.trim().length >= 80, `${record.slotId} has substantial summary and print directions`);
    assert.ok(record.prompts.length >= 1 && record.prompts.every(prompt => prompt.trim().length > 0), `${record.slotId} has useful on-sheet prompts`);
    assert.ok(record.answers.length >= 1 && record.answers.every(answer => answer.trim().length > 0), `${record.slotId} has a separate answer key`);
    assert.ok(isPaperActivity(record.activity), `${record.slotId} passes the publication shape and route gates`);
    assert.deepEqual(entry.sheetData.activity, record.activity, `${record.slotId} renders the authored maze data without alteration`);
    assert.ok(site.prerenderPaths.includes(`/printables/${record.slug}/`), `${record.slug} has a prerendered canonical detail route`);
    assert.ok(site.indexablePaths.includes(`/printables/${record.slug}/`), `${record.slug} is indexable`);

    const activity = record.activity;
    const entrancePositions = (activity.entrances ?? []).map(entrance => entrance.position);
    const { isOpen } = validateBoard(activity, record.slotId, entrancePositions);
    assert.ok(constrainedRouteExists(activity), `${record.slotId} has a path that satisfies every declared checkpoint, hazard, one-way and key/gate rule`);
    for (const entrance of activity.entrances ?? []) {
      assert.ok(isOpen(entrance.position), `${record.slotId} entrance ${entrance.label} is an open cell`);
      assert.ok(constrainedRouteExists(activity, entrance.position, activity.finish), `${record.slotId} entrance ${entrance.label} reaches the goal`);
    }
    for (let index = 1; index < (activity.checkpoints ?? []).length; index++) {
      const previous = activity.route.findIndex(position => same(position, activity.checkpoints[index - 1].position));
      const current = activity.route.findIndex(position => same(position, activity.checkpoints[index].position));
      assert.ok(previous >= 0 && current > previous, `${record.slotId} answer visits ordered checkpoints in sequence`);
    }
    for (const position of activity.forbidden ?? []) assert.ok(!activity.route.some(routePosition => same(position, routePosition)), `${record.slotId} answer avoids its forbidden cells`);
    for (const arrow of activity.oneWay ?? []) {
      const index = activity.route.findIndex(position => same(position, arrow.from));
      assert.ok(index >= 0 && same(activity.route[index + 1], arrow.to), `${record.slotId} answer follows its one-way arrow`);
    }
    if (activity.keyGate) {
      const keyIndex = activity.route.findIndex(position => same(position, activity.keyGate.key));
      const gateIndex = activity.route.findIndex(position => same(position, activity.keyGate.gate));
      assert.ok(keyIndex >= 0 && gateIndex > keyIndex, `${record.slotId} collects the key before the door`);
    }
    if (activity.topology === 'hex') {
      assert.equal(activity.route.length - 1, 6, `${record.slotId} counts full-edge hex moves, not corner contacts`);
    }
    if (record.slotId === 'P03-03') assert.equal(turnCount(activity.route), 2, 'the few-turn starter route has the advertised two turns');
    if (record.slotId === 'P03-06') assert.equal(turnCount(activity.route), 30, 'the spiral answer has the advertised direction-change count');
    if (activity.companion) {
      const companion = activity.companion;
      const board = { topology: activity.topology, grid: companion.grid, start: companion.start, finish: companion.finish, route: companion.route };
      validateBoard(board, `${record.slotId} companion`);
      assert.ok(constrainedRouteExists({ topology: activity.topology, grid: companion.grid, checkpoints: [], forbidden: [], oneWay: [] }, companion.start, companion.finish, false), `${record.slotId} comparison route is also traversable`);
      assert.equal(companion.route.length - 1, activity.route.length - 1, `${record.slotId} paired paths have equal corridor-move counts`);
      assert.deepEqual(companion.grid.map(row => [...row].reverse().join('')), activity.grid, `${record.slotId} companion board is a horizontal mirror`);
      assert.deepEqual(companion.route.map(([row, column]) => [row, activity.grid[0].length - 1 - column]), activity.route,
        `${record.slotId} solution key mirrors the companion path without rotating its board`);
    }
    const moveCount = activity.route.length - 1;
    if (record.slotId !== 'P03-20') assert.match(record.answers[0], new RegExp(`${moveCount} corridor moves`, 'u'), `${record.slotId} answer move count matches its route`);
    if (activity.coordinates) {
      const coordinates = activity.route.map(([row, column]) => `(${row + 1},${String.fromCharCode(65 + column)})`).join(' → ');
      assert.equal(record.answers[0], `One verified route: ${coordinates}.`, `${record.slotId} answer key lists the exact coordinate trail`);
    }
    assert.doesNotMatch(`${record.summary} ${entry.instructions}`, /unique route|only possible route|exactly one route/iu,
      `${record.slotId} does not claim unverified route uniqueness`);
  }

  const gardenEntry = contentRegistry.find(entry => entry.slug === 'garden-path-maze');
  assert.ok(gardenEntry && gardenEntry.kind === 'printable' && gardenEntry.leafId === 'P03', 'the original Garden Path Maze keeps its URL and P03 assignment');
  assert.equal(gardenPathMazeRows.length, 15);
  assert.ok(gardenPathMazeRows.every(row => row.length === 15), 'P03-01 grid has consistent 15×15 bounds');
  const startCells = [];
  const finishCells = [];
  const gardenGrid = gardenPathMazeRows.map((row, rowIndex) => [...row].map((cell, columnIndex) => {
    if (cell === 'S') startCells.push([rowIndex, columnIndex]);
    if (cell === 'E') finishCells.push([rowIndex, columnIndex]);
    return cell === '#' ? '#' : '.';
  }).join(''));
  assert.equal(startCells.length, 1, 'P03-01 retains one marked start');
  assert.equal(finishCells.length, 1, 'P03-01 retains one marked finish');
  const gardenBoard = { topology: 'square', grid: gardenGrid, start: startCells[0], finish: finishCells[0], route: gardenPathMazeSolutionPath };
  validateBoard(gardenBoard, 'P03-01 Garden Path Mini Maze');
  assert.equal(gardenPathMazeSolutionPath[0].join(','), startCells[0].join(','));
  assert.equal(gardenPathMazeSolutionPath.at(-1).join(','), finishCells[0].join(','));
  assert.ok(gardenEntry.instructions.includes('greenhouse') && gardenEntry.answerKeyAvailable, 'P03-01 keeps its original directions and separate solution key');

  console.log('Maze printables passed: P03-01 reviewed; twenty-nine P03 routes checked for edges, bounds, connectivity, special rules, answer counts and canonical topic/detail routes.');
} finally {
  await server.close();
}
