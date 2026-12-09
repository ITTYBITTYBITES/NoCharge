import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

/**
 * Shared expanded-stage capability for standard arcade games.
 *
 * Two expansion modes share one state machine:
 *
 * - `native`: the browser's Fullscreen API targets the element that wraps the
 *   game only, so any sibling ad slot is *not* part of the fullscreened subtree
 *   and therefore cannot cover a board or sit under a thumb. The browser hides
 *   the rest of the page while it is active.
 * - `fallback` (the expanded stage / theater option): a CSS viewport-fill state
 *   that reserves a bottom strip for the on-page inline banner, so the banner
 *   stays visible and well outside the play surface while the game takes the
 *   rest of the viewport. This is also what `enter()` falls back to when the
 *   browser refuses native fullscreen on a non-video element (iOS Safari, some
 *   embedded webviews).
 *
 * Both paths share one `active` flag and dataset contract
 * (`data-game-fullscreen="off|native|fallback"` on the stage and `<html>`).
 */

export type FullscreenMode = 'idle' | 'native' | 'fallback';

export interface GameFullscreenHandle {
  /** Enter fullscreen (native when permitted, otherwise the expanded fallback). */
  enter(): Promise<void>;
  /** Enter the expanded stage explicitly: full viewport minus the banner strip. */
  enterExpanded(): Promise<void>;
  /** Leave whichever fullscreen state is active. */
  exit(): Promise<void>;
  toggle(): Promise<void>;
  active: boolean;
  mode: FullscreenMode;
}

function nativeFullscreenElement(): Element | null {
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function nativeFullscreenSupported(element: HTMLElement | null): boolean {
  if (!element) return false;
  const candidate = element as HTMLElement & {
    requestFullscreen?: () => Promise<void>;
    webkitRequestFullscreen?: () => Promise<void>;
  };
  return typeof candidate.requestFullscreen === 'function' || typeof candidate.webkitRequestFullscreen === 'function';
}

async function requestNativeFullscreen(element: HTMLElement): Promise<boolean> {
  const candidate = element as HTMLElement & {
    requestFullscreen?: (options?: FullscreenOptions) => Promise<void>;
    webkitRequestFullscreen?: () => Promise<void>;
  };
  try {
    if (typeof candidate.requestFullscreen === 'function') {
      // `navigationUI: 'hide'` is intentionally omitted: it is a no-op for
      // non-video elements in most engines and throws in some.
      await candidate.requestFullscreen({ navigationUI: 'hide' });
      return true;
    }
    if (typeof candidate.webkitRequestFullscreen === 'function') {
      candidate.webkitRequestFullscreen();
      return nativeFullscreenElement() !== null;
    }
  } catch {
    // Denied, unsupported on this element, or blocked by a user-activation
    // policy — the caller falls back to the CSS viewport-fill state.
  }
  return false;
}

async function exitNativeFullscreen(): Promise<void> {
  const doc = document as Document & {
    exitFullscreen?: () => Promise<void>;
    webkitExitFullscreen?: () => Promise<void>;
  };
  try {
    if (typeof doc.exitFullscreen === 'function' && nativeFullscreenElement()) {
      await doc.exitFullscreen();
      return;
    }
    if (typeof doc.webkitExitFullscreen === 'function' && nativeFullscreenElement()) {
      doc.webkitExitFullscreen();
    }
  } catch {
    // Nothing to exit, or the engine refused; the CSS fallback is cleared below.
  }
}

export function useGameFullscreen(elementRef: { current: HTMLElement | null }): GameFullscreenHandle {
  const [mode, setMode] = useState<FullscreenMode>('idle');
  const modeRef = useRef<FullscreenMode>('idle');
  // The element that was fullscreened last, so a fallback exit can also be
  // wired to the same node even if the ref has since changed.
  const hostRef = useRef<HTMLElement | null>(null);

  const applyMode = useCallback((next: FullscreenMode) => {
    modeRef.current = next;
    const host = hostRef.current ?? elementRef.current;
    if (host) {
      host.dataset.gameFullscreen = next === 'idle' ? 'off' : next;
      // The fallback covers the viewport, so the page behind it must not scroll.
      if (next === 'fallback') {
        host.style.setProperty('--game-fallback-block-start', `${window.scrollY}px`);
      }
    }
    document.documentElement.dataset.gameFullscreen = next === 'idle' ? 'off' : next;
    setMode(next);
  }, [elementRef]);

  const exit = useCallback(async () => {
    const current = modeRef.current;
    if (current === 'idle') return;
    if (current === 'native' || nativeFullscreenElement()) await exitNativeFullscreen();
    applyMode('idle');
  }, [applyMode]);

  const enter = useCallback(async () => {
    const host = elementRef.current;
    if (!host) return;
    hostRef.current = host;
    if (modeRef.current === 'native') return;
    // Switching out of the expanded stage must release it first.
    if (modeRef.current !== 'idle') await exit();
    if (nativeFullscreenSupported(host) && (await requestNativeFullscreen(host))) {
      applyMode('native');
      return;
    }
    applyMode('fallback');
  }, [applyMode, exit, elementRef]);

  const enterExpanded = useCallback(async () => {
    const host = elementRef.current;
    if (!host) return;
    hostRef.current = host;
    if (modeRef.current === 'fallback') return;
    // Switching out of native fullscreen must release it first.
    if (modeRef.current !== 'idle') await exit();
    applyMode('fallback');
  }, [applyMode, exit, elementRef]);

  const toggle = useCallback(async () => {
    if (modeRef.current === 'idle') await enter();
    else await exit();
  }, [enter, exit]);

  // Keep React state in step with the browser: a user pressing Esc (or the
  // platform's own fullscreen control) leaves native fullscreen without going
  // through our toggle, and the button must not stay stuck in "Exit".
  useEffect(() => {
    const onChange = () => {
      if (!nativeFullscreenElement() && modeRef.current === 'native') applyMode('idle');
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, [applyMode]);

  // Esc inside the CSS fallback (native Esc is handled by the browser).
  useEffect(() => {
    if (mode === 'idle') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      void exit();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [exit, mode]);

  // A fallback stage must release the page scroll lock when it unmounts.
  useEffect(() => () => {
    if (modeRef.current === 'fallback') {
      document.documentElement.dataset.gameFullscreen = 'off';
    }
  }, []);

  return { enter, enterExpanded, exit, toggle, active: mode !== 'idle', mode };
}

/**
 * The visible controls. Rendered inside the game stage so they move with the
 * game and stay outside the ad slot. Each is a real `<button>` with an
 * `aria-pressed` state and a keyboard-accessible label. "Expand" targets the
 * banner-preserving expanded stage; "Full screen" targets native Fullscreen and
 * falls back to the expanded stage when the engine refuses it. Both are
 * pointer-triggered affordances: the click must not also reach a board or pad
 * underneath the chrome.
 */
export function GameExpandButton({ handle }: { handle: GameFullscreenHandle }) {
  const { active, mode, enterExpanded, exit } = handle;
  const expanded = active && mode === 'fallback';
  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
  };
  return (
    <button
      type="button"
      className="game-fullscreen-toggle"
      data-game-expand-toggle
      data-game-fullscreen-mode={mode}
      aria-pressed={expanded}
      aria-label={expanded ? 'Exit expanded stage' : 'Expand stage'}
      title={expanded ? 'Return to the normal stage (Esc)' : 'Expand the stage and keep the page banner visible (Esc)'}
      onPointerDown={onPointerDown}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void (expanded ? exit() : enterExpanded());
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        {expanded ? (
          <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" />
        ) : (
          <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
        )}
      </svg>
      <span>{expanded ? 'Collapse' : 'Expand'}</span>
    </button>
  );
}

export function GameFullscreenButton({ handle }: { handle: GameFullscreenHandle }) {
  const { active, mode, enter, exit } = handle;
  const native = active && mode === 'native';
  // Fullscreen is a pointer-triggered affordance; stop the click from also
  // reaching a board or pad underneath the chrome.
  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
  };
  return (
    <button
      type="button"
      className="game-fullscreen-toggle"
      data-game-fullscreen-toggle
      data-game-fullscreen-mode={mode}
      aria-pressed={native}
      aria-label={native ? 'Exit full screen' : 'Enter full screen'}
      title={native ? 'Exit full screen (Esc)' : 'Enter full screen'}
      onPointerDown={onPointerDown}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void (native ? exit() : enter());
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        {native ? (
          <path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6" />
        ) : (
          <path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6" />
        )}
      </svg>
      <span>{native ? 'Exit full screen' : 'Full screen'}</span>
    </button>
  );
}
