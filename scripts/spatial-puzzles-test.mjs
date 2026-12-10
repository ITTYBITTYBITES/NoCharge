import assert from 'node:assert/strict';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
 const e = await vite.ssrLoadModule('/src/modules/arcade/spatial-puzzle-engines.ts');
 for (const [number, level] of e.warehouseLevels.entries()) {
  const start = e.warehouseStart(level);
  assert.equal(start.crates.length, level.join('').split('.').length - 1);
  const key = s => `${s.player}:${[...s.crates].sort((a,b)=>a-b)}`;
  const seen = new Set([key(start)]), queue = [{ state: start, solution: [] }];
  let solution;
  for(let i=0;i<queue.length && i<100000;i++) {
   const { state, solution: path } = queue[i];
   if(e.warehouseWon(level,state)) { solution=path;break; }
   for(const direction of ['up','right','down','left']) {
    const next=e.warehouseStep(level,state,direction), id=key(next);
    if(next!==state&&!seen.has(id)){seen.add(id);queue.push({state:next,solution:[...path,direction]});}
   }
  }
  assert.ok(solution, `Warehouse ${number+1} must be solvable`);
  let state=start;
  for(const move of solution) state=e.warehouseStep(level,state,move);
  assert.ok(e.warehouseWon(level,state));
  assert.equal(state.moves,solution.length);
  assert.equal(e.warehouseStep(level,state,'down'),state,'Completed board rejects moves');
  console.log(`Warehouse ${number+1}: verified ${solution.length}-step route: ${solution.join(',')}`);
 }
 const blocked=['#####','#@$##','# . #','#####'];
 const start=e.warehouseStart(blocked);
 assert.equal(e.warehouseStep(blocked,start,'right'),start,'Cannot push into wall');
 assert.equal(e.warehouseStep(blocked,start,'up'),start,'Cannot walk through wall');
 const double=['######','#@$$.#','#  . #','######'];
 const two=e.warehouseStart(double);
 assert.equal(e.warehouseStep(double,two,'right'),two,'Cannot push two crates');
 for(let level=0;level<e.pipePaths.length;level++) {
  const solved=e.pipeSolution(level), initial=e.pipeStart(level);
  assert.ok(e.pipeWon(solved));assert.ok(!e.pipeWon(initial));
  const restored=initial.map((mask,i)=>{let turns=0;while(mask!==solved[i]&&turns++<4)mask=e.rotatePipe(mask);assert.equal(mask,solved[i]);return mask;});
  assert.ok(e.pipeWon(restored));
  const closed=[...solved];closed[0]=6;assert.ok(!e.pipeWon(closed),'Source must face west');
  const exit=[...solved];exit[24]=9;assert.ok(!e.pipeWon(exit),'Outlet must face east');
  for(const mask of solved){assert.equal([...mask.toString(2)].filter(v=>v==='1').length,2);let m=mask;for(let n=0;n<4;n++)m=e.rotatePipe(m);assert.equal(m,mask);}
 }
 console.log('Spatial puzzle engine checks passed: five solvable warehouses, five solvable pipelines, blocked moves, win gates and reversible rotations.');
} finally { await vite.close(); }
