import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { useArcadeGameRuntime } from './ArcadeRuntimeProvider';
import { useLocalArcadeAudio } from './useLocalArcadeAudio';
import { readSliceRecords, updateSliceRecords } from './game-storage';

const SIDE = 4;
const INITIAL_SEED = 0x2048cafe;
export type Direction = 'up' | 'down' | 'left' | 'right';
type MoveResult = { board: number[]; gained: number; changed: boolean };
type BreakEvent = { outcome: 'loss'; round: number };

export function startingBoard(): number[] {
  const board = Array.from({ length: SIDE * SIDE }, () => 0);
  board[5] = 2;
  board[10] = 2;
  return board;
}

function collapseLine(line: number[]): { values: number[]; gained: number } {
  const tiles = line.filter((tile) => tile > 0);
  const merged: number[] = [];
  let gained = 0;
  for (let index = 0; index < tiles.length; index += 1) {
    if (tiles[index] === tiles[index + 1]) {
      const value = tiles[index]! * 2;
      merged.push(value);
      gained += value;
      index += 1;
    } else {
      merged.push(tiles[index]!);
    }
  }
  return { values: [...merged, ...Array.from({ length: SIDE - merged.length }, () => 0)], gained };
}

export function moveBoard(board: number[], direction: Direction): MoveResult {
  const next = [...board];
  let gained = 0;
  for (let line = 0; line < SIDE; line += 1) {
    let indexes = direction === 'left' || direction === 'right'
      ? Array.from({ length: SIDE }, (_, position) => line * SIDE + position)
      : Array.from({ length: SIDE }, (_, position) => position * SIDE + line);
    if (direction === 'right' || direction === 'down') indexes = [...indexes].reverse();
    const collapsed = collapseLine(indexes.map((index) => board[index]!));
    gained += collapsed.gained;
    indexes.forEach((index, position) => { next[index] = collapsed.values[position]!; });
  }
  return { board: next, gained, changed: next.some((tile, index) => tile !== board[index]) };
}

function nextRandom(seed: number): number {
  return (Math.imul(seed, 1664525) + 1013904223) >>> 0;
}

export function addTile(board: number[], randomState: number): { board: number[]; randomState: number } {
  const empty = board.flatMap((value, index) => value === 0 ? [index] : []);
  if (empty.length === 0) return { board, randomState };
  let seed = nextRandom(randomState);
  const position = empty[seed % empty.length]!;
  seed = nextRandom(seed);
  const next = [...board];
  next[position] = seed % 10 === 0 ? 4 : 2;
  return { board: next, randomState: seed };
}

export function hasLegalMove(board: number[]): boolean {
  if (board.some((tile) => tile === 0)) return true;
  for (let row = 0; row < SIDE; row += 1) {
    for (let column = 0; column < SIDE; column += 1) {
      const index = row * SIDE + column;
      if (column < SIDE - 1 && board[index] === board[index + 1]) return true;
      if (row < SIDE - 1 && board[index] === board[index + SIDE]) return true;
    }
  }
  return false;
}

export function directionForSwipe(dx: number, dy: number): Direction | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return null;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
}

function directionForKey(key: string): Direction | null {
  const normalized = key.toLowerCase();
  if (normalized === 'arrowup' || normalized === 'w') return 'up';
  if (normalized === 'arrowdown' || normalized === 's') return 'down';
  if (normalized === 'arrowleft' || normalized === 'a') return 'left';
  if (normalized === 'arrowright' || normalized === 'd') return 'right';
  return null;
}

export default function TwentyFortyEight() {
  const [best, setBest] = useState(0);
  const [highest, setHighest] = useState(0);
  const [combo, setCombo] = useState(0);
  const [motion, setMotion] = useState<{ direction: Direction; changed: number[]; spawned: number; merge: boolean } | null>(null);
  const [assisted, setAssisted] = useState(false);
  const [undoUsed, setUndoUsed] = useState(false);
  const [gained, setGained] = useState(0);
  const revision = useRef(0);
  const snapshot = useRef<{ board: number[]; score: number; moves: number; seed: number; milestone: boolean } | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [board, setBoard] = useState<number[]>(() => startingBoard());
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [milestoneReached, setMilestoneReached] = useState(false);
  const [message, setMessage] = useState('Begin a run, then slide tiles with the arrow keys or controls.');
  const [pendingBreak, setPendingBreak] = useState<BreakEvent | null>(null);
  const randomState = useRef(INITIAL_SEED);
  const pausedRef = useRef(false);
  const reported = useRef(false);
  const audio = useLocalArcadeAudio();

  const reset = useCallback(() => {
    revision.current += 1;
    snapshot.current = null;
    setAssisted(false);
    setUndoUsed(false);
    setGained(0);
    setCombo(0);
    setMotion(null);
    setBoard(startingBoard());
    setScore(0);
    setMoves(0);
    setStarted(false);
    setGameOver(false);
    setMilestoneReached(false);
    setMessage('Begin a run, then slide tiles with the arrow keys or controls.');
    setPendingBreak(null);
    randomState.current = INITIAL_SEED;
    pausedRef.current = false;
    reported.current = false;
    setPaused(false);
  }, []);
  const start = useCallback(() => {
    reset();
    setStarted(true);
    setMessage('Run started. Slide in any direction.');
  }, [reset]);
  const pause = useCallback(() => { pausedRef.current = true; setPaused(true); audio.pause(); }, [audio.pause]);
  const resume = useCallback(() => { pausedRef.current = false; setPaused(false); audio.resume(); }, [audio.resume]);
  const runtime = useArcadeGameRuntime({ init: reset, start, pause, resume, destroy: audio.destroy });

  useEffect(() => {
    try { const records = readSliceRecords(window.localStorage); setBest(records.best); setHighest(records.highest); } catch { /* Storage can be unavailable. */ }
  }, []);

  useEffect(() => {
    if (!pendingBreak || reported.current) return;
    reported.current = true;
    const completed = pendingBreak;
    setPendingBreak(null);
    void runtime.onGameOver({ round: completed.round, outcome: completed.outcome });
  }, [pendingBreak, runtime]);

  const slide = useCallback((direction: Direction) => {
    if (!started || pausedRef.current || gameOver) return;
    const result = moveBoard(board, direction);
    if (!result.changed) {
      setMessage(`No tiles moved ${direction}. Try another direction.`);
      return;
    }
    revision.current += 1;
    snapshot.current = { board: [...board], score, moves, seed: randomState.current, milestone: milestoneReached };
    const spawned = addTile(result.board, randomState.current);
    randomState.current = spawned.randomState;
    const nextMoves = moves + 1;
    const nextScore = score + result.gained;
    setBoard(spawned.board);
    setMoves(nextMoves);
    setScore(nextScore);
    setGained(result.gained);
    setCombo(result.gained ? combo + 1 : 0);
    setMotion({ direction, changed: result.board.flatMap((tile, index) => tile && tile !== board[index] ? [index] : []), spawned: spawned.board.findIndex((tile, index) => tile !== result.board[index]), merge: result.gained > 0 });
    const newBest = !assisted && nextScore > best;
    const nextHighest = Math.max(...spawned.board);
    if (!assisted) {
      setBest(Math.max(best, nextScore)); setHighest(Math.max(highest, nextHighest));
      try { updateSliceRecords(window.localStorage, { best: nextScore, highest: nextHighest }); } catch { /* Storage can be unavailable. */ }
    }
    audio.play(result.gained ? 260 + Math.min(12, Math.log2(result.gained)) * 35 : 200);
    if (newBest && best > 0) { audio.play(660, .12); audio.play(880, .24); }

    const crossedMilestone = !milestoneReached && spawned.board.some((tile) => tile >= 2048);
    if (crossedMilestone) setMilestoneReached(true);
    if (!hasLegalMove(spawned.board)) {
      setGameOver(true);
      setMessage(`No legal moves remain. Run over with ${nextScore} points.`);
      setPendingBreak({ outcome: 'loss', round: 1 });
    } else if (crossedMilestone) {
      setMessage('2048 reached. It is a milestone, not the end; keep playing or restart.');
    } else {
      setMessage(`Moved ${direction}. ${result.gained > 0 ? `You merged tiles for ${result.gained} points.` : 'No tiles merged.'}`);
    }
  }, [audio.play, board, gameOver, milestoneReached, moves, score, started, assisted, best, highest, combo]);

  const handleBoardKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const direction = directionForKey(event.key);
    if (!direction) return;
    event.preventDefault();
    slide(direction);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'touch' || !started || paused || gameOver) return;
    touchStart.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const dx = event.clientX - start.x; const dy = event.clientY - start.y;
    const direction = directionForSwipe(dx, dy);
    if (direction) slide(direction);
  };
  const requestUndo = () => {
    const saved = snapshot.current;
    if (!saved || undoUsed) return;
    const expectedRevision = revision.current;
    void runtime.requestRewardedBreak('undo-last-move', () => {
      if (revision.current !== expectedRevision) return;
      revision.current += 1;
      setBoard(saved.board); setScore(saved.score); setMoves(saved.moves); randomState.current = saved.seed;
      setMilestoneReached(saved.milestone); setMotion(null); setCombo(0); setGained(0); setGameOver(false); setPendingBreak(null); reported.current = false;
      setAssisted(true); setUndoUsed(true); snapshot.current = null;
      setMessage('Last move restored. This run is assisted.');
    });
  };

  const movementButtons: ReadonlyArray<{ direction: Direction; label: string; glyph: string }> = [
    { direction: 'up', label: 'Slide up', glyph: '↑' },
    { direction: 'left', label: 'Slide left', glyph: '←' },
    { direction: 'down', label: 'Slide down', glyph: '↓' },
    { direction: 'right', label: 'Slide right', glyph: '→' },
  ];

  return (
    <div className="interactive-module game-module arcade-twenty-forty-eight" data-game-state={paused ? 'paused' : gameOver ? 'game-over' : started ? 'playing' : 'idle'}>
      <div className="module-scoreboard" aria-label="Twenty Forty-Eight score">
        <div><span>Score</span><output aria-label="Score">{score}</output></div>
        <div><span>Best score</span><output>{best}</output></div>
        <div><span>Highest tile</span><output>{highest}</output></div>
        <div><span>Moves</span><output aria-label="Moves">{moves}</output></div>
        <div><span>Milestone</span><output>{milestoneReached ? '2048 reached' : '2048'}</output></div>
      </div>
      <p className="module-live-status" role="status" aria-live="polite">{paused ? 'Paused. The board and score are unchanged.' : message}</p>
      <div className="twenty-forty-eight-layout">
        <div className="twenty-forty-eight-board" role="grid" aria-label="Twenty Forty-Eight 4 by 4 board. Focus here and use arrow keys or W A S D." tabIndex={0} onKeyDown={handleBoardKeyDown} onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} onPointerCancel={() => { touchStart.current = null; }}>
          {board.map((tile, index) => (
            <div className={`twenty-forty-eight-cell${tile ? ` tile-${Math.min(tile, 4096)}` : ' is-empty'}${motion?.spawned === index ? ' tile-spawn' : motion?.changed.includes(index) ? ` tile-slide-${motion.direction}${motion.merge ? ' tile-merge' : ''}` : ''}`} role="gridcell" aria-label={`Row ${Math.floor(index / SIDE) + 1}, column ${index % SIDE + 1}, ${tile || 'empty'}`} key={`${index}-${motion && (motion.spawned === index || motion.changed.includes(index)) ? moves : 0}`}>
              {tile > 0 ? tile : ''}
            </div>
          ))}
        </div>
        <div className="twenty-forty-eight-pad" role="group" aria-label="Slide the board">
          {movementButtons.map((item) => (
            <button className={`twenty-forty-eight-direction is-${item.direction}`} type="button" key={item.direction} aria-label={item.label} disabled={!started || paused || gameOver} onClick={() => slide(item.direction)}>
              <span aria-hidden="true">{item.glyph}</span>
            </button>
          ))}
        </div>
      </div>
      {gained > 0 && <p className="game-merge-feedback" aria-hidden="true" key={`${moves}-${gained}`}>+{gained}{combo > 1 ? ` · ${combo} merge streak` : ''}</p>}
      {assisted && <p>Assisted run.</p>}
      <div className="module-actions">
        <button className="button button--primary" type="button" onClick={() => runtime.begin()} disabled={paused}>{gameOver ? 'New run' : started ? 'Restart run' : 'Begin run'}</button>
        <button className="button button--secondary" type="button" aria-pressed={audio.enabled} onClick={audio.toggle} disabled={paused}>Sound {audio.enabled ? 'on' : 'off'}</button>
        {import.meta.env.DEV && <button className="button button--secondary" type="button" onClick={requestUndo} disabled={paused || !snapshot.current || undoUsed}>Simulate reward: undo last move (no ad)</button>}
        <p>Matching tiles merge once per slide. Reaching 2048 does not stop the run; no legal moves do.</p>
      </div>
    </div>
  );
}
