import { useCallback, useMemo, useRef } from 'react';
import { useLocation } from 'react-router';
import { diagnosticRoute, trackNoChargeEvent } from '../../integrations/analytics';
import { useArcadeGameRuntime as useExistingRuntime, useArcadeRuntimeControls } from './ArcadeRuntimeProvider';
import type { ArcadeBreakEvent, ArcadeGameRuntime } from '../../content/schemas';
import {
  beginArcadeSession,
  recordArcadeSession,
  type ArcadeSessionToken,
  type ArcadeSessionResult,
} from '../../lib/arcadeProgression';

export type ArcadeAnalyticsMode = string | (() => string);

const GAME_START_DEDUPE_MS = 1000;

/** Progress reporting wraps game actions, not the disabled advertising hooks. */
export function useArcadeGameRuntime(
  actions: Pick<
    ArcadeGameRuntime,
    'init' | 'start' | 'pause' | 'resume' | 'destroy'
  >,
  options: {
    intermediateRounds?: boolean;
    continueSession?: () => boolean;
    mode?: ArcadeAnalyticsMode;
  } = {},
) {
  const { pathname } = useLocation();
  // Context-first slug (PR 2a): the runtime provider's contentId names the mounted
  // game even after an in-place Theater swap, where the URL still shows the old
  // detail slug. Non-Arcade mounts (e.g. BRC, contentSlug null) keep the legacy
  // pathname derivation exactly as before.
  const controls = useArcadeRuntimeControls();
  const slug = controls?.contentSlug ?? pathname.split('/').filter(Boolean).at(-1) ?? '';
  const analyticsGameSlug = controls?.contentSlug ?? diagnosticRoute(pathname).gameId;
  const clock = useRef({ started: 0, pausedAt: 0, pausedMs: 0 });
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const pending = useRef<ArcadeSessionResult>({});
  const token = useRef<ArcadeSessionToken | null>(null);
  const completionReported = useRef(false);
  const lastStartReportedAt = useRef<number | null>(null);
  const completedLevels = useRef(new Set<number>());
  const analyticsSession = useRef<{ game_slug: string; mode: string } | null>(null);
  const actionsRef = useRef(actions);
  actionsRef.current = actions;

  const init = useCallback(() => {
    lastStartReportedAt.current = null;
    completionReported.current = false;
    completedLevels.current.clear();
    analyticsSession.current = null;
    pending.current = {};
    return actionsRef.current.init();
  }, []);

  const start = useCallback(() => {
    const continuation = optionsRef.current.continueSession?.() ?? false;
    actionsRef.current.start();
    if (continuation) return;
    const now = performance.now();
    if (lastStartReportedAt.current !== null && now - lastStartReportedAt.current < GAME_START_DEDUPE_MS) return;
    lastStartReportedAt.current = now;

    clock.current = { started: now, pausedAt: 0, pausedMs: 0 };
    token.current = beginArcadeSession(slug);
    pending.current = {};
    completionReported.current = false;
    completedLevels.current.clear();

    const configuredMode = optionsRef.current.mode;
    const mode = typeof configuredMode === 'function' ? configuredMode() : configuredMode;
    analyticsSession.current = analyticsGameSlug
      ? { game_slug: analyticsGameSlug, mode: typeof mode === 'string' && mode.trim() ? mode.trim() : 'standard' }
      : null;
    if (analyticsSession.current) {
      trackNoChargeEvent({ type: 'game_start', ...analyticsSession.current });
    }
  }, [analyticsGameSlug, slug]);

  const reportTerminal = useCallback((event: ArcadeBreakEvent) => {
    if (completionReported.current) return;
    completionReported.current = true;
    const session = analyticsSession.current;
    if (session) {
      trackNoChargeEvent({
        type: event.outcome === 'loss' ? 'game_over' : 'game_complete',
        ...session,
      });
    }
    lastStartReportedAt.current = null;
    analyticsSession.current = null;
  }, []);

  const reportLevel = useCallback((event: ArcadeBreakEvent) => {
    if (completionReported.current) return;
    const session = analyticsSession.current;
    if (!session) return;
    const level = Number.isSafeInteger(event.round) && event.round > 0 ? event.round : undefined;
    const levelKey = level ?? 0;
    if (completedLevels.current.has(levelKey)) return;
    completedLevels.current.add(levelKey);
    trackNoChargeEvent({
      type: 'game_level_complete',
      ...session,
      ...(level ? { level } : {}),
    });
  }, []);

  const runtime = useExistingRuntime({
    ...actions,
    init,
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
        if (token.current && !completionReported.current) reportTerminal(event);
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
        if (token.current && !completionReported.current) {
          if (options.intermediateRounds) reportLevel(event);
          else reportTerminal(event);
        }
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
    [runtime, slug, options.intermediateRounds, reportLevel, reportTerminal],
  );
}
