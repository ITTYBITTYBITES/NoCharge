import { useCallback, useEffect, useRef, useState } from 'react';
import { useArcadeGameRuntime } from './ArcadeRuntimeProvider';

export function useSpatialPuzzleRuntime(solved: boolean, resetBoard: () => void) {
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const reported = useRef(false);
  const reset = useCallback(() => { resetBoard(); setStarted(false); reported.current = false; }, [resetBoard]);
  const start = useCallback(() => setStarted(true), []);
  const pause = useCallback(() => { pausedRef.current = true; setPaused(true); }, []);
  const resume = useCallback(() => { pausedRef.current = false; setPaused(false); }, []);
  const destroy = useCallback(() => {}, []);
  const runtime = useArcadeGameRuntime({ init: reset, start, pause, resume, destroy });
  useEffect(() => {
    if (solved && started && !reported.current) {
      reported.current = true;
      void runtime.onGameOver({ outcome: 'win', round: 1 });
    }
  }, [solved, started, runtime]);
  const begin = () => { if (!pausedRef.current && !started) runtime.begin(); };
  return { paused, pausedRef, begin, reset, state: paused ? 'paused' : solved ? 'game-over' : started ? 'playing' : 'idle' };
}
