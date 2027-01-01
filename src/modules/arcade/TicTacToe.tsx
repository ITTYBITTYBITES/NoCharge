import { usePassPlayHandoff } from './PassPlayHandoff';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useArcadeGameRuntime } from './useProgressRuntime';
import { useT } from '../../i18n/useT';
import { foldAsciiCase } from '../../lib/localePinning';

const MAX_ROUNDS = 5;
// Status copy is stored as a dictionary key so a language switch re-renders the
// live status line without restarting the match.
const READY_KEY = 'ttt.ready';
const WINS_TO_MATCH = 3;
type Mark = 'X' | 'O';
type Cell = Mark | null;
type BoardSize = 3 | 4;
type BreakEvent = { point: 'round-end' | 'game-over'; outcome: 'win' | 'loss' | 'draw'; round: number };

function emptyBoard(size: BoardSize): Cell[] {
  return Array.from({ length: size * size }, () => null);
}

function findBoardWinner(board: Cell[], size: BoardSize): Mark | null {
  const directions = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;
  const target = size;
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      const mark = board[row * size + column];
      if (!mark) continue;
      for (const [dr, dc] of directions) {
        let count = 1;
        for (let step = 1; step < target; step += 1) {
          const nextRow = row + dr * step;
          const nextColumn = column + dc * step;
          if (nextRow < 0 || nextRow >= size || nextColumn < 0 || nextColumn >= size
            || board[nextRow * size + nextColumn] !== mark) break;
          count += 1;
        }
        if (count >= target) return mark;
      }
    }
  }
  return null;
}

/** PR 4 solo AI: full minimax on 3x3; win/block/center heuristic on 4x4. */
function minimax(board: Cell[], size: BoardSize, turn: Mark, depth: number): number {
  const winner = findBoardWinner(board, size);
  if (winner === 'O') return 10 - depth;
  if (winner === 'X') return depth - 10;
  if (board.every((cell) => cell !== null)) return 0;
  const next: Mark = turn === 'O' ? 'X' : 'O';
  let best = turn === 'O' ? -Infinity : Infinity;
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] !== null) continue;
    board[index] = turn;
    const score = minimax(board, size, next, depth + 1);
    board[index] = null;
    best = turn === 'O' ? Math.max(best, score) : Math.min(best, score);
  }
  return best;
}

function minimaxMove(board: Cell[], size: BoardSize): number {
  let bestScore = -Infinity;
  let bestIndex = board.indexOf(null);
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] !== null) continue;
    board[index] = 'O';
    const score = minimax(board, size, 'X', 1);
    board[index] = null;
    if (score > bestScore) { bestScore = score; bestIndex = index; }
  }
  return bestIndex;
}

function computerMoveFor(boardNow: Cell[], sizeNow: BoardSize, difficulty: 'casual' | 'sharp'): number {
  const empties = boardNow.map((cell, index) => (cell === null ? index : -1)).filter((index) => index >= 0);
  const winningMove = empties.find((index) => { boardNow[index] = 'O'; const won = findBoardWinner(boardNow, sizeNow) === 'O'; boardNow[index] = null; return won; });
  const blockingMove = empties.find((index) => { boardNow[index] = 'X'; const won = findBoardWinner(boardNow, sizeNow) === 'X'; boardNow[index] = null; return won; });
  const sharpMove = sizeNow === 3
    ? minimaxMove([...boardNow], 3)
    : (winningMove ?? blockingMove ?? empties.find((index) => index === 5 || index === 6 || index === 9 || index === 10) ?? empties[0]!);
  if (difficulty === 'sharp') return sharpMove;
  // Casual: deterministic by board signature (no Math.random — seeded boards
  // stay reproducible), mostly sensible but fallible.
  const signature = boardNow.reduce((sum, cell, index) => sum + (cell === 'O' ? (index + 3) * 7 : cell === 'X' ? (index + 1) * 13 : 0), 0);
  const roll = (signature * 2654435761 >>> 0) % 100;
  if (roll < 45) return empties[(signature >>> 0) % empties.length]!;
  return winningMove ?? (blockingMove !== undefined && roll < 85 ? blockingMove : sharpMove);
}

export default function TicTacToe() {
  const handoff = usePassPlayHandoff();
  const [mode, setMode] = useState<'two' | 'solo'>('two');
  const [difficulty, setDifficulty] = useState<'casual' | 'sharp'>('casual');
  const [size, setSize] = useState<BoardSize>(3);
  const [board, setBoard] = useState<Cell[]>(() => emptyBoard(3));
  const [player, setPlayer] = useState<1 | 2>(1);
  const [starter, setStarter] = useState<1 | 2>(1);
  const [round, setRound] = useState(1);
  const [wins, setWins] = useState<[number, number]>([0, 0]);
  const [draws, setDraws] = useState(0);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [matchOver, setMatchOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const { t } = useT();
  const [status, setStatus] = useState<{ key: string; vars?: Record<string, string | number> }>({ key: READY_KEY });
  const message = t(status.key, status.vars);
  const [pendingBreak, setPendingBreak] = useState<BreakEvent | null>(null);
  const pausedRef = useRef(false);
  const reported = useRef(new Set<string>());
  const cellRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const resetMatch = useCallback(() => {
    setBoard(emptyBoard(size));
    setPlayer(1);
    handoff.setPlayer(1);
    setStarter(1);
    setRound(1);
    setWins([0, 0]);
    setDraws(0);
    setStarted(false);
    setFinished(false);
    setMatchOver(false);
    setStatus({ key: READY_KEY });
    setPendingBreak(null);
    reported.current.clear();
    pausedRef.current = false;
    setPaused(false);
  }, [size, handoff.setPlayer]);
  const start = useCallback(() => {
    resetMatch();
    setStarted(true);
    setStatus({ key: 'ttt.turn', vars: { player: 1, mark: 'X' } });
  }, [resetMatch, size]);
  const pause = useCallback(() => { pausedRef.current = true; setPaused(true); }, []);
  const resume = useCallback(() => { pausedRef.current = false; setPaused(false); }, []);
  const runtime = useArcadeGameRuntime({ init: resetMatch, start, pause, resume, destroy: () => { reported.current.clear(); } });

  useEffect(() => {
    if (!pendingBreak) return;
    const key = `${pendingBreak.point}:${pendingBreak.outcome}:${pendingBreak.round}`;
    if (reported.current.has(key)) return;
    reported.current.add(key);
    const completed = pendingBreak;
    setPendingBreak(null);
    if (completed.point === 'round-end') {
      void runtime.onRoundEnd({ round: completed.round, outcome: completed.outcome });
    } else {
      void runtime.onGameOver({ round: completed.round, outcome: completed.outcome });
    }
  }, [pendingBreak, runtime]);

  const selectSize = (nextSize: BoardSize) => {
    if ((started && !matchOver) || pausedRef.current) return;
    setSize(nextSize);
    setBoard(emptyBoard(nextSize));
    setPlayer(1);
    handoff.setPlayer(1);
    setStarter(1);
    setRound(1);
    setWins([0, 0]);
    setDraws(0);
    setStarted(false);
    setFinished(false);
    setMatchOver(false);
    setPendingBreak(null);
    reported.current.clear();
    setStatus({ key: 'ttt.sizeSelected', vars: { size: nextSize } });
  };

  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const row = Math.floor(index / size);
    const column = index % size;
    let nextRow = row;
    let nextColumn = column;
    if (event.key === 'ArrowUp') nextRow -= 1;
    else if (event.key === 'ArrowDown') nextRow += 1;
    else if (event.key === 'ArrowLeft') nextColumn -= 1;
    else if (event.key === 'ArrowRight') nextColumn += 1;
    else return;
    event.preventDefault();
    while (nextRow >= 0 && nextRow < size && nextColumn >= 0 && nextColumn < size) {
      const targetIndex = nextRow * size + nextColumn;
      const target = cellRefs.current[targetIndex];
      if (target && !target.disabled) { target.focus(); return; }
      if (event.key === 'ArrowUp') nextRow -= 1;
      else if (event.key === 'ArrowDown') nextRow += 1;
      else if (event.key === 'ArrowLeft') nextColumn -= 1;
      else nextColumn += 1;
    }
  };

  const solo = mode === 'solo';
  const applyMove = (index: number) => {
    if (!started || pausedRef.current || finished || board[index] !== null) return;
    if (!solo && handoff.blocked()) return;
    const mark: Mark = player === 1 ? 'X' : 'O';
    const nextBoard = [...board];
    nextBoard[index] = mark;
    setBoard(nextBoard);
    const boardWinner = findBoardWinner(nextBoard, size);
    const isDraw = !boardWinner && nextBoard.every((cell) => cell !== null);
    if (boardWinner || isDraw) {
      setFinished(true);
      if (!solo) handoff.endTurn();
        let nextWins: [number, number] = [wins[0], wins[1]];
      let nextDraws = draws;
      if (boardWinner) {
        nextWins = [wins[0], wins[1]];
        nextWins[boardWinner === 'X' ? 0 : 1] += 1;
        setWins(nextWins);
      } else {
        nextDraws += 1;
        setDraws(nextDraws);
      }
      const completedRound = round;
      const reachedThree = nextWins[0] >= WINS_TO_MATCH || nextWins[1] >= WINS_TO_MATCH;
      const lastBoard = completedRound >= MAX_ROUNDS;
      const terminal = reachedThree || lastBoard;
      const winnerIndex = nextWins[0] === nextWins[1] ? null : nextWins[0] > nextWins[1] ? 1 : 2;
      if (terminal) {
        setMatchOver(true);
        const outcome = winnerIndex === null ? 'draw' : solo ? (winnerIndex === 1 ? 'win' : 'loss') : 'win';
        // Two keys rather than a concatenated sentence: the board result and the
        // match result are separate translated strings, so word order stays
        // natural in every locale.
        setStatus(winnerIndex === null
          ? { key: boardWinner ? 'ttt.boardWinMatchDraw' : 'ttt.boardDrawMatchDraw', vars: { rounds: completedRound } }
          : {
            key: boardWinner ? 'ttt.boardWinMatchWin' : 'ttt.boardDrawMatchWin',
            vars: {
              player: boardWinner === 'X' ? 1 : 2,
              winner: winnerIndex,
              first: nextWins[winnerIndex - 1],
              second: nextWins[winnerIndex === 1 ? 1 : 0],
              draws: nextDraws,
            },
          });
        setPendingBreak({ point: 'game-over', outcome, round: completedRound });
      } else {
        setStatus(boardWinner
          ? { key: 'ttt.boardWin', vars: { player: boardWinner === 'X' ? 1 : 2, round: completedRound, first: nextWins[0], second: nextWins[1] } }
          : { key: 'ttt.boardDraw', vars: { round: completedRound } });
        setPendingBreak({ point: 'round-end', outcome: boardWinner ? (solo && boardWinner === 'O' ? 'loss' : 'win') : 'draw', round: completedRound });
      }
      return;
    }
    const nextPlayer: 1 | 2 = player === 1 ? 2 : 1;
    setPlayer(nextPlayer);
    if (!solo) handoff.request(nextPlayer);
    setStatus(solo && nextPlayer === 2
      ? { key: 'ttt.computerTurn' }
      : { key: 'ttt.turn', vars: { player: nextPlayer, mark: nextPlayer === 1 ? 'X' : 'O' } });
  };
  const playCell = (index: number) => {
    if (solo && player === 2) return; // Computer moves only through its effect.
    applyMove(index);
  };
  const applyMoveRef = useRef(applyMove);
  applyMoveRef.current = applyMove;

  // Computer reply (solo only): re-arms after pause via the `paused` dep.
  useEffect(() => {
    if (!solo || !started || paused || finished || player !== 2) return undefined;
    const timer = window.setTimeout(() => {
      if (!pausedRef.current) applyMoveRef.current(computerMoveFor([...board], size, difficulty));
    }, 460);
    return () => window.clearTimeout(timer);
  }, [solo, started, paused, finished, player, board, size, difficulty]);

  const nextBoard = () => {
    if (pausedRef.current || !finished || matchOver) return;
    const nextRound = round + 1;
    const nextStarter: 1 | 2 = starter === 1 ? 2 : 1;
    setRound(nextRound);
    setStarter(nextStarter);
    setPlayer(nextStarter);
    setBoard(emptyBoard(size));
    setFinished(false);
    if (!solo) handoff.request(nextStarter);
    setStatus(solo && nextStarter === 2
      ? { key: 'ttt.computerTurn' }
      : { key: 'ttt.turn', vars: { player: nextStarter, mark: nextStarter === 1 ? 'X' : 'O' } });
  };


  return (
    <div className="interactive-module game-module arcade-pass-and-play arcade-tic-tac-toe" data-game-state={paused ? 'paused' : matchOver ? 'game-over' : finished ? 'round-end' : started ? 'playing' : 'idle'}>
      <div className="module-scoreboard" aria-label={t('ttt.hudLabel')}>
        <div><span>{t('ttt.player1')}</span><output aria-label={t('ttt.playerWins', { player: 1 })}>{wins[0]}</output></div>
        <div><span>{t('ttt.board')}</span><output aria-label={t('ttt.currentBoard')}>{started ? t('ttt.boardCount', { round, total: MAX_ROUNDS }) : t('ttt.dimensions', { size })}</output></div>
        <div><span>{solo ? t('ttt.computer') : t('ttt.player2')}</span><output aria-label={t('ttt.playerWins', { player: 2 })}>{wins[1]}</output></div>
      </div>
      <p className="module-live-status" role="status" aria-live="polite">{paused ? t('ttt.paused') : message}</p>
      <div className="tic-tac-toe-options" role="group" aria-label={t('ttt.sizeLabel')}>
        <span>{t('ttt.sizePrefix')}</span>
        {[3, 4].map((boardSize) => (
          <button className="button button--secondary" key={boardSize} type="button" aria-pressed={size === boardSize} disabled={(started && !matchOver) || paused} onClick={() => selectSize(boardSize as BoardSize)}>
            {t('ttt.sizeOption', { size: boardSize })}
          </button>
        ))}
        <span className="tic-tac-toe-draws">{t('ttt.draws', { count: draws })}</span>
      </div>
      <div className="tic-tac-toe-options" role="group" aria-label={t('ttt.modeLabel')}>
        <button className="button button--secondary" type="button" aria-pressed={mode === 'two'} disabled={(started && !matchOver) || paused} onClick={() => setMode('two')}>{t('ttt.modeTwo')}</button>
        <button className="button button--secondary" type="button" aria-pressed={mode === 'solo'} disabled={(started && !matchOver) || paused} onClick={() => setMode('solo')}>{t('ttt.modeSolo')}</button>
        {solo && (
          <>
            <span>{t('ttt.difficultyLabel')}</span>
            <button className="button button--secondary" type="button" aria-pressed={difficulty === 'casual'} disabled={(started && !matchOver) || paused} onClick={() => setDifficulty('casual')}>{t('ttt.difficultyCasual')}</button>
            <button className="button button--secondary" type="button" aria-pressed={difficulty === 'sharp'} disabled={(started && !matchOver) || paused} onClick={() => setDifficulty('sharp')}>{t('ttt.difficultySharp')}</button>
          </>
        )}
      </div>
      <div className={`tic-tac-toe-grid tic-tac-toe-grid--${size}`} role="group" aria-label={t('ttt.boardLabel', { size })}>
        {board.map((cell, index) => (
          <button
            className={`tic-tac-toe-cell${cell ? ` is-${foldAsciiCase(cell)}` : ''}`}
            key={index}
            ref={(element) => { cellRefs.current[index] = element; }}
            type="button"
            aria-label={cell
              ? t('ttt.cell.taken', { row: Math.floor(index / size) + 1, column: index % size + 1, mark: cell, player: cell === 'X' ? 1 : 2 })
              : t('ttt.cell.empty', { row: Math.floor(index / size) + 1, column: index % size + 1 })}
            disabled={!started || paused || finished || cell !== null || (solo && player === 2)}
            onKeyDown={(event) => moveFocus(event, index)}
            onClick={() => playCell(index)}
          >{cell ?? ''}</button>
        ))}
      </div>
      {finished && !matchOver && !paused && (
        <div className="tic-tac-toe-handoff" role="group" aria-label={t('ttt.handoffLabel')}>
          <strong>{t('ttt.handoff', { round, first: wins[0], second: wins[1], draws })}</strong>
          <button className="button button--primary" type="button" onClick={nextBoard}>{t('ttt.startBoard', { round: round + 1 })}</button>
        </div>
      )}
      <div className="module-actions">
        <button className="button button--primary" type="button" onClick={() => runtime.begin()} disabled={paused}>{matchOver ? t('ttt.newMatch') : started ? t('ttt.restartMatch') : t('ttt.startMatch')}</button>
        <p>{t('ttt.note')}</p>
      </div>
    </div>
  );
}
