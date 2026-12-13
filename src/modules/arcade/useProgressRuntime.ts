import { useCallback, useMemo, useRef } from 'react';
import { useLocation } from 'react-router';
import { useArcadeGameRuntime as useExistingRuntime } from './ArcadeRuntimeProvider';
import type { ArcadeGameRuntime } from '../../content/schemas';
import {
  beginArcadeSession,
  recordArcadeSession,
  type ArcadeSessionToken,
} from '../../lib/arcadeProgression';
/** Progress reporting wraps game actions, not the disabled advertising hooks. */
export function useArcadeGameRuntime(
  actions: Pick<
    ArcadeGameRuntime,
    'init' | 'start' | 'pause' | 'resume' | 'destroy'
  >,
) {
  const { pathname } = useLocation();
  const slug = pathname.split('/').filter(Boolean).at(-1) ?? '';
  const clock = useRef({ started: 0, pausedAt: 0, pausedMs: 0 });
  const token = useRef<ArcadeSessionToken | null>(null);
  const actionsRef = useRef(actions);
  actionsRef.current = actions;
  const start = useCallback(() => {
    actionsRef.current.start();
    clock.current = { started: performance.now(), pausedAt: 0, pausedMs: 0 };
    token.current = beginArcadeSession(slug);
  }, [slug]);
  const runtime = useExistingRuntime({
    ...actions,
    start,
    pause: (reason) => {
      if (!clock.current.pausedAt) clock.current.pausedAt = performance.now();
      actionsRef.current.pause(reason);
    },
    resume: () => {
      if (clock.current.pausedAt) {
        clock.current.pausedMs += performance.now() - clock.current.pausedAt;
        clock.current.pausedAt = 0;
      }
      actionsRef.current.resume();
    },
  });
  const elapsed = () =>
    Math.max(
      1,
      Math.round(
        (clock.current.pausedAt || performance.now()) -
          clock.current.started -
          clock.current.pausedMs,
      ),
    );
  return useMemo(
    () => ({
      ...runtime,
      onGameOver: (event: Parameters<ArcadeGameRuntime['onGameOver']>[0]) => {
        if (token.current)
          recordArcadeSession(token.current, {
            win: event.outcome === 'win',
            ...(event.outcome === 'win' ? { milliseconds: elapsed() } : {}),
          });
        return runtime.onGameOver(event);
      },
      onRoundEnd: (event: Parameters<ArcadeGameRuntime['onRoundEnd']>[0]) => {
        if (token.current)
          recordArcadeSession(token.current, {
            win: event.outcome === 'win',
            ...(event.outcome === 'win' ? { milliseconds: elapsed() } : {}),
          });
        return runtime.onRoundEnd(event);
      },
      reportPersonalBest: (result: {
        score?: number;
        milliseconds?: number;
      }) => {
        if (token.current)
          recordArcadeSession(token.current, { ...result, startedOnly: true });
      },
    }),
    [runtime],
  );
}
