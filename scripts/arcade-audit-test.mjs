import assert from 'node:assert/strict';
import { createServer } from 'vite';
const vite=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true},logLevel:'error'});
try {
  const {createInitialPhase4cState:initial,phase4cTransition:step,neighborIndexes,morrisNeighbors,reversiLegalMoves,allCheckersLegalMoves}=await vite.ssrLoadModule('/src/modules/arcade/phase4c-engines.ts');
  // A real pre-reveal flag must survive first-click mine placement, including its HUD count.
  let mine=initial('minesweeper');mine=step('minesweeper',mine,{type:'flag',index:0}).state;
  const prior=structuredClone(mine);const revealed=step('minesweeper',mine,{type:'reveal',index:40}).state;
  assert.equal(revealed.cells[0].flag,true,'First reveal preserves pre-existing flags');
  assert.equal(revealed.flags,revealed.cells.filter(c=>c.flag).length);
  assert.deepEqual(mine,prior,'Transition must not mutate input');
  // All 81 first-click positions stay safe; flag toggles and every neighboring mine count agree.
  for(let cell=0;cell<81;cell++) {
    const flag=(cell+1)%81;let s=step('minesweeper',initial('minesweeper'),{type:'flag',index:flag}).state;
    s=step('minesweeper',s,{type:'reveal',index:cell}).state;
    assert.equal(s.cells[cell].mine,false);assert.equal(s.cells[flag].flag,true);assert.equal(s.cells[flag].open,false);
    assert.equal(s.cells.filter(c=>c.mine).length,10);
    assert.equal(s.opened,s.cells.filter(c=>c.open&&!c.mine).length);
    s.cells.forEach((c,i)=>{if(!c.mine)assert.equal(c.count,neighborIndexes(Math.floor(i/9),i%9,9,9).filter(j=>s.cells[j].mine).length);});
    s=step('minesweeper',s,{type:'flag',index:flag}).state;assert.equal(s.flags,0);
  }
  // An accepted word removes only its own tiles; a rising row adds six without erasing survivors.
  const rush=initial('word-tile-rush');rush.grid=Array(48).fill('');'ABCDEFSTARRE'.split('').forEach((c,i)=>rush.grid[36+i]=c);rush.path=[42,43,44,45];
  const result=step('word-tile-rush',rush,{type:'submit-word'});
  assert.equal(result.state.score,4);assert.equal(result.state.rowsAdded,1);
  assert.equal(result.state.grid.filter(Boolean).length,14,'Rising row must not overwrite settled surviving letters');
  assert.ok(result.state.grid.slice(30,42).some(Boolean),'Surviving tiles rise above the inserted bottom row');
  const high=initial('word-tile-rush');high.grid=Array(48).fill('A');high.grid.fill('',0,6);'STAR'.split('').forEach((c,i)=>high.grid[42+i]=c);high.path=[42,43,44,45];
  const overflow=step('word-tile-rush',high,{type:'submit-word'});assert.equal(overflow.outcome,'loss');assert.equal(overflow.state.complete,true);assert.ok(overflow.state.grid.slice(0,6).some(Boolean));
  // Flying phase in Morris: three stones can use any empty point even if all adjacent points are blocked.
  const morris=initial('nine-mens-morris');morris.reserve=[0,0];morris.board=Array(24).fill(0);[0,2,21].forEach(i=>morris.board[i]=2);[1,9,14,22,3].forEach(i=>morris.board[i]=1);morris.selected=3;
  const flying=step('nine-mens-morris',morris,{type:'point',index:4});
  assert.equal(flying.state.complete,false,'Three-stone opponent is not blocked while flying remains possible');assert.equal(flying.state.turn,2);
  assert.ok(!morrisNeighbors(0).includes(5));
  let next=step('nine-mens-morris',flying.state,{type:'point',index:0}).state;
  next=step('nine-mens-morris',next,{type:'point',index:5}).state;assert.equal(next.board[0],0);assert.equal(next.board[5],2);
  const blocked=structuredClone(morris);blocked.board[23]=2;
  assert.equal(step('nine-mens-morris',blocked,{type:'point',index:4}).outcome,'win','Four-stone opponent still needs an adjacent destination');
  const crown=initial('checkers');crown.board=Array(64).fill(null);crown.board[17]='r';crown.board[10]='b';crown.board[12]='b';crown.selected=17;
  const crowned=step('checkers',crown,{type:'square',index:3});assert.equal(crowned.state.board[3],'R');assert.equal(crowned.state.turn,'b','English draughts crowning ends the capture turn');assert.equal(crowned.state.forced,-1);
  // Legal game traces exercise terminal detection, turn ownership and card/state conservation.
  let reversi=initial('reversi');let turns=0;
  while(!reversi.complete&&turns<64){const legal=reversiLegalMoves(reversi.board,reversi.turn);assert.ok(legal.length);const before=reversi.board.filter(Boolean).length;reversi=step('reversi',reversi,{type:'cell',index:legal[0]}).state;assert.equal(reversi.board.filter(Boolean).length,before+1);turns++;}assert.equal(reversi.complete,true);
  let checkers=initial('checkers');for(let t=0;t<100&&!checkers.complete;t++){const legal=allCheckersLegalMoves(checkers.board,checkers.turn,checkers.forced);assert.ok(legal.length);const move=legal[t%legal.length];const priorMoves=checkers.moveCount;checkers=step('checkers',checkers,{type:'square',index:move.from}).state;checkers=step('checkers',checkers,{type:'square',index:move.to}).state;assert.equal(checkers.moveCount,priorMoves+1);}
  for(const game of ['klondike','freecell']){const s=initial(game);const cards=[...s.tableau.flat(),...(s.stock||[]),...(s.free||[]).filter(Boolean)];assert.equal(cards.length,52);assert.equal(new Set(cards.map(c=>c.suit+c.rank)).size,52);}
  console.log('Arcade audit: pre-reveal flags/all 81 safe first clicks, mine counts, rising-letter conservation, Morris flying/blocked phases, full Reversi trace, Checkers legal trace and solitaire deck invariants passed.');
}finally{await vite.close();}
