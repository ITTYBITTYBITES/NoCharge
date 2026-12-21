import { useCallback, useEffect, useRef, useState } from 'react';
import type { ArcadeGameOutcome } from '../../content/schemas';
import { useArcadeGameRuntime } from './useProgressRuntime';

export function useSpatialPuzzleRuntime(solved: boolean, resetBoard: () => void, outcome: ArcadeGameOutcome = 'win', mode?: string) {
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const reported = useRef(false);
  const reset = useCallback(() => { resetBoard(); setStarted(false); reported.current = false; }, [resetBoard]);
  const start = useCallback(() => setStarted(true), []);
  const pause = useCallback(() => { pausedRef.current = true; setPaused(true); }, []);
  const resume = useCallback(() => { pausedRef.current = false; setPaused(false); }, []);
  const destroy = useCallback(() => {}, []);
  const runtime = useArcadeGameRuntime({ init: reset, start, pause, resume, destroy }, { mode: mode ?? 'standard' });
  useEffect(() => {
    if (solved && started && !reported.current) {
      reported.current = true;
      runtime.reportPersonalBest({mode});
      void runtime.onGameOver({ outcome, round: 1 });
    }
  }, [solved, started, runtime, outcome, mode]);
  const begin = () => { if (!pausedRef.current && !started) runtime.begin(); };
  return { paused, pausedRef, begin, reset, state: paused ? 'paused' : solved ? 'game-over' : started ? 'playing' : 'idle' };
}
