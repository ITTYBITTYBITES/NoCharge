import { useCallback, useEffect, useState } from 'react';
import { edges, loopPuzzles, loopSolved, cellEdges } from './batch-one-engines';
import { useSpatialPuzzleRuntime } from './useSpatialPuzzleRuntime';
export default function Slitherlink() {
  const [ready,setReady]=useState(false);useEffect(()=>setReady(true),[]);
  const [level,setLevel]=useState(0), [marks,setMarks]=useState<number[]>(Array(17).fill(0));
  const reset=useCallback(()=>{setLevel(0);setMarks(Array(17).fill(0));},[]);
  const solved=loopSolved(marks,loopPuzzles[level].clues),game=useSpatialPuzzleRuntime(solved,reset,'win',`level-${level + 1}`);
  return <div className="interactive-module game-module batch-one-game" data-game-state={game.state} data-controls-ready={ready} data-batch-game="slitherlink">
    <h2>Slitherlink · Pocket Loops</h2><p>Join the dots into exactly one closed loop. Each number tells you how many of its four surrounding edges belong to the loop. No branches or separate loops.</p>
    <label>Puzzle <select aria-label="Puzzle" value={level} disabled={!ready || game.paused} onChange={e=>{const n=Number(e.target.value);game.reset();setLevel(n);setMarks(Array(17).fill(0));}}>{loopPuzzles.map((p,i)=><option key={p.name} value={i}>{p.name}</option>)}</select></label>
    <p role="status" className="module-live-status">{game.paused?'Paused — loop unchanged.':solved?'Loop complete! Every clue matches.':`${marks.filter(n=>n===1).length} lines drawn · Tap an edge: blank → line → × → blank.`}</p>
    <div className={`pocket-loop${solved?' is-solved':''}`} role="group" aria-label="Slitherlink edge board">
      {Array.from({length:12},(_,v)=><span key={`dot${v}`} className="loop-dot" style={{left:`${v%4*100/3}%`,top:`${Math.floor(v/4)*50}%`}} aria-hidden="true"/>)}
      {loopPuzzles[level].clues.map((n,c)=><strong key={`clue${c}`} className={`loop-clue${cellEdges(c).filter(i=>marks[i]===1).length>n?' is-over':''}`} style={{left:`${(c%3+.5)*100/3}%`,top:`${(Math.floor(c/3)+.5)*50}%`}}>{n}</strong>)}
      {edges.map(([a,b],i)=>{const h=b-a===1;return <button type="button" key={i} className={`loop-edge ${h?'is-horizontal':'is-vertical'} mark-${marks[i]}`} style={{left:`${((a%4+b%4)/2)*100/3}%`,top:`${((Math.floor(a/4)+Math.floor(b/4))/2)*50}%`}} aria-label={`${h?'Horizontal':'Vertical'} edge ${i+1}, ${marks[i]===1?'line':marks[i]===2?'cross':'blank'}`} disabled={!ready || game.paused||solved} onClick={()=>{if(game.pausedRef.current)return;game.begin();setMarks(s=>s.map((n,j)=>j===i?(n+1)%3:n));}}><span aria-hidden="true">{marks[i]===2?'×':''}</span></button>;})}
    </div>
    <button className="button button--secondary" disabled={!ready || game.paused} onClick={()=>{const n=level;game.reset();setLevel(n);setMarks(Array(17).fill(0));}}>Restart puzzle</button>
  </div>;
}
