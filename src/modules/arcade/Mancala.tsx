import { usePassPlayHandoff } from './PassPlayHandoff';
import { useCallback, useEffect, useState } from 'react';
import { mancalaStart, mancalaMove } from './batch-one-engines';
import { useSpatialPuzzleRuntime } from './useSpatialPuzzleRuntime';
export default function Mancala() {
  const handoff = usePassPlayHandoff();
  const [ready,setReady]=useState(false);useEffect(()=>setReady(true),[]);
  const [board, setBoard] = useState(mancalaStart);
  const reset = useCallback(() => { setBoard(mancalaStart()); handoff.setPlayer(1); }, [handoff.setPlayer]);
  const game = useSpatialPuzzleRuntime(board.complete, reset, board.pits[6] === board.pits[13] ? 'draw' : 'win');
  // Mancala has no pause between turns, but its top indicator must follow the side to move and close when the game ends.
  useEffect(() => { if (board.complete) handoff.endTurn(); else handoff.setPlayer(board.turn); }, [board.complete, board.turn, handoff.endTurn, handoff.setPlayer]);
  const result = board.pits[6] === board.pits[13] ? 'Draw' : `Player ${board.pits[6] > board.pits[13] ? 1 : 2} wins`;
  const pit = (i: number) => <button key={i} type="button" className={`mancala-pit${board.last === i ? ' is-last' : ''}`} aria-label={`Player ${i < 6 ? 1 : 2} pit ${i < 6 ? i + 1 : i - 6}, ${board.pits[i]} stones`} disabled={!ready || game.paused || board.complete || !board.pits[i] || (board.turn === 1 ? i > 6 : i < 7)} onClick={() => { if (game.pausedRef.current || handoff.blocked()) return; game.begin(); const next = mancalaMove(board, i); if (!next.complete && next.turn !== board.turn) handoff.request(next.turn); setBoard(next); }}><span className="mancala-stones" aria-hidden="true">{Array.from({length:Math.min(board.pits[i],12)},(_,j)=><i key={j} style={{'--stone':j} as React.CSSProperties}/>)}</span><strong>{board.pits[i]}</strong></button>;
  return <div className="interactive-module game-module arcade-pass-and-play batch-one-game" data-game-state={game.state} data-controls-ready={ready} data-batch-game="mancala">
    <details className="mancala-rules"><summary>Mancala · Kalah — How to play</summary><p>Two players, one device. <span className="mancala-wide-help">Player 1 plays the lower row toward the right store; Player 2 plays the upper row toward the left store.</span><span className="mancala-narrow-help">Player 1 plays down the left column toward the bottom store; Player 2 plays up the right column toward the top store.</span> Tap a pit in your row to sow its stones.</p><p>Skip the opponent’s store. Finish in your store for another turn. Finish in an empty pit on your side to capture its opposite stones, if any. When either row empties, sweep the remaining stones into their owner’s store. Most stones wins.</p></details>
    <p role="status" className="module-live-status">{game.paused ? 'Paused — board unchanged.' : board.complete ? `${result}. Final score ${board.pits[6]}–${board.pits[13]}.` : `Player ${board.turn} to move · ${board.moves} moves${board.captured ? ` · Captured ${board.captured} stones` : ''}`}</p>
    <div className="mancala-table" role="group" aria-label="Mancala board">
      <div className="mancala-store store-two" aria-label={`Player 2 store: ${board.pits[13]}`}><span>P2</span><strong>{board.pits[13]}</strong></div>
      <div className="mancala-row row-two">{[12,11,10,9,8,7].map(pit)}</div>
      <div className="mancala-row row-one">{[0,1,2,3,4,5].map(pit)}</div>
      <div className="mancala-store store-one" aria-label={`Player 1 store: ${board.pits[6]}`}><span>P1</span><strong>{board.pits[6]}</strong></div>
    </div>
    <button className="button button--secondary" disabled={!ready || game.paused} onClick={game.reset}>Restart game</button>
  </div>;
}
