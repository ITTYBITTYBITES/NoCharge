import { useCallback, useEffect, useRef, useState } from 'react';
import { useArcadeGameRuntime } from './ArcadeRuntimeProvider';
import { useLocalArcadeAudio } from './useLocalArcadeAudio';
import { useT } from '../../i18n/useT';

const WORDS = ['ORCHARD', 'PUZZLE', 'RAINBOW', 'COMPASS', 'JOURNEY', 'LANTERN', 'WHISPER', 'PLANETS'];
const MAX_MISSES = 6;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
type BreakEvent = { outcome: 'win' | 'loss'; round: number };

export default function Hangman() {
  const [round, setRound] = useState(1);
  const [word, setWord] = useState(WORDS[0]);
  const [guessed, setGuessed] = useState<string[]>([]);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const { t } = useT();
  const [status, setStatus] = useState<{ key: string; vars?: Record<string, string | number> }>({ key: 'hangman.ready' });
  const message = t(status.key, status.vars);
  const [pendingBreak, setPendingBreak] = useState<BreakEvent | null>(null);
  const pausedRef = useRef(false);
  const reported = useRef(false);
  const gameRootRef = useRef<HTMLDivElement>(null);
  const audio = useLocalArcadeAudio();
  const missed = guessed.filter((letter) => !word.includes(letter)).length;
  const won = word.split('').every((letter) => guessed.includes(letter));
  const lost = missed >= MAX_MISSES && !won;
  const finished = won || lost;

  const reset = useCallback(() => {
    setWord(WORDS[(round - 1) % WORDS.length]!);
    setGuessed([]);
    setStarted(false);
    setStatus({ key: 'hangman.ready' });
    setPendingBreak(null);
    reported.current = false;
    pausedRef.current = false;
    setPaused(false);
  }, [round]);
  const start = useCallback(() => {
    reset();
    setStarted(true);
    setStatus({ key: 'hangman.started' });
  }, [reset]);
  const pause = useCallback(() => { pausedRef.current = true; setPaused(true); audio.pause(); }, [audio.pause]);
  const resume = useCallback(() => { pausedRef.current = false; setPaused(false); audio.resume(); }, [audio.resume]);
  const runtime = useArcadeGameRuntime({ init: reset, start, pause, resume, destroy: audio.destroy });

  useEffect(() => {
    if (!started || !finished || reported.current) return;
    reported.current = true;
    const outcome = won ? 'win' : 'loss';
    setStatus({ key: won ? 'hangman.won' : 'hangman.lost', vars: { word } });
    setPendingBreak({ outcome, round });
  }, [finished, round, started, won, word]);
  useEffect(() => {
    if (!pendingBreak) return;
    const completed = pendingBreak;
    setPendingBreak(null);
    void runtime.onGameOver({ round: completed.round, outcome: completed.outcome });
  }, [pendingBreak, runtime]);

  const guess = useCallback((letter: string) => {
    if (!started || pausedRef.current || finished || guessed.includes(letter)) return;
    setGuessed((current) => [...current, letter]);
    audio.play(300 + (letter.charCodeAt(0) - 65) * 12);
    setStatus({ key: word.includes(letter) ? 'hangman.hit' : 'hangman.miss', vars: { letter } });
  }, [audio.play, finished, guessed, started, word]);

  useEffect(() => {
    // Scoped to the game, never the whole window: a window-level listener
    // preventDefaults every A-Z keystroke, so once focus moved into an adjacent
    // ad iframe (or any other page control) the player's keys were swallowed
    // with no visible effect. Only act while focus is inside this module.
    const gameRef = gameRootRef.current;
    if (!gameRef) return;
    const handlePhysicalKey = (event: KeyboardEvent) => {
      if (!started || paused || finished) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      const target = event.target instanceof Node ? event.target : null;
      if (!target || !gameRef.contains(target)) return;
      const letter = event.key.toUpperCase();
      if (!/^[A-Z]$/u.test(letter)) return;
      event.preventDefault();
      guess(letter);
    };
    gameRef.addEventListener('keydown', handlePhysicalKey);
    return () => gameRef.removeEventListener('keydown', handlePhysicalKey);
  }, [guess]);

  const newWord = () => {
    const nextRound = round + 1;
    setRound(nextRound);
    setWord(WORDS[(nextRound - 1) % WORDS.length]!);
    setGuessed([]);
    setStarted(false);
    setStatus({ key: 'hangman.newWordReady' });
    setPendingBreak(null);
    reported.current = false;
  };
  const chooseLetter = (letter: string) => guess(letter);

  return (
    <div ref={gameRootRef} className="interactive-module game-module arcade-hangman" tabIndex={-1} data-game-state={paused ? 'paused' : finished ? 'game-over' : started ? 'playing' : 'idle'}>
      <div className="module-scoreboard" aria-label={t('hangman.hudLabel')}>
        <div><span>{t('hangman.mistakes')}</span><output aria-label={t('hangman.incorrectGuesses')}>{missed} / {MAX_MISSES}</output></div>
        <div><span>{t('hangman.letters')}</span><output aria-label={t('hangman.lettersGuessed')}>{guessed.length}</output></div>
        <div><span>{t('hangman.length')}</span><output>{word.length}</output></div>
      </div>
      <p className="module-live-status" role="status" aria-live="polite">{paused ? t('hangman.paused') : message}</p>
      <p className="hangman-word" aria-label={t('hangman.wordLabel', { pattern: word.split('').map((letter) => guessed.includes(letter) || finished ? letter : t('hangman.blank')).join(' ') })}>
        {word.split('').map((letter, index) => <span key={`${letter}-${index}`} aria-hidden="true">{guessed.includes(letter) || finished ? letter : '_'}</span>)}
      </p>
      <p className="hangman-missed">{t('hangman.missed', { letters: guessed.filter((letter) => !word.includes(letter)).join(', ') || t('hangman.none') })}</p>
      <div className="hangman-keyboard" role="group" aria-label={t('hangman.chooseLetter')}>
        {ALPHABET.map((letter) => (
          <button type="button" key={letter} disabled={!started || paused || finished || guessed.includes(letter)} aria-label={guessed.includes(letter) ? t('hangman.guessUsed', { letter }) : t('hangman.guess', { letter })} onClick={() => chooseLetter(letter)}>{letter}</button>
        ))}
      </div>
      <div className="module-actions">
        <button className="button button--primary" type="button" onClick={() => runtime.begin()} disabled={paused || (started && !finished)}>{finished ? t('hangman.replayWord') : started ? t('hangman.roundInProgress') : t('hangman.startRound')}</button>
        <button className="button button--secondary" type="button" onClick={newWord} disabled={paused}>{t('hangman.newWord')}</button>
        <button className="button button--secondary" type="button" aria-pressed={audio.enabled} onClick={audio.toggle} disabled={paused}>{t('hud.sound', { state: t(audio.enabled ? 'hud.sound.on' : 'hud.sound.off') })}</button>
        <p>{t('hangman.note')}</p>
      </div>
    </div>
  );
}
