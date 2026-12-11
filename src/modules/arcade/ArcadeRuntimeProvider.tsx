import { recordRecentPlay } from '../../lib/recentPlay';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { h5GamesAdsAdapter, previewRewardAdapter } from '../../integrations/advertising';
import type {
  ArcadeBreakEvent,
  ArcadeBreakPoint,
  ArcadeGameRuntime,
  ArcadePauseReason,
} from '../../content/schemas';
import { ArcadeRuntimeCoordinator } from './runtime';

interface ArcadeRuntimeContextValue {
  register(runtime: ArcadeGameRuntime): () => void;
  start(): void;
  requestBreak(point: ArcadeBreakPoint, event: ArcadeBreakEvent): Promise<void>;
  requestRewardedBreak(name: string, grant: () => void): Promise<void>;
}

export interface ArcadeGameRuntimeHandle extends ArcadeGameRuntime {
  /** Requests the coordinator to dispatch the lifecycle start action when unpaused. */
  begin(): void;
  requestRewardedBreak(name: string, grant: () => void): Promise<void>;
}

const ArcadeRuntimeContext = createContext<ArcadeRuntimeContextValue | null>(null);

export function ArcadeRuntimeProvider({
  contentId,
  allowedBreakpoints,
  children,
}: PropsWithChildren<{
  contentId: string;
  allowedBreakpoints: readonly ArcadeBreakPoint[];
}>) {
  const [paused, setPaused] = useState(false);
  const [lastBreakpoint, setLastBreakpoint] = useState<ArcadeBreakPoint | 'none'>('none');
  const coordinatorRef = useRef<ArcadeRuntimeCoordinator | null>(null);
  if (!coordinatorRef.current) {
    coordinatorRef.current = new ArcadeRuntimeCoordinator({
      contentId,
      allowedBreakpoints,
      adapter: import.meta.env.DEV ? previewRewardAdapter : h5GamesAdsAdapter,
      onBreakpoint: setLastBreakpoint,
      onPauseStateChange: setPaused,
    });
  }
  const coordinator = coordinatorRef.current;
  const effectGeneration = useRef(0);
  const register = useCallback((runtime: ArcadeGameRuntime) => coordinator.register({
    ...runtime,
    start() {
      runtime.start();
      // BRC begins its runtime on mount; it records its real entry separately.
      if (contentId.startsWith('arcade-')) recordRecentPlay(contentId);
    },
  }), [coordinator, contentId]);
  const start = useCallback(() => coordinator.start(), [coordinator]);
  const requestBreak = useCallback(async (point: ArcadeBreakPoint, event: ArcadeBreakEvent) => {
    await coordinator.requestBreak(point, event);
  }, [coordinator]);
  const requestRewardedBreak = useCallback((name: string, grant: () => void) => coordinator.requestRewardedBreak(name, grant), [coordinator]);
  const contextValue = useMemo(() => ({ register, start, requestBreak, requestRewardedBreak }), [register, start, requestBreak, requestRewardedBreak]);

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
    <ArcadeRuntimeContext.Provider value={contextValue}>
      <div
        className="arcade-runtime-provider"
        data-arcade-runtime-contract="nocharge-arcade-v1"
        data-arcade-paused={String(paused)}
        data-h5-last-breakpoint={lastBreakpoint}
      >
        {children}
      </div>
    </ArcadeRuntimeContext.Provider>
  );
}

/**
 * Registers the game's own lifecycle actions with the page-level coordinator.
 * The two natural-end methods are wired directly to the dormant H5 adapter;
 * ordinary moves, playback ticks, and handoffs have no path to that adapter.
 */
export function useArcadeGameRuntime(
  actions: Pick<ArcadeGameRuntime, 'init' | 'start' | 'pause' | 'resume' | 'destroy'>,
): ArcadeGameRuntimeHandle {
  const context = useContext(ArcadeRuntimeContext);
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
  return useMemo(() => ({ ...runtime, begin, requestRewardedBreak: context.requestRewardedBreak }), [runtime, begin, context.requestRewardedBreak]);
}
