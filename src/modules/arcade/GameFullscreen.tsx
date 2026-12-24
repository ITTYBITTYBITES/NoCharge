import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type MutableRefObject, type ReactNode } from 'react';
import { useT } from '../../i18n/useT';

/** Arcade-only viewport mode. Keep the existing fallback dataset contract so
 * the sibling inline banner can reserve its own strip outside the play area. */
export type FullscreenMode = 'idle' | 'fallback';

export interface GameFullscreenHandle {
  toggle(): void;
  active: boolean;
  mode: FullscreenMode;
}

export function useGameFullscreen(elementRef: { current: HTMLElement | null }): GameFullscreenHandle {
  const [mode, setMode] = useState<FullscreenMode>('idle');
  const modeRef = useRef<FullscreenMode>('idle');
  const savedScroll = useRef<{ left: number; top: number } | null>(null);

  const applyMode = useCallback((next: FullscreenMode) => {
    if (next === 'fallback' && modeRef.current === 'idle') {
      savedScroll.current = { left: window.scrollX, top: window.scrollY };
    }
    modeRef.current = next;
    const host = elementRef.current;
    if (host) host.dataset.gameFullscreen = next === 'idle' ? 'off' : next;
    document.documentElement.dataset.gameFullscreen = next === 'idle' ? 'off' : next;
    // Taking a tall stage out of document flow can clamp the page scroll. Do
    // not rely on browser anchoring to recover it after restoring normal flow.
    if (next === 'idle' && savedScroll.current) {
      window.scrollTo({ ...savedScroll.current, behavior: 'instant' });
      savedScroll.current = null;
    }
    setMode(next);
  }, [elementRef]);

  const toggle = useCallback(() => {
    if (!elementRef.current) return;
    applyMode(modeRef.current === 'idle' ? 'fallback' : 'idle');
  }, [applyMode, elementRef]);

  useEffect(() => {
    if (mode === 'idle') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      applyMode('idle');
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [applyMode, mode]);

  useEffect(() => () => {
    if (modeRef.current === 'fallback') document.documentElement.dataset.gameFullscreen = 'off';
  }, []);

  return { toggle, active: mode !== 'idle', mode };
}

interface ArcadeFullscreenState extends GameFullscreenHandle {
  /** The stage that owns the expanded viewport mode. */
  stageRef: MutableRefObject<HTMLDivElement | null>;
}

const ArcadeFullscreenContext = createContext<ArcadeFullscreenState | null>(null);

/**
 * Shares one fullscreen mode between the stage and its siblings.
 *
 * The below-stage banner lives outside `ArcadeGameStage` in the page template,
 * so it cannot read the stage's local state. This scope owns the state once and
 * lets a banner decide whether it should exist at all while the stage is
 * expanded, instead of leaving a hidden creative mounted behind a CSS rule.
 */
export function ArcadeFullscreenScope({ children }: { children: ReactNode }): ReactNode {
  const stageRef = useRef<HTMLDivElement>(null);
  const handle = useGameFullscreen(stageRef);
  const { active, mode, toggle } = handle;
  const value = useMemo<ArcadeFullscreenState>(() => ({ active, mode, toggle, stageRef }), [active, mode, toggle]);
  return <ArcadeFullscreenContext.Provider value={value}>{children}</ArcadeFullscreenContext.Provider>;
}

/** The scope when one exists. Outside a scope the caller keeps its own state. */
export function useArcadeFullscreenContext(): ArcadeFullscreenState | null {
  return useContext(ArcadeFullscreenContext);
}

/** The control stays with the stage, outside the banner and game input area. */
export function GameFullscreenButton({ handle }: { handle: GameFullscreenHandle }) {
  const { active, mode, toggle } = handle;
  const { t } = useT();
  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => event.stopPropagation();
  return (
    <button
      type="button"
      className="game-fullscreen-toggle"
      data-game-fullscreen-toggle
      data-game-fullscreen-mode={mode}
      aria-pressed={active}
      aria-label={t(active ? 'arcade.fullscreen.exit' : 'arcade.fullscreen.enter')}
      title={t(active ? 'arcade.fullscreen.exitTitle' : 'arcade.fullscreen.enterTitle')}
      onPointerDown={onPointerDown}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggle();
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        {active ? (
          <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
        ) : (
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        )}
      </svg>
      <span>{t(active ? 'arcade.fullscreen.exit' : 'arcade.fullscreen.short')}</span>
    </button>
  );
}
