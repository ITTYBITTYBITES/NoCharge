import { useCallback, useEffect, useMemo, useSyncExternalStore, type CSSProperties, type PropsWithChildren, type ReactNode } from 'react';
import { isArcadeAudioMuted } from './ArcadeAudioContext';

/**
 * Juice preference + haptics for Arcade (PR 1 foundation,
 * docs/arcade-theater-upgrade-plan.md §3.7).
 *
 * Preference persists under `nocharge:arcade-juice` (`'on'`/`'off'`, absent = on).
 * `prefers-reduced-motion: reduce` is a hard override: effective juice is always
 * off there regardless of the stored preference. `useArcadeJuice()` mirrors the
 * effective state onto `<html data-juice="on|off">` so arcade-scoped CSS can gate
 * motion with `[data-juice="on"]` inside `@media (prefers-reduced-motion:
 * no-preference)`. Juice never gates logic timers — it only controls cosmetic
 * CSS animation classes (`.arcade-juice-pop` etc. in styles.css) and haptics.
 */
export const ARCADE_JUICE_KEY = 'nocharge:arcade-juice';
export const ARCADE_JUICE_CHANGE_EVENT = 'nocharge:arcade-juice-change';
export const MAX_JUICE_PARTICLES = 24;
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export type ArcadeJuiceValue = 'on' | 'off';

export interface ArcadeJuiceApi {
  /** Stored preference, before the reduced-motion override. */
  storedEnabled: boolean;
  /** Effective state after the reduced-motion hard override. */
  enabled: boolean;
  juice: ArcadeJuiceValue;
  reducedMotion: boolean;
  toggle(): void;
  setEnabled(next: boolean): void;
}

interface JuiceSnapshot {
  storedEnabled: boolean;
  reducedMotion: boolean;
}

const SERVER_SNAPSHOT: JuiceSnapshot = { storedEnabled: true, reducedMotion: false };

function readStoredJuice(): boolean {
  try {
    return typeof window === 'undefined' || window.localStorage.getItem(ARCADE_JUICE_KEY) !== 'off';
  } catch {
    return true;
  }
}

function persistJuice(enabled: boolean): void {
  try {
    window.localStorage.setItem(ARCADE_JUICE_KEY, enabled ? 'on' : 'off');
  } catch { /* Blocked storage: preference stays in-memory for this page only. */ }
}

function queryReducedMotion(): boolean {
  try {
    return typeof window !== 'undefined' && window.matchMedia(REDUCED_MOTION_QUERY).matches;
  } catch {
    return false;
  }
}

let snapshot: JuiceSnapshot = { storedEnabled: readStoredJuice(), reducedMotion: queryReducedMotion() };
const listeners = new Set<() => void>();
let browserListenersAttached = false;
let mediaQuery: MediaQueryList | null = null;

function notify(): void {
  for (const listener of listeners) listener();
}

function setSnapshot(next: JuiceSnapshot): void {
  if (snapshot.storedEnabled === next.storedEnabled && snapshot.reducedMotion === next.reducedMotion) return;
  snapshot = next;
  notify();
}

function onStorage(event: StorageEvent): void {
  if (event.key !== ARCADE_JUICE_KEY) return;
  setSnapshot({ storedEnabled: event.newValue !== 'off', reducedMotion: snapshot.reducedMotion });
}

function onMediaChange(event: MediaQueryListEvent): void {
  setSnapshot({ storedEnabled: snapshot.storedEnabled, reducedMotion: event.matches });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!browserListenersAttached && typeof window !== 'undefined') {
    browserListenersAttached = true;
    window.addEventListener('storage', onStorage);
    try {
      mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
      mediaQuery.addEventListener('change', onMediaChange);
    } catch { mediaQuery = null; }
  }
  return () => { listeners.delete(listener); };
}

function getSnapshot(): JuiceSnapshot {
  return snapshot;
}

function getServerSnapshot(): JuiceSnapshot {
  return SERVER_SNAPSHOT;
}

/**
 * Set the stored preference. No-op under reduced motion (hard override):
 * the effective state stays off and the stored value is left untouched.
 */
function setJuiceEnabled(next: boolean): void {
  if (queryReducedMotion()) return;
  persistJuice(next);
  setSnapshot({ storedEnabled: next, reducedMotion: snapshot.reducedMotion });
  try {
    window.dispatchEvent(new Event(ARCADE_JUICE_CHANGE_EVENT));
  } catch { /* Non-browser environment: module store already updated. */ }
}

export function useArcadeJuice(): ArcadeJuiceApi {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const enabled = state.storedEnabled && !state.reducedMotion;

  useEffect(() => {
    document.documentElement.dataset.juice = enabled ? 'on' : 'off';
  }, [enabled]);

  useEffect(() => () => {
    delete document.documentElement.dataset.juice;
  }, []);

  const setEnabled = useCallback((next: boolean) => setJuiceEnabled(next), []);
  const toggle = useCallback(() => setJuiceEnabled(!snapshot.storedEnabled), []);

  return useMemo<ArcadeJuiceApi>(() => ({
    storedEnabled: state.storedEnabled,
    reducedMotion: state.reducedMotion,
    enabled,
    juice: enabled ? 'on' : 'off',
    toggle,
    setEnabled,
  }), [enabled, setEnabled, state.reducedMotion, state.storedEnabled, toggle]);
}

/**
 * Optional wrapper for PR 2's Theater root: renders `data-juice` on its own
 * element (the hook also mirrors it onto `<html>`). Not mounted in PR 1.
 */
export function ArcadeJuiceRoot({ children }: PropsWithChildren): ReactNode {
  const { juice } = useArcadeJuice();
  return <div data-juice={juice} style={{ display: 'contents' }}>{children}</div>;
}

/* --- Haptics: subtle, opt-in, never throws --- */

export type JuiceHapticKind = 'tap' | 'confirm';

const HAPTIC_PATTERNS: Record<JuiceHapticKind, number> = {
  tap: 10,
  confirm: 15,
};

/**
 * Fire a 10–15ms vibration tap. Clean no-op on desktop/unsupported browsers,
 * under reduced motion, when juice is off, or when audio is globally muted.
 * Returns whether a vibration was requested.
 */
export function vibrateJuice(kind: JuiceHapticKind = 'tap'): boolean {
  try {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
    if (typeof navigator.vibrate !== 'function') return false;
    if (queryReducedMotion()) return false;
    if (!readStoredJuice()) return false;
    if (isArcadeAudioMuted()) return false;
    return navigator.vibrate(HAPTIC_PATTERNS[kind]) !== false;
  } catch {
    return false;
  }
}

export function useJuiceHaptics(): { tap(): boolean; confirm(): boolean; vibrate(kind?: JuiceHapticKind): boolean } {
  const tap = useCallback(() => vibrateJuice('tap'), []);
  const confirm = useCallback(() => vibrateJuice('confirm'), []);
  return useMemo(() => ({ tap, confirm, vibrate: vibrateJuice }), [confirm, tap]);
}

/* --- Particles: CSS-only, deterministic, capped at MAX_JUICE_PARTICLES nodes --- */

export function JuiceParticles({ count = 12 }: { count?: number }): ReactNode {
  const safeCount = Math.max(0, Math.min(MAX_JUICE_PARTICLES, Math.floor(count) || 0));
  if (safeCount === 0) return null;
  return (
    <span className="arcade-juice-particles" aria-hidden="true">
      {Array.from({ length: safeCount }, (_, index) => {
        // Deterministic golden-angle spread — no randomness, stable across renders.
        const angle = (index * 137.508 * Math.PI) / 180;
        const distance = 18 + ((index * 13) % 31);
        const style = {
          '--juice-x': `${Math.round(Math.cos(angle) * distance)}px`,
          '--juice-y': `${Math.round(Math.sin(angle) * distance)}px`,
        } as CSSProperties;
        return <span key={index} className="arcade-juice-particle" style={style} />;
      })}
    </span>
  );
}
