import { usePassPlayHandoff } from './PassPlayHandoff';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useArcadeGameRuntime } from './useProgressRuntime';
import { useLocalArcadeAudio } from './useLocalArcadeAudio';
import { useT } from '../../i18n/useT';

const STARTING_PILES = [15, 21, 27] as const;
const TAKE_OPTIONS = [1, 2, 3] as const;
const MATCH_TARGET = 3;
type PileSize = (typeof STARTING_PILES)[number];
type BreakEvent = { outcome: 'win' | 'loss'; round: number };
type LastTokenMode = 'two' | 'solo';
type LastTokenDifficulty = 'casual' | 'sharp';

/**
 * PR 4 solo AI for the misère take-away: the player who must take the last
 * token loses, so losing positions are piles of 1, 5, 9, ... (1 mod 4). The
 * winning reply leaves 1 mod 4 tokens. Sharp always plays it when available;
 * casual finds it only sometimes. Deterministic given (pile, difficulty) —
 * casual randomness is seeded by the pile size so replays stay predictable.
 */
function computerTake(pileNow: number, difficulty: LastTokenDifficulty): number {
  const legal = TAKE_OPTIONS.filter((amount) => amount <= pileNow);
  const winning = legal.find((amount) => (pileNow - amount) % 4 === 1);
  if (difficulty === 'sharp') return winning ?? legal[0]!;
  const seed = (pileNow * 2654435761) >>> 0;
  const roll = (seed % 100) / 100;
  if (winning !== undefined && roll < 0.55) return winning;
  return legal[seed % legal.length]!;
}

export default function LastToken() {
  const handoff = usePassPlayHandoff();
  const [mode, setMode] = useState<LastTokenMode>('two');
  const [difficulty, setDifficulty] = useState<LastTokenDifficulty>('casual');
  const [matchWins, setMatchWins] = useState<[number, number]>([0, 0]);
  const [pileSize, setPileSize] = useState<PileSize>(21);
  const [pile, setPile] = useState(21);
  const [player, setPlayer] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<1 | 2 | null>(null);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const { t, tn } = useT();
  const [status, setStatus] = useState<{ key: string; vars?: Record<string, string | number> }>({ key: 'lt.ready' });
  const message = t(status.key, status.vars);
  const [pendingBreak, setPendingBreak] = useState<BreakEvent | null>(null);
  const pausedRef = useRef(false);
  const reported = useRef(false);
  const takeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const audio = useLocalArcadeAudio();

  const reset = useCallback(() => {
    setPile(pileSize);
    setPlayer(1);
    handoff.setPlayer(1);
    setWinner(null);
    setStarted(false);
    setStatus({ key: 'lt.ready' });
    setPendingBreak(null);
    reported.current = false;
    pausedRef.current = false;
    setPaused(false);
  }, [pileSize, handoff.setPlayer]);
  const start = useCallback(() => {
    if (winner || matchWins[0] >= MATCH_TARGET || matchWins[1] >= MATCH_TARGET) setMatchWins([0, 0]);
    reset();
    setStarted(true);
    setStatus({ key: 'lt.turn', vars: { player: 1 } });
  }, [pileSize, reset, winner, matchWins]);
  const pause = useCallback(() => { pausedRef.current = true; setPaused(true); audio.pause(); }, [audio.pause]);
  const resume = useCallback(() => { pausedRef.current = false; setPaused(false); audio.resume(); }, [audio.resume]);
  const runtime = useArcadeGameRuntime({ init: reset, start, pause, resume, destroy: audio.destroy });

  useEffect(() => {
    if (!pendingBreak || reported.current) return;
    reported.current = true;
    const completed = pendingBreak;
    setPendingBreak(null);
    void runtime.onGameOver(completed);
  }, [pendingBreak, runtime]);

  const choosePile = (nextSize: PileSize) => {
    if ((started && !winner) || pausedRef.current) return;
    setPileSize(nextSize);
    setPile(nextSize);
    setPlayer(1);
    handoff.setPlayer(1);
    setWinner(null);
    setStarted(false);
    setPendingBreak(null);
    reported.current = false;
    setStatus({ key: 'lt.pileSelected', vars: { count: nextSize } });
  };

  const solo = mode === 'solo';
  const take = (amount: number) => {
    if (!started || pausedRef.current || winner || amount > pile || amount < 1) return;
    if (!solo && handoff.blocked()) return;
    if (solo && player === 2) return; // Computer moves only through its effect below.
    const remaining = pile - amount;
    setPile(remaining);
    audio.play(280 + amount * 85);
    if (remaining === 0) {
      const winningPlayer: 1 | 2 = player === 1 ? 2 : 1;
      setWinner(winningPlayer);
      const nextWins: [number, number] = [...matchWins] as [number, number];
      nextWins[winningPlayer - 1] += 1;
      setMatchWins(nextWins);
      const matchOver = nextWins[winningPlayer - 1] >= MATCH_TARGET;
      setStatus(matchOver
        ? { key: 'lt.matchWin', vars: { player, winner: winningPlayer, first: nextWins[0], second: nextWins[1] } }
        : { key: 'lt.win', vars: { player, winner: winningPlayer } });
      if (!solo) handoff.endTurn();
      setPendingBreak({ outcome: solo ? (winningPlayer === 1 ? 'win' : 'loss') : 'win', round: 1 });
      return;
    }
    const nextPlayer: 1 | 2 = player === 1 ? 2 : 1;
    setPlayer(nextPlayer);
    if (!solo) handoff.request(nextPlayer);
    setStatus(solo && nextPlayer === 2 ? { key: 'lt.computerTurn' } : { key: 'lt.turn', vars: { player: nextPlayer } });
  };

  // Computer reply (solo only): fires once per computer turn and re-arms after
  // a pause because `paused` is a dependency — resume replays the pending move.
  useEffect(() => {
    if (!solo || !started || paused || winner || player !== 2 || pile <= 0) return undefined;
    const timer = window.setTimeout(() => {
      if (!pausedRef.current) take(computerTake(pile, difficulty));
    }, 520);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solo, started, paused, winner, player, pile, difficulty]);

  const moveTakeFocus = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const direction = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
    if (!direction) return;
    event.preventDefault();
    for (let offset = 1; offset < TAKE_OPTIONS.length; offset += 1) {
      const next = (index + direction * offset + TAKE_OPTIONS.length) % TAKE_OPTIONS.length;
      const button = takeRefs.current[next];
      if (button && !button.disabled) { button.focus(); break; }
    }
  };


  return (
    <div className="interactive-module game-module arcade-pass-and-play arcade-last-token" data-game-state={paused ? 'paused' : winner ? 'game-over' : started ? 'playing' : 'idle'}>
      <div className="module-scoreboard" aria-label={t('lt.hudLabel')}>
        <div><span>{t('lt.tokensLeft')}</span><output aria-label={t('lt.tokensRemaining')}>{pile}</output></div>
        <div><span>{t('lt.currentPlayer')}</span><output aria-label={t('lt.currentPlayer')}>{started && !winner ? (solo && player === 2 ? t('lt.computer') : t('lt.player', { player })) : '—'}</output></div>
        <div><span>{t('lt.lastToken')}</span><output aria-label={t('lt.matchScore', { first: matchWins[0], second: matchWins[1], target: MATCH_TARGET })}>{t('lt.matchScore', { first: matchWins[0], second: matchWins[1], target: MATCH_TARGET })}</output></div>
      </div>
      <div className="last-token-options" role="group" aria-label={t('lt.modeLabel')}>
        <button className="button button--secondary" type="button" aria-pressed={mode === 'two'} disabled={(started && !winner) || paused} onClick={() => setMode('two')}>{t('lt.modeTwo')}</button>
        <button className="button button--secondary" type="button" aria-pressed={mode === 'solo'} disabled={(started && !winner) || paused} onClick={() => setMode('solo')}>{t('lt.modeSolo')}</button>
        {solo && (
          <>
            <span>{t('lt.difficultyLabel')}</span>
            <button className="button button--secondary" type="button" aria-pressed={difficulty === 'casual'} disabled={(started && !winner) || paused} onClick={() => setDifficulty('casual')}>{t('lt.difficultyCasual')}</button>
            <button className="button button--secondary" type="button" aria-pressed={difficulty === 'sharp'} disabled={(started && !winner) || paused} onClick={() => setDifficulty('sharp')}>{t('lt.difficultySharp')}</button>
          </>
        )}
      </div>
      <p className="module-live-status" role="status" aria-live="polite">{paused ? t('lt.paused') : message}</p>
      <div className="last-token-pile-options" role="group" aria-label={t('lt.startingPile')}>
        <span>{t('lt.startingPilePrefix')}</span>
        {STARTING_PILES.map((amount) => (
          <button className="button button--secondary" key={amount} type="button" aria-pressed={pileSize === amount} disabled={(started && !winner) || paused} onClick={() => choosePile(amount)}>{t('lt.pileOption', { count: amount })}</button>
        ))}
      </div>
      <ol className="last-token-pile" aria-label={t('lt.pileRemaining', { count: pile })}>
        {Array.from({ length: pile }, (_, index) => <li key={index} aria-hidden="true">●</li>)}
      </ol>
      <div className="last-token-actions" role="group" aria-label={t('lt.take')}>
        {TAKE_OPTIONS.map((amount, index) => (
          <button
            className="button button--primary"
            key={amount}
            ref={(element) => { takeRefs.current[index] = element; }}
            type="button"
            aria-label={tn('lt.takeOptionLabel', amount)}
            disabled={!started || paused || Boolean(winner) || amount > pile || (solo && player === 2)}
            onKeyDown={(event) => moveTakeFocus(event, index)}
            onClick={() => take(amount)}
          >{t('lt.takeOption', { count: amount })}</button>
        ))}
      </div>
      <div className="module-actions">
        <button className="button button--secondary" type="button" onClick={() => runtime.begin()} disabled={paused}>{winner ? t('lt.playAgain') : started ? t('lt.restartRound') : t('lt.startRound')}</button>
        <button className="button button--secondary" type="button" aria-pressed={audio.enabled} onClick={audio.toggle} disabled={paused}>{t('hud.sound', { state: t(audio.enabled ? 'hud.sound.on' : 'hud.sound.off') })}</button>
        <p>{t('lt.note')}</p>
      </div>
    </div>
  );
}
