import { usePassPlayHandoff } from './PassPlayHandoff';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useArcadeGameRuntime } from './useProgressRuntime';
import { useLocalArcadeAudio } from './useLocalArcadeAudio';
import { useT } from '../../i18n/useT';

const STARTING_PILES = [15, 21, 27] as const;
const TAKE_OPTIONS = [1, 2, 3] as const;
type PileSize = (typeof STARTING_PILES)[number];
type BreakEvent = { outcome: 'win'; round: number };

export default function LastToken() {
  const handoff = usePassPlayHandoff();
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
    reset();
    setStarted(true);
    setStatus({ key: 'lt.turn', vars: { player: 1 } });
  }, [pileSize, reset]);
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

  const take = (amount: number) => {
    if (!started || pausedRef.current || handoff.blocked() || winner || amount > pile) return;
    const remaining = pile - amount;
    setPile(remaining);
    audio.play(280 + amount * 85);
    if (remaining === 0) {
      const winningPlayer: 1 | 2 = player === 1 ? 2 : 1;
      setWinner(winningPlayer);
      setStatus({ key: 'lt.win', vars: { player, winner: winningPlayer } });
      handoff.endTurn();
      setPendingBreak({ outcome: 'win', round: 1 });
      return;
    }
    const nextPlayer: 1 | 2 = player === 1 ? 2 : 1;
    setPlayer(nextPlayer);
    handoff.request(nextPlayer);
    setStatus({ key: 'lt.turn', vars: { player: nextPlayer } });
  };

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
        <div><span>{t('lt.currentPlayer')}</span><output aria-label={t('lt.currentPlayer')}>{started && !winner ? t('lt.player', { player }) : '—'}</output></div>
        <div><span>{t('lt.lastToken')}</span><output>{t('lt.lose')}</output></div>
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
            disabled={!started || paused || Boolean(winner) || amount > pile}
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
