import { useCallback, useReducer } from 'react';
import { warehouseLevels, warehouseStart, warehouseStep, warehouseWon, type Direction, type WarehouseState } from './spatial-puzzle-engines';
import { useSpatialPuzzleRuntime } from './useSpatialPuzzleRuntime';
type State = { level: number; board: WarehouseState; history: readonly WarehouseState[] };
type Action = { type: 'move'; direction: Direction } | { type: 'undo' } | { type: 'level'; level: number };
const initial = (level: number): State => ({ level, board: warehouseStart(warehouseLevels[level]), history: [] });
function reducer(state: State, action: Action): State {
  if (action.type === 'level') return initial(action.level);
  if (action.type === 'undo') return state.history.length ? { ...state, board: state.history[state.history.length - 1], history: state.history.slice(0, -1) } : state;
  const board = warehouseStep(warehouseLevels[state.level], state.board, action.direction);
  return board === state.board ? state : { ...state, board, history: [...state.history, state.board] };
}
export default function WarehousePush() {
  const [state, dispatch] = useReducer(reducer, 0, initial);
  const resetBoard = useCallback(() => dispatch({ type: 'level', level: 0 }), []);
  const solved = warehouseWon(warehouseLevels[state.level], state.board);
  const game = useSpatialPuzzleRuntime(solved, resetBoard, 'win', `level-${state.level + 1}`);
  const move = (direction: Direction) => { if (game.pausedRef.current || solved) return; game.begin(); dispatch({ type: 'move', direction }); };
  const keys: Record<string, Direction> = { ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left' };
  return <div className="interactive-module game-module spatial-game" data-game-state={game.state} data-spatial-game="warehouse">
    <h2>Warehouse Push</h2>
    <p>Push every □ crate onto a ◎ goal. You are ●. Crates cannot be pulled. Undo can rescue a blocked crate.</p>
    <label>Level <select aria-label="Level" value={state.level} disabled={game.paused} onChange={e => { game.reset(); dispatch({ type: 'level', level: Number(e.target.value) }); }}>{warehouseLevels.map((_, i) => <option key={i} value={i}>Warehouse {i + 1}</option>)}</select></label>
    <p className="module-live-status" role="status">{game.paused ? 'Paused — return to the game to continue.' : solved ? 'All crates delivered. Warehouse solved!' : `Moves: ${state.board.moves} · Pushes: ${state.board.pushes}`}</p>
    <div className="spatial-board warehouse-board" role="group" aria-label="Warehouse board. Arrow keys move the worker." tabIndex={0} onKeyDown={e => { if (keys[e.key]) { e.preventDefault(); move(keys[e.key]); } }}>
      {[...warehouseLevels[state.level].join('')].map((cell, i) => {
        const crate = state.board.crates.includes(i), player = state.board.player === i, goal = cell === '.';
        return <span key={i} className={`spatial-cell${cell === '#' ? ' is-wall' : ''}${goal ? ' is-goal' : ''}`} aria-label={`Row ${Math.floor(i / 7) + 1}, column ${i % 7 + 1}: ${cell === '#' ? 'wall' : [player ? 'worker' : '', crate ? 'crate' : '', goal ? 'goal' : ''].filter(Boolean).join(', ') || 'floor'}`}>{cell === '#' ? '▧' : player ? '●' : crate ? goal ? '⊞' : '□' : goal ? '◎' : '·'}</span>;
      })}
    </div>
    <div className="spatial-controls" role="group" aria-label="Move worker">{(['up','left','down','right'] as const).map(direction => <button className="button button--secondary" key={direction} disabled={game.paused || solved} onClick={() => move(direction)}>{direction === 'up' ? '↑ Up' : direction === 'down' ? '↓ Down' : direction === 'left' ? '← Left' : '→ Right'}</button>)}</div>
    <div className="spatial-controls"><button className="button button--secondary" disabled={game.paused || !state.history.length} onClick={() => dispatch({ type: 'undo' })}>Undo move</button><button className="button button--secondary" disabled={game.paused} onClick={() => { game.reset(); dispatch({ type: 'level', level: state.level }); }}>Restart level</button></div>
  </div>;
}
