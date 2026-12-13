import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { useArcadeGameRuntime } from './useProgressRuntime';
import { useLocalArcadeAudio } from './useLocalArcadeAudio';
import { useT } from '../../i18n/useT';
import { readSliceRecords, updateSliceRecords } from './game-storage';

const SIDE = 4;
const INITIAL_SEED = 0x2048cafe;
export type Direction = 'up' | 'down' | 'left' | 'right';
export interface CellMoveMeta {
  steps: number;
  merged: boolean;
}
type MoveResult = { board: number[]; gained: number; changed: boolean; cellMeta: CellMoveMeta[] };
type BreakEvent = { outcome: 'loss'; round: number };

export function startingBoard(): number[] {
  const board = Array.from({ length: SIDE * SIDE }, () => 0);
  board[5] = 2;
  board[10] = 2;
  return board;
}

function collapseLine(line: number[]): { values: number[]; gained: number; meta: CellMoveMeta[] } {
  const nonZero: Array<{ value: number; from: number }> = [];
  for (let index = 0; index < line.length; index += 1) {
    if (line[index]! > 0) nonZero.push({ value: line[index]!, from: index });
  }
  const merged: number[] = [];
  const meta: CellMoveMeta[] = Array.from({ length: SIDE }, () => ({ steps: 0, merged: false }));
  let gained = 0;
  for (let index = 0; index < nonZero.length; index += 1) {
    const current = nonZero[index]!;
    const next = nonZero[index + 1];
    const dest = merged.length;
    if (next !== undefined && current.value === next.value) {
      const value = current.value * 2;
      merged.push(value);
      meta[dest] = { steps: Math.max(1, next.from - dest), merged: true };
      gained += value;
      index += 1;
    } else {
      merged.push(current.value);
      meta[dest] = { steps: Math.max(0, current.from - dest), merged: false };
    }
  }
  return { values: [...merged, ...Array.from({ length: SIDE - merged.length }, () => 0)], gained, meta };
}

export function moveBoard(board: number[], direction: Direction): MoveResult {
  const next = [...board];
  const cellMeta: CellMoveMeta[] = Array.from({ length: SIDE * SIDE }, () => ({ steps: 0, merged: false }));
  let gained = 0;
  for (let line = 0; line < SIDE; line += 1) {
    let indexes = direction === 'left' || direction === 'right'
      ? Array.from({ length: SIDE }, (_, position) => line * SIDE + position)
      : Array.from({ length: SIDE }, (_, position) => position * SIDE + line);
    if (direction === 'right' || direction === 'down') indexes = [...indexes].reverse();
    const collapsed = collapseLine(indexes.map((index) => board[index]!));
    gained += collapsed.gained;
    indexes.forEach((index, position) => {
      next[index] = collapsed.values[position]!;
      cellMeta[index] = collapsed.meta[position]!;
    });
  }
  const changed = next.some((tile, index) => tile !== board[index]);
  return {
    board: next,
    gained,
    changed,
    cellMeta: changed ? cellMeta : Array.from({ length: SIDE * SIDE }, () => ({ steps: 0, merged: false })),
  };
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
  const [highest, setHighest] = useState(2);
  const [combo, setCombo] = useState(0);
  const [newBestAchieved, setNewBestAchieved] = useState(false);
  const [motion, setMotion] = useState<{ direction: Direction; cellMeta: CellMoveMeta[]; spawned: number; merge: boolean } | null>(null);
  const [assisted, setAssisted] = useState(false);
  const [undoUsed, setUndoUsed] = useState(false);
  const [gained, setGained] = useState(0);
  const revision = useRef(0);
  const priorBestRef = useRef(0);
  const celebratedBestRef = useRef(false);
  const snapshot = useRef<{ board: number[]; score: number; moves: number; seed: number; milestone: boolean } | null>(null);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const [board, setBoard] = useState<number[]>(() => startingBoard());
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [milestoneReached, setMilestoneReached] = useState(false);
  const { t } = useT();
  const [message, setMessage] = useState('Begin a run, then slide tiles with the arrow keys or controls.');
  const [pendingBreak, setPendingBreak] = useState<BreakEvent | null>(null);
  const randomState = useRef(INITIAL_SEED);
  const pausedRef = useRef(false);
  const reported = useRef(false);
  const audio = useLocalArcadeAudio();

  const reset = useCallback(() => {
    revision.current += 1;
    snapshot.current = null;
    celebratedBestRef.current = false;
    setAssisted(false);
    setUndoUsed(false);
    setGained(0);
    setCombo(0);
    setNewBestAchieved(false);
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
    try {
      priorBestRef.current = readSliceRecords(window.localStorage).best;
    } catch {
      priorBestRef.current = best;
    }
    setStarted(true);
    setMessage('Run started. Slide in any direction.');
  }, [best, reset]);
  const pause = useCallback(() => { pausedRef.current = true; setPaused(true); audio.pause(); }, [audio.pause]);
  const resume = useCallback(() => { pausedRef.current = false; setPaused(false); audio.resume(); }, [audio.resume]);
  const runtime = useArcadeGameRuntime({ init: reset, start, pause, resume, destroy: audio.destroy });

  useEffect(() => {
    try {
      const records = readSliceRecords(window.localStorage);
      priorBestRef.current = records.best;
      setBest(records.best);
      setHighest(Math.max(2, records.highest));
    } catch {
      /* Storage can be unavailable. */
    }
  }, []);

  useEffect(() => {
    if (!pendingBreak || reported.current) return;
    reported.current = true;
    const completed = pendingBreak;
    setPendingBreak(null);
    runtime.reportPersonalBest({score});
    void runtime.onGameOver({ round: completed.round, outcome: completed.outcome });
  }, [pendingBreak, runtime, score]);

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
    const nextCombo = result.gained ? combo + 1 : 0;
    const spawnedIndex = spawned.board.findIndex((tile, index) => tile !== result.board[index]);
    const highestMerged = result.cellMeta.reduce((max, meta, idx) => (meta.merged ? Math.max(max, result.board[idx]!) : max), 0);

    setBoard(spawned.board);
    setMoves(nextMoves);
    setScore(nextScore);
    setGained(result.gained);
    setCombo(nextCombo);
    setMotion({
      direction,
      cellMeta: result.cellMeta,
      spawned: spawnedIndex,
      merge: result.gained > 0,
    });

    const nextHighest = Math.max(...spawned.board);
    let beatPriorBest = false;
    if (!assisted) {
      if (priorBestRef.current > 0 && nextScore > priorBestRef.current && !celebratedBestRef.current) {
        celebratedBestRef.current = true;
        beatPriorBest = true;
        setNewBestAchieved(true);
      }
      setBest(Math.max(best, nextScore));
      setHighest(Math.max(highest, nextHighest));
      try { updateSliceRecords(window.localStorage, { best: nextScore, highest: nextHighest }); } catch { /* Storage can be unavailable. */ }
    }

    if (beatPriorBest) {
      audio.play(523.25, 0, 0.12, 'triangle');
      audio.play(659.25, 0.08, 0.13, 'triangle');
      audio.play(783.99, 0.17, 0.2, 'triangle');
    } else if (result.gained > 0) {
      const tier = Math.max(2, Math.log2(highestMerged || 4));
      const rootFreq = Math.min(784, Math.round(230 * (2 ** ((tier - 2) / 6)) + nextCombo * 12));
      audio.play(rootFreq, 0, 0.11, 'triangle');
      audio.play(Math.round(rootFreq * 1.498), 0.045, 0.13, 'sine');
    } else {
      audio.play(196, 0, 0.06, 'triangle');
    }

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
    if (!started || paused || gameOver || (event.pointerType === 'mouse' && event.button !== 0)) return;
    pointerStart.current = { x: event.clientX, y: event.clientY };
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Synthetic pointer events may not capture. */ }
  };
  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const startPoint = pointerStart.current;
    pointerStart.current = null;
    if (!startPoint) return;
    const dx = event.clientX - startPoint.x;
    const dy = event.clientY - startPoint.y;
    const direction = directionForSwipe(dx, dy);
    if (direction) slide(direction);
  };
  const requestUndo = () => {
    const saved = snapshot.current;
    if (!saved || undoUsed) return;
    const expectedRevision = revision.current;
    const placement = gameOver ? 'second-chance-undo' : 'undo-last-move';
    void runtime.requestRewardedBreak(placement, () => {
      if (revision.current !== expectedRevision) return;
      revision.current += 1;
      setBoard(saved.board);
      setScore(saved.score);
      setMoves(saved.moves);
      randomState.current = saved.seed;
      setMilestoneReached(saved.milestone);
      setMotion(null);
      setCombo(0);
      setGained(0);
      setGameOver(false);
      setPendingBreak(null);
      reported.current = false;
      setAssisted(true);
      setUndoUsed(true);
      snapshot.current = null;
      audio.play(392, 0, 0.1, 'triangle');
      audio.play(523.25, 0.07, 0.14, 'triangle');
      setMessage('Last move restored. This run is assisted; unassisted records stay unchanged.');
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
      <div className="module-scoreboard" aria-label={t('tfe.hudLabel')}>
        <div className="twenty-forty-eight-score-cell">
          <span>{t('tfe.score')}</span>
          <output aria-label={t('tfe.score')}>{score}</output>
          {gained > 0 && (
            <span className="game-merge-feedback" aria-hidden="true" key={`${moves}-${gained}`}>
              +{gained}{combo > 1 ? ` · ×${combo}` : ''}
            </span>
          )}
        </div>
        <div><span>{t('tfe.bestScore')}</span><output aria-label={t('tfe.bestScore')}>{best}{newBestAchieved && !assisted ? ' ★' : ''}</output></div>
        <div><span>{t('tfe.highestTile')}</span><output aria-label={t('tfe.highestTile')}>{Math.max(highest, ...board)}</output></div>
        <div><span>{t('tfe.moves')}</span><output aria-label={t('tfe.moves')}>{moves}</output></div>
        <div><span>{t('tfe.milestone')}</span><output>{assisted ? t('tfe.assisted') : milestoneReached ? t('tfe.reached') : '2048'}</output></div>
      </div>
      <p className="module-live-status" role="status" aria-live="polite">{paused ? t('tfe.paused') : message}</p>
      <div className="twenty-forty-eight-layout">
        <div
          className="twenty-forty-eight-board"
          role="grid"
          aria-label="Twenty Forty-Eight 4 by 4 board. Focus here and use arrow keys or W A S D."
          tabIndex={0}
          onKeyDown={handleBoardKeyDown}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => { pointerStart.current = null; }}
        >
          {board.map((tile, index) => {
            const cellMotion = motion?.cellMeta[index];
            const isSpawn = motion?.spawned === index;
            const isMoved = Boolean(tile && cellMotion && (cellMotion.steps > 0 || cellMotion.merged));
            const cellClasses = [
              'twenty-forty-eight-cell',
              tile ? `tile-${Math.min(tile, 4096)}` : 'is-empty',
              isSpawn ? 'tile-spawn' : '',
              !isSpawn && isMoved && motion ? `tile-slide-${motion.direction}` : '',
              !isSpawn && cellMotion?.merged ? 'tile-merge' : '',
            ].filter(Boolean).join(' ');
            const cellStyle = !isSpawn && cellMotion && cellMotion.steps > 0
              ? ({ '--slide-steps': String(cellMotion.steps) } as CSSProperties)
              : undefined;
            return (
              <div
                className={cellClasses}
                style={cellStyle}
                role="gridcell"
                aria-label={`Row ${Math.floor(index / SIDE) + 1}, column ${index % SIDE + 1}, ${tile || 'empty'}`}
                key={`${index}-${isSpawn || isMoved ? moves : 0}`}
              >
                {tile > 0 ? tile : ''}
              </div>
            );
          })}
        </div>
        <div className="twenty-forty-eight-pad" role="group" aria-label={t('tfe.slideBoard')}>
          {movementButtons.map((item) => (
            <button className={`twenty-forty-eight-direction is-${item.direction}`} type="button" key={item.direction} aria-label={t(`tfe.slide.${item.direction}`)} disabled={!started || paused || gameOver} onClick={() => slide(item.direction)}>
              <span aria-hidden="true">{item.glyph}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="module-actions">
        <button className="button button--primary" type="button" onClick={() => runtime.begin()} disabled={paused}>{gameOver ? t('tfe.newRun') : started ? t('tfe.restartRun') : t('tfe.beginRun')}</button>
        <button className="button button--secondary" type="button" aria-pressed={audio.enabled} onClick={audio.toggle} disabled={paused}>{t('hud.sound', { state: t(audio.enabled ? 'hud.sound.on' : 'hud.sound.off') })}</button>
        {import.meta.env.DEV && (
          <button className="button button--secondary" type="button" onClick={requestUndo} disabled={paused || !snapshot.current || undoUsed}>
            {gameOver ? 'Watch Ad for Second Chance' : 'Watch Ad to Undo Move'}
          </button>
        )}
        <p>{t('tfe.note')}</p>
      </div>
    </div>
  );
}
