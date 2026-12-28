import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
const records = JSON.parse(readFileSync('src/content/empty-category-printables.json', 'utf8'));
const plan = JSON.parse(readFileSync('docs/printables/production-plan.json', 'utf8'));
const permutations = xs => xs.length ? xs.flatMap((x, i) => permutations(xs.filter((_, j) => j !== i)).map(rest => [x, ...rest])) : [[]];
const product = (options, visit, partial = []) => {
  if (partial.length === options.length) return visit(partial);
  for (const x of options[partial.length]) product(options, visit, [...partial, x]);
};
const key = e => e.map(p => p.join(',')).sort().join('|');
function oneLoop(edges) {
  if (!edges.length) return false;
  const adj = new Map();
  for (const [a, b] of edges) { const x = a.join(','), y = b.join(','); adj.set(x, [...adj.get(x) || [], y]); adj.set(y, [...adj.get(y) || [], x]); }
  if ([...adj.values()].some(v => v.length !== 2)) return false;
  const seen = new Set(), todo = [adj.keys().next().value];
  while (todo.length) { const p = todo.pop(); if (seen.has(p)) continue; seen.add(p); todo.push(...adj.get(p)); }
  return seen.size === adj.size;
}
let solved = 0;
for (const r of records) {
  const a = r.activity, v = r.verification;
  if (['kakuro', 'futoshiki', 'binary', 'number-path'].includes(a?.type)) {
    const solutions = [];
    if (a.type === 'kakuro') {
      const runs=[]; const extend=prefix=>{ if(prefix.length===a.down.length){runs.push(prefix);return;} for(let digit=1;digit<=9;digit++)if(!prefix.includes(digit))extend([...prefix,digit]); };extend([]);
      const rows = a.across.map(sum => runs.filter(p => p.reduce((x,y) => x+y, 0) === sum));
      product(rows, grid => { if (a.down.every((sum, c) => grid.reduce((s, row) => s + row[c], 0) === sum && new Set(grid.map(row => row[c])).size === grid.length)) solutions.push(grid); });
    } else if (a.type === 'futoshiki') {
      const rows = a.grid.map(row => permutations([1,2,3,4]).filter(p => row.every((s,c) => !s || +s === p[c])));
      product(rows, grid => { if (grid[0].every((_,c) => new Set(grid.map(row => row[c])).size === 4) && a.inequalities.every(e => (grid[e.a[0]][e.a[1]] < grid[e.b[0]][e.b[1]]) === (e.sign === '<'))) solutions.push(grid); });
    } else if (a.type === 'binary') {
      const lineOK = line => line.reduce((x,y)=>x+y,0) === 2 && !line.some((x,i) => i < 2 && x === line[i+1] && x === line[i+2]);
      const lines = Array.from({length:16}, (_, mask) => Array.from({length:4}, (_, bit) => mask >> bit & 1)).filter(lineOK);
      product(a.grid.map(row => lines.filter(l => row.every((x,c) => x === '' || +x === l[c]))), grid => {
        const cols = grid[0].map((_,c) => grid.map(row => row[c]));
        if (cols.every(lineOK) && new Set(grid.map(row=>row.join(''))).size === 4 && new Set(cols.map(col=>col.join(''))).size === 4) solutions.push(grid);
      });
    } else {
      const n = a.grid.length, anchors = new Map(a.grid.flatMap((row,r) => row.flatMap((x,c) => x ? [[+x, r*n+c]] : [])));
      const visit = (path) => {
        if (path.length === n*n) { const grid = Array.from({length:n},()=>Array(n).fill(0));path.forEach((p,i)=>grid[Math.floor(p/n)][p%n]=i+1); solutions.push(grid);return; }
        const cell = path.at(-1), row = Math.floor(cell/n), col = cell%n;
        for (const [r,c] of [[row-1,col],[row+1,col],[row,col-1],[row,col+1]]) {
          const next = r*n+c, number = path.length+1;
          if (r<0||c<0||r>=n||c>=n||path.includes(next)||anchors.has(number)&&anchors.get(number)!==next||[...anchors].some(([value, pos])=>value!==number&&pos===next))continue;
          visit([...path,next]);
        }
      };
      assert.ok(anchors.has(1));visit([anchors.get(1)]);
    }
    assert.equal(solutions.length, 1, `${r.slug}: unique finite solution`);
    assert.deepEqual(solutions[0], v.solution, `${r.slug}: reference solution`);
    assert.deepEqual(r.answers, v.solution.map((row,i)=>`Row ${i+1}: ${row.join(' · ')}`));
    solved++;
  }
  if (a?.type === 'bridges') {
    const islands = a.islands, edges = [];
    for (let i=0;i<islands.length;i++)for(let j=i+1;j<islands.length;j++) {
      const x=islands[i], y=islands[j];
      if (x.x!==y.x&&x.y!==y.y)continue;
      if(islands.some((p,k)=>k!==i&&k!==j&&(x.x===y.x?p.x===x.x&&p.y>Math.min(x.y,y.y)&&p.y<Math.max(x.y,y.y):p.y===x.y&&p.x>Math.min(x.x,y.x)&&p.x<Math.max(x.x,y.x))))continue;
      edges.push([i,j]);
    }
    const solutions=[];
    product(edges.map(()=>[0,1,2]), weights=>{
      if(islands.some((p,i)=>edges.reduce((s,[x,y],e)=>s+((x===i||y===i)?weights[e]:0),0)!==p.degree))return;
      const used=edges.flatMap(([x,y],i)=>weights[i]?[[x,y,weights[i]]]:[]);
      for(const [x,y]of used)for(const [u,w]of used) {
        const p=islands[x],q=islands[y],s=islands[u],t=islands[w];
        if(p.y===q.y&&s.x===t.x&&s.x>Math.min(p.x,q.x)&&s.x<Math.max(p.x,q.x)&&p.y>Math.min(s.y,t.y)&&p.y<Math.max(s.y,t.y))return;
      }
      const seen=new Set(),todo=[0];while(todo.length){const x=todo.pop();if(seen.has(x))continue;seen.add(x);used.forEach(([u,w])=>{if(u===x)todo.push(w);if(w===x)todo.push(u);});}
      if(seen.size===islands.length)solutions.push(used);
    });
    assert.equal(solutions.length,1,`${r.slug}: unique connected noncrossing network`);
    assert.deepEqual(solutions[0],v.edges);
    assert.equal(r.answers.length,v.edges.length);solved++;
  }
  if (a?.type === 'loop') {
    const solutions=[];
    // A simple grid loop is the boundary of the cells inside it. Exhaust all 511 nonempty interiors.
    for(let mask=1;mask<512;mask++) {
      const map=new Map();
      for(let row=0;row<3;row++)for(let col=0;col<3;col++)if(mask>>(row*3+col)&1)for(const e of [[[row,col],[row,col+1]],[[row,col],[row+1,col]],[[row+1,col],[row+1,col+1]],[[row,col+1],[row+1,col+1]]]){const k=key(e);if(map.has(k))map.delete(k);else map.set(k,e);}
      const edges=[...map.values()];if(!oneLoop(edges))continue;
      if(a.clues.every((line,row)=>line.every((clue,col)=>clue===null||[[[row,col],[row,col+1]],[[row,col],[row+1,col]],[[row+1,col],[row+1,col+1]],[[row,col+1],[row+1,col+1]]].filter(e=>map.has(key(e))).length===clue)))solutions.push(edges.map(key).sort());
    }
    assert.equal(solutions.length,1,`${r.slug}: unique simple loop`);
    assert.deepEqual(solutions[0],v.edges.map(key).sort());assert.equal(r.answers.length,v.edges.length);solved++;
  }
  if(a?.type==='crossword') {
    const grid=v.solution, seen=new Set();
    const queue=[];grid.forEach((row,i)=>row.forEach((x,j)=>{if(x!=='#'&&!queue.length)queue.push([i,j]);}));
    while(queue.length){const [x,y]=queue.pop(),k=`${x},${y}`;if(seen.has(k)||!grid[x]?.[y]||grid[x][y]==='#')continue;seen.add(k);queue.push([x-1,y],[x+1,y],[x,y-1],[x,y+1]);}
    assert.equal(seen.size,grid.flat().filter(x=>x!=='#').length,`${r.slug}: connected crossword`);
    let runs=0;
    for(let row=0;row<grid.length;row++)for(let col=0;col<grid[0].length;col++)for(const [dr,dc,direction]of [[0,1,'Across'],[1,0,'Down']]) {
      if(grid[row][col]==='#'||grid[row-dr]?.[col-dc]&&grid[row-dr][col-dc]!=='#'||!grid[row+dr]?.[col+dc]||grid[row+dr][col+dc]==='#')continue;
      let word='',x=row,y=col;while(grid[x]?.[y]&&grid[x][y]!=='#'){word+=grid[x][y];x+=dr;y+=dc;}
      const clue=a.clues.find(c=>c.row===row&&c.column===col&&c.direction===direction);assert.ok(clue,`${r.slug}: every run clued`);assert.equal(clue.answer,word);assert.ok(r.answers.includes(`${clue.number} ${direction}: ${word}`));runs++;
    }
    assert.equal(runs,a.clues.length);
    grid.forEach((row,i)=>row.forEach((cell,j)=>assert.equal(a.grid[i][j],cell==='#'?'#':'')));
  }
  if(v?.chain)for(let i=1;i<v.chain.length;i++){assert.equal([...v.chain[i]].filter((ch,j)=>ch!==v.chain[i-1][j]).length,1);assert.equal(v.chain[i].length,3);}
  if(v?.scrambles)for(const {scramble,answer}of v.scrambles)assert.equal([...scramble].sort().join(''),[...answer].sort().join(''));
  if(a?.type==='round-robin') {
    const pairs=a.rounds.flat().map(p=>[...p].sort().join('|'));assert.equal(new Set(pairs).size,a.participants.length*(a.participants.length-1)/2);
    for(const round of a.rounds)assert.equal(new Set(round.flat()).size,round.flat().length);
  }
  if(v?.decoded)assert.equal(v.message.map(s=>v.code[s]).join(''),v.decoded);
  if(v?.blocked) {
    const paths=[[v.start]];let won=false;
    while(paths.length){const path=paths.pop(),[r,c]=path.at(-1);if(r===v.goal[0]&&c===v.goal[1]){won=true;break;}if(path.length-1===v.maxTurns*v.maxStepsPerTurn)continue;for(const [x,y]of [[r-1,c],[r+1,c],[r,c-1],[r,c+1]])if(x>=0&&y>=0&&x<5&&y<5&&!v.blocked.some(p=>p[0]===x&&p[1]===y)&&!path.some(p=>p[0]===x&&p[1]===y))paths.push([...path,[x,y]]);}
    assert.ok(won,'Cooperative route can be completed within the turn budget');
  }
}
// Kakuro, futoshiki and binary sheets moved to the Prompt 4 batch; scripts/p01-p05-p06-p07-batch-test.mjs re-solves them.
assert.equal(solved,6,'All six numeric/graph puzzle instances independently solved');
const vite=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true},logLevel:'error'});
try {
  const {emptyCategoryPrintables}=await vite.ssrLoadModule('/src/content/empty-category-printables.ts');
  const {getAvailablePrintableTopics,getPublishedPrintableTopics}=await vite.ssrLoadModule('/src/content/printableTopics.ts');
  const {validateContentRegistry}=await vite.ssrLoadModule('/src/content/registry.ts');
  const {PRINTABLE_LAYOUT_VARIANTS}=await vite.ssrLoadModule('/src/content/schemas.ts');
  assert.ok(records.length>0,'the empty-category batch contains published worksheet records');
  assert.equal(emptyCategoryPrintables.length,records.length,'every authored record is registered');
  assert.equal(new Set(records.map(r=>r.slug)).size,records.length,'authored worksheet slugs are unique');
  assert.equal(new Set(records.map(r=>r.summary)).size,records.length,'authored worksheet summaries are unique');
  // Daily planners (O01) and event planners (O09): one authored method, one
  // layout variant and one grid per sheet, with no shared boilerplate lead and
  // no prompt that merely restates the instruction block.
  const planners=records.filter(r=>r.leafId==='O01'||r.leafId==='O09');
  assert.equal(planners.length,40,'the planner leaves carry forty authored sheets');
  assert.equal(new Set(planners.map(r=>r.instructions)).size,40,'no two planner sheets share an instruction block');
  assert.ok(planners.every(r=>!/use pencil so this sheet can change/iu.test(r.instructions)),'the shared pencil lead is gone');
  assert.ok(planners.every(r=>r.prompts.length===2&&r.prompts.every(p=>!r.instructions.includes(p))),'planner prompts add a step instead of restating the instructions');
  assert.ok(planners.every(r=>r.layout&&PRINTABLE_LAYOUT_VARIANTS.includes(r.layout)),'every planner sheet declares a registered layout variant');
  assert.ok(new Set(planners.map(r=>r.layout)).size>=4,'the planner leaves spread across several layout variants');
  assert.equal(new Set(planners.map(r=>JSON.stringify(r.activity.sections))).size,40,'no two planner sheets render the same grid');
  assert.ok(planners.every(r=>r.activity.type==='form'&&r.activity.sections.length>=2),'every planner sheet keeps at least two authored grids');
  assert.ok(planners.every(r=>r.activity.sections.every(s=>s.columns.length>=2&&s.rows>=1&&(!s.labels||s.labels.length===s.rows))),'planner grids keep label columns aligned with their rows');
  const columnSets=planners.flatMap(r=>r.activity.sections.map(s=>s.columns.join('|')));
  assert.ok(new Set(columnSets).size>=30,'planner grids use job-specific columns rather than one shared set');
  const recordLeafIds=new Set(records.map(r=>r.leafId));
  assert.ok(recordLeafIds.size>0,'authored worksheets cover planned topic leaves');
  const expandedLeafCounts={O01:20,O09:20,T08:8,T10:8};
for(const id of recordLeafIds)assert.equal(records.filter(r=>r.leafId===id).length,expandedLeafCounts[id]??2,`${id} has its planned starter activities (daily and event planners carry the full 20-slot run)`);
  assert.equal(getAvailablePrintableTopics().length,plan.categories.length,'every planned leaf is available as a printable topic');
  assert.equal(getPublishedPrintableTopics().length,plan.categories.length,'every planned leaf has a published printable topic');
  for(const r of records) {
    const category=plan.categories.find(c=>c.id===r.leafId);assert.equal(category.teacherFocused,false);
    assert.ok(category.activities.some(a=>a.slug===r.slug&&a.status==='implemented'));
    const entry=emptyCategoryPrintables.find(e=>e.slug===r.slug);assert.equal(entry.answerKeyAvailable,Boolean(r.answers?.length));
    assert.deepEqual(entry.sheetData.activity,r.activity);assert.deepEqual(entry.sheetData.prompts,r.prompts);
    assert.equal(entry.sheetData.layout,r.layout,'the authored layout variant reaches the registered sheet');
    const html=readFileSync(`dist/printables/${r.slug}/index.html`,'utf8');assert.ok(html.includes(`https://nocharge.net/printables/${r.slug}/`));
    assert.ok(html.includes('printable-worksheet'));if(r.answers)assert.ok(html.includes('hidden="" class="printable-answer-key"'));
    if(r.activity){const invalid={...entry,sheetData:{...entry.sheetData,activity:{type:'not-a-layout'}}};assert.ok(validateContentRegistry([invalid]).some(i=>i.message.includes('paper activity')));}
  }
  console.log(`Empty-category release: ${records.length} authored sheets across ${recordLeafIds.size} leaves; ${solved} independently solved numeric/graph puzzles, crossword runs/crossings, ladders, scrambles, schedules, route feasibility, keys, layouts and SSR passed.`);
}finally{await vite.close();}
