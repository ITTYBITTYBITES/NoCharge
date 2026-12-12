import assert from 'node:assert/strict';
import {createServer} from 'vite';
const loader=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true},logLevel:'error'});
try {
 const e=await loader.ssrLoadModule('/src/modules/arcade/batch-one-engines.ts');
 const initial=e.mancalaStart();
 assert.equal(initial.pits.reduce((a,b)=>a+b),48);
 for(const invalid of [-1,6,7,13,14,1.2])assert.equal(e.mancalaMove(initial,invalid),initial);
 const extra=e.mancalaMove(initial,2);assert.equal(extra.turn,1);assert.equal(extra.pits[6],1);assert.deepEqual(initial,e.mancalaStart());
 const handoff=e.mancalaMove(initial,0);assert.equal(handoff.turn,2);
 let capture={...initial,pits:[1,0,1,0,0,0,0,1,1,1,1,5,0,0]};capture=e.mancalaMove(capture,0);assert.equal(capture.captured,6);assert.equal(capture.pits[6],6);assert.equal(capture.pits[11],0);
 let sweep={...initial,pits:[0,0,0,0,0,1,20,1,2,3,4,5,6,6]};sweep=e.mancalaMove(sweep,5);assert.equal(sweep.complete,true);assert.equal(sweep.pits[6],21);assert.equal(sweep.pits[13],27);assert.equal(e.mancalaMove(sweep,7),sweep);
 // Independent reference, using each player's oriented sowing route instead of index skipping.
 function reference(s,pit){const p=[...s.pits],route=s.turn===1?[0,1,2,3,4,5,6,7,8,9,10,11,12]:[7,8,9,10,11,12,13,0,1,2,3,4,5],store=s.turn===1?6:13;let k=route.indexOf(pit),n=p[pit];p[pit]=0;while(n--){k=(k+1)%13;p[route[k]]++;}const last=route[k];if((s.turn===1?last<6:last>6&&last<13)&&p[last]===1&&p[12-last]){p[store]+=p[last]+p[12-last];p[last]=p[12-last]=0;}const done=p.slice(0,6).every(n=>!n)||p.slice(7,13).every(n=>!n);if(done){for(let i=0;i<6;i++){p[6]+=p[i];p[i]=0;p[13]+=p[i+7];p[i+7]=0;}}return{pits:p,complete:done,turn:last===store?s.turn:3-s.turn};}
 for(let seed=1;seed<=100;seed++){let s=e.mancalaStart(),rng=seed;for(let t=0;t<1000&&!s.complete;t++){const legal=s.pits.map((n,i)=>n&&(s.turn===1?i<6:i>6&&i<13)?i:-1).filter(i=>i>=0);rng=(Math.imul(rng,1664525)+1013904223)>>>0;const pit=legal[rng%legal.length],expected=reference(s,pit),before=structuredClone(s),next=e.mancalaMove(s,pit);assert.deepEqual(s,before);assert.deepEqual(next.pits,expected.pits);assert.equal(next.turn,expected.turn);assert.equal(next.complete,expected.complete);assert.equal(next.pits.reduce((a,b)=>a+b),48);s=next;}assert.equal(s.complete,true);}
 // Independent exhaustive solver: every edge subset; separate adjacency walk and clue counting.
 for(const puzzle of e.loopPuzzles){let count=0;for(let mask=1;mask<2**17;mask++){const marks=Array.from({length:17},(_,i)=>(mask>>i)&1);if(!puzzle.clues.every((n,c)=>e.cellEdges(c).reduce((sum,i)=>sum+marks[i],0)===n))continue;const adj=Array.from({length:12},()=>[]);e.edges.forEach(([a,b],i)=>{if(marks[i]){adj[a].push(b);adj[b].push(a);}});const used=adj.map((ns,i)=>ns.length?i:-1).filter(i=>i>=0);if(used.some(i=>adj[i].length!==2))continue;const seen=new Set(),todo=[used[0]];while(todo.length){const v=todo.pop();if(seen.has(v))continue;seen.add(v);todo.push(...adj[v]);}if(seen.size===used.length){count++;assert.equal(e.loopSolved(marks,puzzle.clues),true);assert.equal(e.loopSolved(marks.map(n=>n?1:2),puzzle.clues),true);}}assert.equal(count,1,`${puzzle.name}: unique solution`);}
 assert.equal(e.singleLoop(Array(17).fill(0)),false);assert.equal(e.singleLoop(Array(17).fill(1)),false);
 console.log('Batch one: 100 complete Mancala reference traces, extra turns/capture/sweep/immutability/conservation and exhaustive unique solutions for three Slitherlink puzzles passed.');
}finally{await loader.close();}
