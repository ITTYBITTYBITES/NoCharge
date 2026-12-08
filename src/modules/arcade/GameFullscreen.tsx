import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

/**
 * Shared full-screen capability for standard arcade games.
 *
 * Native Fullscreen targets the element that wraps the game only, so any
 * sibling ad slot is *not* part of the fullscreened subtree and therefore
 * cannot cover a board or sit under a thumb. When the browser refuses native
 * fullscreen on a non-video element (iOS Safari, some embedded webviews) the
 * component falls back to a CSS viewport-fill state, which is why both paths
 * share one `active` flag and one toggle control.
 */

export type FullscreenMode = 'idle' | 'native' | 'fallback';

export interface GameFullscreenHandle {
  /** Enter fullscreen (native when permitted, otherwise the CSS fallback). */
  enter(): Promise<void>;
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

  const enter = useCallback(async () => {
    const host = elementRef.current;
    if (!host) return;
    hostRef.current = host;
    if (modeRef.current !== 'idle') return;
    if (nativeFullscreenSupported(host) && (await requestNativeFullscreen(host))) {
      applyMode('native');
      return;
    }
    applyMode('fallback');
  }, [applyMode, elementRef]);

  const exit = useCallback(async () => {
    const current = modeRef.current;
    if (current === 'idle') return;
    if (current === 'native' || nativeFullscreenElement()) await exitNativeFullscreen();
    applyMode('idle');
  }, [applyMode]);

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

  return { enter, exit, toggle, active: mode !== 'idle', mode };
}

/**
 * The visible control. Rendered inside the game stage so it moves with the
 * game and stays outside the ad slot. It is a real `<button>` with an
 * `aria-pressed` state and a keyboard-accessible label.
 */
export function GameFullscreenButton({ handle }: { handle: GameFullscreenHandle }) {
  const { active, mode, toggle } = handle;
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
      aria-pressed={active}
      aria-label={active ? 'Exit full screen' : 'Enter full screen'}
      title={active ? 'Exit full screen (Esc)' : 'Enter full screen'}
      onPointerDown={onPointerDown}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void toggle();
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        {active ? (
          <path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6" />
        ) : (
          <path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6" />
        )}
      </svg>
      <span>{active ? 'Exit full screen' : 'Full screen'}</span>
    </button>
  );
}
