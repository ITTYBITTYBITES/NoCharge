import { useCallback, useReducer, useRef } from 'react';
import { connectedPipes, pipeStart, pipeWon, rotatePipe, pipePaths } from './spatial-puzzle-engines';
import { useSpatialPuzzleRuntime } from './useSpatialPuzzleRuntime';
type State = { level: number; cells: readonly number[]; history: readonly (readonly number[])[] };
type Action = { type: 'level'; level: number } | { type: 'rotate'; index: number } | { type: 'undo' };
const initial = (level: number): State => ({ level, cells: pipeStart(level), history: [] });
function reducer(state: State, action: Action): State {
  if (action.type === 'level') return initial(action.level);
  if (action.type === 'undo') return state.history.length ? { ...state, cells: state.history[state.history.length - 1], history: state.history.slice(0, -1) } : state;
  if (pipeWon(state.cells)) return state;
  return { ...state, cells: state.cells.map((mask, i) => i === action.index ? rotatePipe(mask) : mask), history: [...state.history, state.cells] };
}
const directions = ['north', 'east', 'south', 'west'];
export default function PipeConnect() {
  const [state, dispatch] = useReducer(reducer, 0, initial);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const resetBoard = useCallback(() => dispatch({ type: 'level', level: 0 }), []);
  const solved = pipeWon(state.cells), connected = connectedPipes(state.cells);
  const game = useSpatialPuzzleRuntime(solved, resetBoard, 'win', `level-${state.level + 1}`);
  return <div className="interactive-module game-module spatial-game" data-game-state={game.state} data-spatial-game="pipe">
    <h2>Pipe Connect</h2><p>Rotate tiles clockwise. Connect IN at the upper-left west edge to OUT at the lower-right east edge. Unused tiles may remain disconnected.</p>
    <label>Level <select aria-label="Level" disabled={game.paused} value={state.level} onChange={e => { game.reset(); dispatch({ type: 'level', level: Number(e.target.value) }); }}>{pipePaths.map((_, i) => <option key={i} value={i}>Pipeline {i + 1}</option>)}</select></label>
    <p className="module-live-status" role="status">{game.paused ? 'Paused — return to the game to continue.' : solved ? 'Source connected to outlet. Pipeline solved!' : `Rotations: ${state.history.length} · ${connected.size} tiles connected to IN`}</p>
    <p className="spatial-pipe-ends"><strong>IN → row 1, column 1</strong><strong>row 5, column 5 → OUT</strong></p>
    <div className="spatial-board pipe-board" role="group" aria-label="Rotatable pipe tiles">
      {state.cells.map((mask, i) => <button key={i} ref={node => { refs.current[i] = node; }} disabled={game.paused || solved} className={`spatial-cell pipe-cell${connected.has(i) ? ' is-connected' : ''}`} aria-label={`Row ${Math.floor(i / 5) + 1}, column ${i % 5 + 1}: ${directions.filter((_, d) => mask & (1 << d)).join(' and ')}${connected.has(i) ? ', connected to source' : ''}. Rotate clockwise.`} onClick={() => { if (game.pausedRef.current) return; game.begin(); dispatch({ type: 'rotate', index: i }); }} onKeyDown={e => {
        const step = e.key === 'ArrowUp' ? -5 : e.key === 'ArrowDown' ? 5 : e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
        if (!step) return; e.preventDefault();
        const next = i + step;
        if (next >= 0 && next < 25 && (Math.abs(step) === 5 || Math.floor(next / 5) === Math.floor(i / 5))) refs.current[next]?.focus();
      }}><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="4" />{[[20,0],[40,20],[20,40],[0,20]].map(([x,y], d) => mask & (1 << d) ? <line key={d} x1="20" y1="20" x2={x} y2={y} /> : null)}</svg>{i === 0 || i === 24 ? <small>{i === 0 ? 'IN' : 'OUT'}</small> : null}</button>)}
    </div>
    <div className="spatial-controls"><button className="button button--secondary" disabled={game.paused || !state.history.length} onClick={() => dispatch({ type: 'undo' })}>Undo rotation</button><button className="button button--secondary" disabled={game.paused} onClick={() => { game.reset(); dispatch({ type: 'level', level: state.level }); }}>Restart level</button></div>
  </div>;
}
