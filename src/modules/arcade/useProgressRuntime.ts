import { useCallback, useMemo, useRef } from 'react';
import { useLocation } from 'react-router';
import { trackDiagnostic } from '../../integrations/analytics';
import { useArcadeGameRuntime as useExistingRuntime } from './ArcadeRuntimeProvider';
import type { ArcadeGameRuntime } from '../../content/schemas';
import {
  beginArcadeSession,
  recordArcadeSession,
  type ArcadeSessionToken,
  type ArcadeSessionResult,
} from '../../lib/arcadeProgression';
/** Progress reporting wraps game actions, not the disabled advertising hooks. */
export function useArcadeGameRuntime(
  actions: Pick<
    ArcadeGameRuntime,
    'init' | 'start' | 'pause' | 'resume' | 'destroy'
  >,
  options: {
    intermediateRounds?: boolean;
    continueSession?: () => boolean;
  } = {},
) {
  const { pathname } = useLocation();
  const slug = pathname.split('/').filter(Boolean).at(-1) ?? '';
  const clock = useRef({ started: 0, pausedAt: 0, pausedMs: 0 });
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const pending = useRef<ArcadeSessionResult>({});
  const token = useRef<ArcadeSessionToken | null>(null);
  const completionReported = useRef(false);
  const actionsRef = useRef(actions);
  actionsRef.current = actions;
  const start = useCallback(() => {
    const continuation = optionsRef.current.continueSession?.() ?? false;
    actionsRef.current.start();
    if (!continuation) {
      clock.current = { started: performance.now(), pausedAt: 0, pausedMs: 0 };
      token.current = beginArcadeSession(slug);
      pending.current = {};
      completionReported.current = false;
      trackDiagnostic('game_start');
    }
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
        if (token.current && !completionReported.current) { completionReported.current = true; trackDiagnostic('game_complete'); }
        if (token.current)
          recordArcadeSession({
            session: token.current,
            gameId: slug,
            ...pending.current,
            outcome: event.outcome === 'draw' ? 'complete' : event.outcome,
            ...(event.outcome === 'win' ? { milliseconds: elapsed() } : {}),
          });

        return runtime.onGameOver(event);
      },
      onRoundEnd: (event: Parameters<ArcadeGameRuntime['onRoundEnd']>[0]) => {
        if (token.current && !options.intermediateRounds && !completionReported.current) { completionReported.current = true; trackDiagnostic('game_complete'); }
        if (token.current && !options.intermediateRounds)
          recordArcadeSession({
            session: token.current,
            gameId: slug,
            ...pending.current,
            outcome: event.outcome === 'draw' ? 'complete' : event.outcome,
            ...(event.outcome === 'win' ? { milliseconds: elapsed() } : {}),
          });

        return runtime.onRoundEnd(event);
      },
      // Stage game-specific metrics; the natural exit persists all progress in one call.
      reportPersonalBest: (
        result: Pick<
          ArcadeSessionResult,
          | 'score'
          | 'milliseconds'
          | 'durationMs'
          | 'mode'
          | 'difficulty'
          | 'daily'
        >,
      ) => {
        pending.current = { ...pending.current, ...result };
      },
    }),
    [runtime, slug, options.intermediateRounds],
  );
}
