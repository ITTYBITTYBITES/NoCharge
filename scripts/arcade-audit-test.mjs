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

  // ---- Klondike / Solitaire logic audit -----------------------------------
  const card=(suit,rank,faceUp=true)=>({suit,rank,faceUp});
  const foundations=()=>({'♠':[],'♥':[],'♦':[],'♣':[]});
  const solitaireState=(patch={})=>({stock:[],waste:[],tableau:Array.from({length:7},()=>[]),foundations:foundations(),drawMode:1,selection:null,moves:0,draws:0,score:0,seed:0x1c10d1e,history:[],deadEnd:false,complete:false,...patch});
  const suits=['♠','♥','♦','♣'];
  const deckCount=state=>{
    const cards=[...state.tableau.flat(),...state.stock,...state.waste].map(c=>`${c.suit}${c.rank}`);
    for(const suit of suits)for(const rank of state.foundations[suit])cards.push(`${suit}${rank}`);
    return cards;
  };
  const conserved=(state,label)=>{
    const cards=deckCount(state);
    assert.equal(cards.length,52,`${label}: all 52 cards remain in play`);
    assert.equal(new Set(cards).size,52,`${label}: no card is duplicated`);
  };
  // The seeded deal: 28 tableau cards (one face-up per column) and a 24-card stock.
  const deal=initial('klondike');
  assert.deepEqual(deal.tableau.map(pile=>pile.length),[1,2,3,4,5,6,7]);
  assert.ok(deal.tableau.every(pile=>pile.filter(card=>card.faceUp).length===1&&pile.at(-1).faceUp));
  assert.ok(deal.stock.every(card=>!card.faceUp));
  conserved(deal,'deal');
  // Draw one: stock down one, waste up one, the new waste card is face up.
  let draw=step('klondike',deal,{type:'draw'});
  assert.equal(draw.state.stock.length,23);assert.equal(draw.state.waste.length,1);
  assert.equal(draw.state.waste[0].faceUp,true);
  // A stock draw is a draw, not a card move: the two counters stay separate.
  assert.equal(draw.state.draws,deal.draws+1);
  assert.equal(draw.state.moves,deal.moves,'drawing never inflates the card-move count');
  assert.equal(draw.state.score,0,'a draw neither scores nor penalises');
  conserved(draw.state,'single draw');
  // Draw three: three cards leave the stock at once and only the top is selectable.
  let drawThree=step('klondike',deal,{type:'draw-mode',value:3}).state;
  drawThree=step('klondike',drawThree,{type:'draw'}).state;
  assert.equal(drawThree.stock.length,21);assert.equal(drawThree.waste.length,3);
  assert.equal(drawThree.drawMode,3);
  // An out-of-range draw mode is refused instead of dealing an arbitrary count.
  assert.equal(step('klondike',drawThree,{type:'draw-mode',value:5}).state.drawMode,3);
  assert.equal(step('klondike',drawThree,{type:'draw-mode',value:0}).state.drawMode,3);
  // Drain the stock, then recycle: the waste flips as a pile, so the first card
  // that was drawn is the first card available again, and nothing is lost.
  let recycle=initial('klondike');const drawn=[];
  for(let i=0;i<24;i++){recycle=step('klondike',recycle,{type:'draw'}).state;drawn.push(`${recycle.waste.at(-1).suit}${recycle.waste.at(-1).rank}`);}
  assert.equal(recycle.stock.length,0);assert.equal(recycle.waste.length,24);
  assert.deepEqual(recycle.waste.map(card=>`${card.suit}${card.rank}`),drawn,'the waste keeps draw order');
  recycle=step('klondike',recycle,{type:'draw'}).state;
  assert.equal(recycle.waste.length,0);assert.equal(recycle.stock.length,24);
  assert.ok(recycle.stock.every(card=>!card.faceUp),'a recycled stock is face down again');
  conserved(recycle,'recycle');
  recycle=step('klondike',recycle,{type:'draw'}).state;
  assert.equal(`${recycle.waste.at(-1).suit}${recycle.waste.at(-1).rank}`,drawn[0],'recycling turns the pile over instead of reordering it');
  // Three full passes keep every card exactly once.
  let passes=initial('klondike');
  for(let action=0;action<200;action+=1){
    const stockEmpty=passes.stock.length===0&&passes.waste.length>0;
    passes=step('klondike',passes,{type:'draw'}).state;
    if(passes.stock.length===0&&passes.waste.length===0)break;
    if(stockEmpty)conserved(passes,'post-recycle');
  }
  conserved(passes,'repeated draws');
  // An empty stock and an empty waste is a no-op, not a lost card.
  const dry=solitaireState();
  assert.deepEqual(step('klondike',dry,{type:'draw'}).state,dry);
  // Tableau rules: descending rank and alternating colour.
  const ontoFour=step('klondike',solitaireState({tableau:[[card('♥',4)],[],[],[],[],[],[card('♠',6)]],selection:{pile:'tableau',index:6,cardIndex:0}}),{type:'move-tableau',column:0});
  assert.equal(ontoFour.state.tableau[0].length,1,'a rank that does not descend by one is refused');
  assert.equal(ontoFour.state.tableau[6].length,1,'a refused move leaves the source pile untouched');
  const wrongColour=step('klondike',solitaireState({tableau:[[card('♥',6)],[],[],[],[],[],[card('♦',5)]],selection:{pile:'tableau',index:6,cardIndex:0}}),{type:'move-tableau',column:0});
  assert.equal(wrongColour.state.tableau[6].length,1,'two red cards cannot stack');
  const run=[card('♠',8),card('♥',7),card('♣',6),card('♥',5)];
  const runMove=step('klondike',solitaireState({tableau:[[card('♣',8)],[],[],[],[],[],run],selection:{pile:'tableau',index:6,cardIndex:1}}),{type:'move-tableau',column:0});
  assert.equal(runMove.state.tableau[0].length,4,'a valid alternating run moves as one unit');
  assert.equal(runMove.state.tableau[6].length,1,'the moved run leaves its bottom card behind');
  const brokenRun=[card('♠',8),card('♥',7),card('♣',4)];
  const broken=step('klondike',solitaireState({tableau:[[card('♥',9)],[],[],[],[],[],brokenRun],selection:{pile:'tableau',index:6,cardIndex:0}}),{type:'move-tableau',column:0});
  assert.equal(broken.state.tableau[0].length,1,'a run with a gap in it never moves');
  assert.equal(broken.state.tableau[6].length,3,'the broken run stays where it is');
  // Empty columns accept a King only.
  const emptyTarget=solitaireState({waste:[card('♥',12,true)],selection:{pile:'waste'}});
  assert.equal(step('klondike',emptyTarget,{type:'move-tableau',column:0}).state.tableau[0].length,0,'only a King starts an empty column');
  const kingTarget=solitaireState({waste:[card('♦',13,true)],selection:{pile:'waste'}});
  assert.equal(step('klondike',kingTarget,{type:'move-tableau',column:0}).state.tableau[0].length,1,'a King starts an empty column');
  // A stack cannot be dropped back on its own column.
  const selfColumn=step('klondike',solitaireState({tableau:[[card('♦',7),card('♠',6)],[],[],[],[],[],[]],selection:{pile:'tableau',index:0,cardIndex:0}}),{type:'move-tableau',column:0});
  assert.match(selfColumn.message,/different tableau column/u);
  assert.equal(selfColumn.state.tableau[0].length,2);
  // A covered card can never be selected and moved as if it were face up.
  const covered=step('klondike',solitaireState({tableau:[[card('♦',9,false)],[],[],[],[],[],[]]}),{type:'select-tableau',column:0,cardIndex:0});
  assert.equal(covered.state.selection,null);
  assert.match(covered.message,/Turn the covered card face up/u);
  // Foundations grow Ace to King in one suit only.
  const ace=step('klondike',solitaireState({waste:[card('♠',1,true)],selection:{pile:'waste'}}),{type:'move-foundation',suit:'♠'});
  assert.deepEqual(ace.state.foundations['♠'],[1]);
  const three=step('klondike',solitaireState({waste:[card('♠',3,true)],selection:{pile:'waste'}}),{type:'move-foundation',suit:'♠'});
  assert.deepEqual(three.state.foundations['♠'],[],'a foundation starts at the Ace');
  const wrongSuit=step('klondike',solitaireState({waste:[card('♠',1,true)],selection:{pile:'waste'}}),{type:'move-foundation',suit:'♥'});
  assert.deepEqual(wrongSuit.state.foundations['♥'],[],'a card belongs on its own suit foundation');
  // A foundation move uncovers the next card, exactly like a tableau move does.
  const uncover=step('klondike',solitaireState({tableau:[[card('♥',9,false),card('♠',1,true)],[],[],[],[],[],[]],selection:{pile:'tableau',index:0,cardIndex:1}}),{type:'move-foundation',suit:'♠'});
  assert.deepEqual(uncover.state.foundations['♠'],[1]);
  assert.equal(uncover.state.tableau[0].length,1);
  assert.equal(uncover.state.tableau[0][0].faceUp,true,'the card under a foundation move turns face up');
  // Tableau moves already uncovered the next card; that behaviour is unchanged.
  const uncoverTableau=step('klondike',solitaireState({tableau:[[card('♥',9,false),card('♠',7,true)],[card('♥',8)],[],[],[],[],[]],selection:{pile:'tableau',index:0,cardIndex:1}}),{type:'move-tableau',column:1});
  assert.equal(uncoverTableau.state.tableau[0][0].faceUp,true);
  // Win: the fourth King completes the last foundation, and only then.
  const nearWin=solitaireState({waste:[card('♠',13,true)],selection:{pile:'waste'},foundations:{'♠':Array.from({length:12},(_,i)=>i+1),'♥':Array.from({length:13},(_,i)=>i+1),'♦':Array.from({length:13},(_,i)=>i+1),'♣':Array.from({length:13},(_,i)=>i+1)}});
  const win=step('klondike',nearWin,{type:'move-foundation',suit:'♠'});
  assert.equal(win.outcome,'win');assert.equal(win.state.complete,true);assert.equal(win.breakpoint,'game-over');
  const notYet=step('klondike',solitaireState({waste:[card('♠',1,true)],selection:{pile:'waste'},foundations:{'♠':[],'♥':Array.from({length:13},(_,i)=>i+1),'♦':Array.from({length:13},(_,i)=>i+1),'♣':Array.from({length:13},(_,i)=>i+1)}}),{type:'move-foundation',suit:'♠'});
  assert.equal(notYet.outcome,undefined,'three complete suits are not a win');
  // Reset clears the whole board: foundations, waste order, selection and moves.
  const dirty=step('klondike',deal,{type:'draw'}).state;
  const reset=initial('klondike');
  assert.deepEqual(Object.fromEntries(suits.map(suit=>[suit,reset.foundations[suit].length])),{'♠':0,'♥':0,'♦':0,'♣':0});
  assert.equal(reset.waste.length,0);assert.equal(reset.selection,null);assert.equal(reset.moves,0);assert.equal(reset.complete,false);
  assert.notEqual(dirty.stock.length,reset.stock.length,'a reset does not continue the previous deal');
  // ---- Solitaire follow-ups: undo, score, auto-finish, dead ends, parity ---
  const engines=await vite.ssrLoadModule('/src/modules/arcade/phase4c-engines.ts');
  const { KLONDIKE_SCORING, klondikeHasMove } = engines;
  // A draw is undoable and undo restores the exact pre-draw board.
  const firstDraw=step('klondike',deal,{type:'draw'});
  assert.equal(firstDraw.state.history.length,1,'a draw records one undo step');
  const undone=step('klondike',firstDraw.state,{type:'undo'});
  assert.deepEqual(undone.state.stock,deal.stock,'undo restores the stock exactly');
  assert.equal(undone.state.waste.length,0,'undo clears the drawn waste card');
  assert.equal(undone.state.draws,deal.draws,'undo restores the draw counter');
  assert.equal(undone.state.history.length,0,'undo consumes its own step');
  assert.deepEqual(step('klondike',deal,{type:'undo'}).state,deal,'undo with no history is a no-op, not a lost board');
  // Scoring table: foundation +10, uncovered card +5, waste-to-tableau +5, recycle -20.
  const scoredAce=step('klondike',solitaireState({waste:[card('♠',1,true)],selection:{pile:'waste'}}),{type:'move-foundation',suit:'♠'});
  assert.equal(scoredAce.state.score,KLONDIKE_SCORING.toFoundation);
  assert.equal(scoredAce.state.moves,1,'a foundation move counts as one card move');
  assert.equal(scoredAce.state.draws,0,'a foundation move is not a draw');
  const uncoverScore=step('klondike',solitaireState({tableau:[[card('♥',9,false),card('♠',1,true)],[],[],[],[],[],[]],selection:{pile:'tableau',index:0,cardIndex:1}}),{type:'move-foundation',suit:'♠'});
  assert.equal(uncoverScore.state.score,KLONDIKE_SCORING.toFoundation+KLONDIKE_SCORING.uncoverCard,'uncovering a card scores once');
  const wasteStack=step('klondike',solitaireState({tableau:[[card('♥',6)],[],[],[],[],[],[]],waste:[card('♠',5,true)],selection:{pile:'waste'}}),{type:'move-tableau',column:0});
  assert.equal(wasteStack.state.score,KLONDIKE_SCORING.wasteToTableau);
  const recycled=step('klondike',solitaireState({waste:[card('♠',5,true),card('♥',7,true)],score:0}),{type:'draw'});
  assert.equal(recycled.state.score,KLONDIKE_SCORING.recycle,'recycling costs exactly one documented penalty');
  assert.equal(recycled.state.draws,1,'recycling counts as a stock draw');
  // Tap-twice / double-click parity: the same card reaches a foundation without a selection step.
  const tapTwice=step('klondike',solitaireState({tableau:[[card('♠',1,true)],[],[],[],[],[],[]]}),{type:'to-foundation',column:0,cardIndex:0});
  assert.deepEqual(tapTwice.state.foundations['♠'],[1]);
  assert.equal(tapTwice.state.moves,1);
  const tapCovered=step('klondike',solitaireState({tableau:[[card('♠',1,true),card('♥',2,true)],[],[],[],[],[],[]]}),{type:'to-foundation',column:0,cardIndex:0});
  assert.equal(tapCovered.state.foundations['♠'].length,0,'only the exposed top card can be double-tapped to a foundation');
  assert.match(tapCovered.message,/exposed top card/u);
  const legacySelect=step('klondike',solitaireState({tableau:[[card('♠',1,true)],[],[],[],[],[],[]]}),{type:'select',source:{pile:'tableau',index:0,cardIndex:0}});
  assert.deepEqual(legacySelect.state.selection,{pile:'tableau',index:0,cardIndex:0},'the legacy select action still selects a tableau card');
  // Auto-finish only runs on a fully exposed board and then wins.
  const early=step('klondike',solitaireState({stock:[card('♠',2,false)],tableau:[[card('♥',2,true)],[],[],[],[],[],[]]}),{type:'auto-finish'});
  assert.match(early.message,/every tableau card face up/u);
  assert.equal(early.outcome,undefined,'auto-finish refuses an unfinished board without ending the game');
  const readyFoundations={'♠':Array.from({length:12},(_,i)=>i+1),'♥':Array.from({length:13},(_,i)=>i+1),'♦':Array.from({length:13},(_,i)=>i+1),'♣':Array.from({length:13},(_,i)=>i+1)};
  const finish=step('klondike',solitaireState({foundations:readyFoundations,tableau:[[card('♠',13,true)],[],[],[],[],[],[]]}),{type:'auto-finish'});
  assert.equal(finish.outcome,'win','auto-finish completes the last foundation');
  assert.equal(finish.state.complete,true);
  assert.deepEqual(finish.state.foundations['♠'].slice(-1),[13]);
  assert.equal(finish.state.score,KLONDIKE_SCORING.toFoundation,'auto-finish scores each placed card once');
  // Dead-end detection: a frozen board is flagged, and a playable one is not.
  const frozen=solitaireState({tableau:[[card('♠',5,true)],[card('♦',5,true)],[],[],[],[],[]]});
  assert.equal(klondikeHasMove(frozen),false,'two exposed cards that stack nowhere are a dead end');
  const frozenMove=step('klondike',solitaireState({tableau:[[card('♦',9,true)],[card('♠',5,true)],[card('♠',10,true)],[],[],[],[]],selection:{pile:'tableau',index:0,cardIndex:0}}),{type:'move-tableau',column:2});
  assert.equal(frozenMove.state.tableau[2].length,2,'the last legal move lands before the board freezes');
  assert.equal(frozenMove.state.deadEnd,true,'the last legal move flags the finished board as a dead end');
  assert.match(frozenMove.message,/No legal move remains/u);
  const liveMove=step('klondike',solitaireState({tableau:[[card('♦',9,true)],[card('♠',2,true)],[card('♠',10,true)],[],[],[],[]],foundations:{'♠':[1],'♥':[],'♦':[],'♣':[]},selection:{pile:'tableau',index:0,cardIndex:0}}),{type:'move-tableau',column:2});
  assert.equal(liveMove.state.tableau[2].length,2,'a legal stacked move lands on the target column');
  assert.equal(liveMove.state.deadEnd,false,'a board with a foundation move left is not a dead end');
  assert.equal(klondikeHasMove(initial('klondike')),true,'the seeded deal always has a legal first move');
  // New deal reshuffles the same 52 cards and clears every counter and undo step.
  const redeal=step('klondike',{...step('klondike',deal,{type:'draw'}).state,selection:{pile:'waste'}},{type:'new-deal'});
  assert.notEqual(redeal.state.seed,deal.seed,'a new deal draws a different seed');
  assert.equal(redeal.state.history.length,0,'a new deal clears the undo stack');
  assert.equal(redeal.state.draws,0);assert.equal(redeal.state.moves,0);assert.equal(redeal.state.score,0);
  assert.equal(redeal.state.selection,null);assert.equal(redeal.state.waste.length,0);assert.equal(redeal.state.stock.length,24);
  conserved(redeal.state,'new deal');
  assert.notDeepEqual(redeal.state.tableau.map(pile=>pile.map(c=>`${c.suit}${c.rank}`)),deal.tableau.map(pile=>pile.map(c=>`${c.suit}${c.rank}`)),'a new deal is not the shipped layout');
  // Undo is bounded so a long session cannot grow memory without limit.
  let deep=initial('klondike');
  for(let turn=0;turn<120;turn+=1)deep=step('klondike',deep,{type:'draw'}).state;
  assert.ok(deep.history.length<=60,`the undo stack is capped (${deep.history.length})`);
  conserved(deep,'long session');
  console.log('Arcade audit: pre-reveal flags/all 81 safe first clicks, mine counts, rising-letter conservation, Morris flying/blocked phases, full Reversi trace, Checkers legal trace, solitaire deck invariants, the Klondike draw/recycle, move-validation, uncover, foundation and win rules, plus the follow-up undo, scoring, tap-to-foundation, auto-finish, dead-end and new-deal state machine passed.');
}finally{await vite.close();}
