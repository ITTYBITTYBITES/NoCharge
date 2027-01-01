import { recordRecentPlay } from '../../lib/recentPlay';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { h5GamesAdsAdapter, previewRewardAdapter } from '../../integrations/advertising';
import type {
  ArcadeBreakEvent,
  ArcadeBreakPoint,
  ArcadeGameOutcome,
  ArcadeGameRuntime,
  ArcadePauseReason,
} from '../../content/schemas';
import { ArcadeRuntimeCoordinator } from './runtime';

/**
 * Stable control surface. Identity must never change for a given coordinator:
 * `useArcadeGameRuntime` memoizes the game's runtime object on this context and
 * re-registers (destroying the live game) if it changes. Pause/breakpoint state
 * therefore lives in a separate context below (PR 2a).
 */
export interface ArcadeRuntimeControlContextValue {
  register(runtime: ArcadeGameRuntime): () => void;
  start(): void;
  setPauseReason(reason: ArcadePauseReason, active: boolean): void;
  requestBreak(point: ArcadeBreakPoint, event: ArcadeBreakEvent): Promise<void>;
  requestRewardedBreak(name: string, grant: () => void): Promise<void>;
  contentId: string;
  /** Arcade slug derived from `arcade-<slug>` contentId; null for non-Arcade (e.g. BRC). */
  contentSlug: string | null;
}

/** Last natural breakpoint signal, including its outcome (never requests an ad). */
export interface ArcadeBreakpointSignal {
  point: ArcadeBreakPoint;
  outcome: ArcadeGameOutcome;
  round: number;
}

/** Volatile state surface: changes on pause/breakpoint transitions only. */
export interface ArcadeRuntimeStateContextValue {
  paused: boolean;
  pauseReasons: readonly ArcadePauseReason[];
  lastBreakpoint: ArcadeBreakpointSignal | 'none';
  /** Convenience: the last signal when it is the terminal `'game-over'` point, else null. */
  terminalBreakpoint: ArcadeBreakpointSignal | null;
}

export type ArcadeRuntimeContextValue = ArcadeRuntimeControlContextValue & ArcadeRuntimeStateContextValue;

export interface ArcadeGameRuntimeHandle extends ArcadeGameRuntime {
  /** Requests the coordinator to dispatch the lifecycle start action when unpaused. */
  begin(): void;
  requestRewardedBreak(name: string, grant: () => void): Promise<void>;
  /** Arcade slug from context contentId (null outside Arcade); see useProgressRuntime. */
  contentSlug: string | null;
  /** Pause-ledger control, e.g. Theater's explicit `'user'` reason (PR 2a). */
  setPauseReason(reason: ArcadePauseReason, active: boolean): void;
}

const ArcadeRuntimeControlContext = createContext<ArcadeRuntimeControlContextValue | null>(null);
const ArcadeRuntimeStateContext = createContext<ArcadeRuntimeStateContextValue | null>(null);

function slugFromContentId(contentId: string): string | null {
  return contentId.startsWith('arcade-') && contentId.length > 'arcade-'.length
    ? contentId.slice('arcade-'.length)
    : null;
}

export function ArcadeRuntimeProvider({
  contentId,
  allowedBreakpoints,
  onBreakpoint,
  children,
}: PropsWithChildren<{
  contentId: string;
  allowedBreakpoints: readonly ArcadeBreakPoint[];
  /** Optional host notification for natural breakpoints (still never requests an ad). */
  onBreakpoint?: (signal: ArcadeBreakpointSignal) => void;
}>) {
  const [paused, setPaused] = useState(false);
  const [pauseReasons, setPauseReasons] = useState<readonly ArcadePauseReason[]>([]);
  const [lastBreakpoint, setLastBreakpoint] = useState<ArcadeBreakpointSignal | 'none'>('none');
  const onBreakpointRef = useRef(onBreakpoint);
  onBreakpointRef.current = onBreakpoint;
  const coordinatorRef = useRef<ArcadeRuntimeCoordinator | null>(null);
  if (!coordinatorRef.current) {
    coordinatorRef.current = new ArcadeRuntimeCoordinator({
      contentId,
      allowedBreakpoints,
      adapter: import.meta.env.DEV ? previewRewardAdapter : h5GamesAdsAdapter,
      onBreakpoint: (point, event) => {
        const signal: ArcadeBreakpointSignal = { point, outcome: event.outcome, round: event.round };
        setLastBreakpoint(signal);
        onBreakpointRef.current?.(signal);
      },
      onPauseStateChange: (nextPaused, reasons) => {
        setPaused(nextPaused);
        setPauseReasons(reasons);
      },
    });
  }
  const coordinator = coordinatorRef.current;
  const effectGeneration = useRef(0);
  const contentSlug = slugFromContentId(contentId);
  const register = useCallback((runtime: ArcadeGameRuntime) => coordinator.register({
    ...runtime,
    start() {
      runtime.start();
      // BRC begins its runtime on mount; it records its real entry separately.
      if (contentId.startsWith('arcade-')) recordRecentPlay(contentId);
    },
  }), [coordinator, contentId]);
  const start = useCallback(() => coordinator.start(), [coordinator]);
  const setPauseReason = useCallback((reason: ArcadePauseReason, active: boolean) => coordinator.setPauseReason(reason, active), [coordinator]);
  const requestBreak = useCallback(async (point: ArcadeBreakPoint, event: ArcadeBreakEvent) => {
    await coordinator.requestBreak(point, event);
  }, [coordinator]);
  const requestRewardedBreak = useCallback((name: string, grant: () => void) => coordinator.requestRewardedBreak(name, grant), [coordinator]);
  // Stable for the coordinator's lifetime — see the control-context note above.
  const controlValue = useMemo<ArcadeRuntimeControlContextValue>(() => ({
    register,
    start,
    setPauseReason,
    requestBreak,
    requestRewardedBreak,
    contentId,
    contentSlug,
  }), [contentId, contentSlug, register, requestBreak, requestRewardedBreak, setPauseReason, start]);
  const stateValue = useMemo<ArcadeRuntimeStateContextValue>(() => ({
    paused,
    pauseReasons,
    lastBreakpoint,
    terminalBreakpoint: lastBreakpoint !== 'none' && lastBreakpoint.point === 'game-over' ? lastBreakpoint : null,
  }), [lastBreakpoint, pauseReasons, paused]);

  useEffect(() => {
    // React StrictMode replays mount effects: setup → cleanup → setup. The
    // cleanup must therefore never destroy the live coordinator outright.
    const generation = ++effectGeneration.current;
    const syncVisibility = () => coordinator.setPauseReason('hidden', document.visibilityState !== 'visible');
    const onBlur = () => {
      const focusedElement = document.activeElement;
      if (focusedElement instanceof HTMLIFrameElement && document.hasFocus()) {
        try {
          // Focusing the same-origin BRC frame blurs the shell window without
          // leaving the page; the frame owns input and must stay playable.
          if (focusedElement.contentWindow?.location.origin === window.location.origin) return;
        } catch {
          // Cross-origin frames still count as leaving this page's focus.
        }
      }
      coordinator.setPauseReason('blur', true);
    };
    const onFocus = () => coordinator.setPauseReason('blur', false);

    // A replay starts with the pause ledger empty: nothing may leak from the
    // discarded first pass (a stale `hidden`/`blur` reason keeps the game
    // paused forever, which is the state that painted the veil over the stage).
    // Only the automatic reasons are replay-cleared; an explicit Theater
    // `'user'` reason intentionally survives a StrictMode replay.
    coordinator.setPauseReason('hidden', false);
    coordinator.setPauseReason('blur', false);
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      // Defer disposal one microtask so a StrictMode replay can supersede this
      // cleanup: the replay bumps `effectGeneration`, and only the newest pass
      // is allowed to dispose the coordinator.
      queueMicrotask(() => {
        if (effectGeneration.current === generation) coordinator.dispose();
      });
    };
  }, [coordinator]);

  return (
    <ArcadeRuntimeControlContext.Provider value={controlValue}>
      <ArcadeRuntimeStateContext.Provider value={stateValue}>
        <div
          className="arcade-runtime-provider"
          data-arcade-runtime-contract="nocharge-arcade-v1"
          data-arcade-paused={String(paused)}
          data-arcade-pause-reasons={pauseReasons.join(',')}
          data-h5-last-breakpoint={lastBreakpoint === 'none' ? 'none' : lastBreakpoint.point}
        >
          {children}
        </div>
      </ArcadeRuntimeStateContext.Provider>
    </ArcadeRuntimeControlContext.Provider>
  );
}

/** Stable control surface (register/start/pause/breaks/slug). Safe for game modules. */
export function useArcadeRuntimeControls(): ArcadeRuntimeControlContextValue | null {
  return useContext(ArcadeRuntimeControlContext);
}

/** Volatile pause/breakpoint state for Theater hosts. Re-renders on transitions. */
export function useArcadeRuntimeState(): ArcadeRuntimeStateContextValue | null {
  return useContext(ArcadeRuntimeStateContext);
}

/** Combined runtime context for Theater hosts (control + state). */
export function useArcadeRuntimeContext(): ArcadeRuntimeContextValue | null {
  const control = useContext(ArcadeRuntimeControlContext);
  const state = useContext(ArcadeRuntimeStateContext);
  return control && state ? { ...control, ...state } : null;
}

/**
 * Registers the game's own lifecycle actions with the page-level coordinator.
 * The two natural-end methods are wired directly to the dormant H5 adapter;
 * ordinary moves, playback ticks, and handoffs have no path to that adapter.
 */
export function useArcadeGameRuntime(
  actions: Pick<ArcadeGameRuntime, 'init' | 'start' | 'pause' | 'resume' | 'destroy'>,
): ArcadeGameRuntimeHandle {
  const context = useContext(ArcadeRuntimeControlContext);
  if (!context) throw new Error('Arcade game modules must be mounted inside ArcadeRuntimeProvider.');

  const actionsRef = useRef(actions);
  actionsRef.current = actions;
  const runtime = useMemo<ArcadeGameRuntime>(() => ({
    init: () => actionsRef.current.init(),
    start: () => actionsRef.current.start(),
    pause: (reason: ArcadePauseReason) => actionsRef.current.pause(reason),
    resume: () => actionsRef.current.resume(),
    destroy: () => actionsRef.current.destroy(),
    onRoundEnd: (event) => context.requestBreak('round-end', event),
    onGameOver: (event) => context.requestBreak('game-over', event),
  }), [context]);

  useEffect(() => context.register(runtime), [context, runtime]);
  const begin = useCallback(() => context.start(), [context]);
  return useMemo(() => ({
    ...runtime,
    begin,
    requestRewardedBreak: context.requestRewardedBreak,
    contentSlug: context.contentSlug,
    setPauseReason: context.setPauseReason,
  }), [runtime, begin, context.requestRewardedBreak, context.contentSlug, context.setPauseReason]);
}
