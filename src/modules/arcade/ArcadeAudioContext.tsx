import { createContext, useContext, useMemo, useSyncExternalStore, type PropsWithChildren, type ReactNode } from 'react';

/**
 * Singleton Web Audio for Arcade (PR 1 foundation, docs/arcade-theater-upgrade-plan.md §3.7).
 *
 * One lazily-created AudioContext serves every game. It is never created during
 * render/prerender (autoplay-policy safe) and never closed on a game swap —
 * only page unload releases it. Global state is `enabled` (opt-in, default off,
 * matching the legacy per-game hook) plus `muted`, persisted under
 * `nocharge:arcade-audio-muted` (failure to read/write = not muted, play continues).
 * Sound is audible only when `enabled && !muted`.
 *
 * The React provider is optional in this slice: `useArcadeAudio()` falls back to
 * the same module-level store when no provider is mounted, so the legacy
 * `useLocalArcadeAudio` shim keeps working with zero wiring changes. PR 2 mounts
 * `ArcadeAudioProvider` in the Theater host.
 */
export const ARCADE_AUDIO_MUTED_KEY = 'nocharge:arcade-audio-muted';

export type ArcadeAudioToneName =
  | 'tap'
  | 'select'
  | 'correct'
  | 'wrong'
  | 'win'
  | 'lose';

export interface ArcadeAudioState {
  /** Per-game opt-in switch (legacy semantics). Default false. */
  enabled: boolean;
  /** Global mute persisted under ARCADE_AUDIO_MUTED_KEY. Default false. */
  muted: boolean;
}

export interface ArcadeAudioApi extends ArcadeAudioState {
  /** Effective audibility: `enabled && !muted`. */
  audible: boolean;
  /** Legacy toggle: flips `enabled`, resuming/suspending the shared context. */
  toggle(): void;
  /** Flips the persisted global mute. */
  toggleMute(): void;
  /**
   * Play a named preset (`play('correct')`) or a legacy tone
   * (`play(440, delaySeconds, durationSeconds, type)` — the exact signature
   * existing modules already call). No-op unless audible.
   */
  play(name: ArcadeAudioToneName): void;
  play(frequency?: number, delay?: number, duration?: number, type?: OscillatorType): void;
  /** Suspend the shared context (visibility/blur/user pause). */
  pause(): void;
  /** Resume the shared context when audible. */
  resume(): void;
  /** Stop in-flight tones without closing the context or changing state (swap-safe). */
  stopTones(): void;
}

const SERVER_SNAPSHOT: ArcadeAudioState = { enabled: false, muted: false };

function readMutedPref(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(ARCADE_AUDIO_MUTED_KEY) === 'true';
  } catch {
    return false;
  }
}

function persistMutedPref(muted: boolean): void {
  try {
    window.localStorage.setItem(ARCADE_AUDIO_MUTED_KEY, String(muted));
  } catch { /* Blocked storage: mute stays in-memory for this page only. */ }
}

/** Current persisted mute (fresh read) — used by the haptics gate in ArcadeJuice. */
export function isArcadeAudioMuted(): boolean {
  return readMutedPref();
}

let snapshot: ArcadeAudioState = { enabled: false, muted: readMutedPref() };
const listeners = new Set<() => void>();
let storageListenerAttached = false;

function notify(): void {
  for (const listener of listeners) listener();
}

function setSnapshot(next: ArcadeAudioState): void {
  if (snapshot.enabled === next.enabled && snapshot.muted === next.muted) return;
  snapshot = next;
  notify();
}

function onStorage(event: StorageEvent): void {
  if (event.key !== ARCADE_AUDIO_MUTED_KEY) return;
  setSnapshot({ enabled: snapshot.enabled, muted: event.newValue === 'true' });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!storageListenerAttached && typeof window !== 'undefined') {
    storageListenerAttached = true;
    window.addEventListener('storage', onStorage);
  }
  return () => { listeners.delete(listener); };
}

function getSnapshot(): ArcadeAudioState {
  return snapshot;
}

function getServerSnapshot(): ArcadeAudioState {
  return SERVER_SNAPSHOT;
}

/* --- Shared AudioContext (lazy; created only from user-gesture-driven calls) --- */

let sharedContext: AudioContext | null = null;
const activeOscillators = new Set<OscillatorNode>();

function getSharedContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedContext) return sharedContext;
  const AudioCtor = window.AudioContext
    ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (typeof AudioCtor !== 'function') return null;
  try {
    sharedContext = new AudioCtor();
    return sharedContext;
  } catch {
    return null;
  }
}

/** Stop every in-flight tone. Deliberately does NOT close the shared context. */
export function stopArcadeAudioTones(): void {
  for (const oscillator of activeOscillators) {
    try { oscillator.stop(); } catch { /* The tone may already have ended. */ }
    try { oscillator.disconnect(); } catch { /* Already disconnected. */ }
  }
  activeOscillators.clear();
}

function suspendShared(): void {
  if (sharedContext?.state === 'running') void sharedContext.suspend().catch(() => {});
}

function resumeShared(): void {
  const context = sharedContext;
  if (context?.state === 'suspended') void context.resume().catch(() => {});
}

export function toggleArcadeAudio(): void {
  if (snapshot.enabled) {
    setSnapshot({ enabled: false, muted: snapshot.muted });
    stopArcadeAudioTones();
    suspendShared();
    return;
  }
  const context = getSharedContext();
  if (!context) return;
  setSnapshot({ enabled: true, muted: snapshot.muted });
  void context.resume().catch(() => {});
}

export function toggleArcadeAudioMute(): void {
  const muted = !snapshot.muted;
  persistMutedPref(muted);
  setSnapshot({ enabled: snapshot.enabled, muted });
  if (muted) {
    stopArcadeAudioTones();
    suspendShared();
  } else if (snapshot.enabled) {
    resumeShared();
  }
}

/** Legacy/enabled tone synthesis — identical envelope to the former per-game hook. */
function playTone(frequency = 440, delay = 0, duration = 0.15, type: OscillatorType = 'sine'): void {
  if (!snapshot.enabled || snapshot.muted) return;
  if (!Number.isFinite(frequency) || frequency <= 0) return;
  const context = getSharedContext();
  if (!context) return;
  void context.resume().catch(() => {});
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime + Math.max(0, delay);
  const safeDuration = Math.max(0.04, duration);
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.052, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + safeDuration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  activeOscillators.add(oscillator);
  oscillator.onended = () => {
    activeOscillators.delete(oscillator);
    try { oscillator.disconnect(); } catch { /* Already disconnected. */ }
    try { gain.disconnect(); } catch { /* Already disconnected. */ }
  };
  oscillator.start(now);
  oscillator.stop(now + safeDuration + 0.02);
}

const TONE_PRESETS: Record<Exclude<ArcadeAudioToneName, 'win'>, [number, number, number, OscillatorType]> = {
  tap: [440, 0, 0.06, 'sine'],
  select: [330, 0, 0.08, 'sine'],
  correct: [659.25, 0, 0.12, 'triangle'],
  wrong: [196, 0, 0.15, 'sine'],
  lose: [220, 0, 0.2, 'triangle'],
};

export function playArcadeTone(): void;
export function playArcadeTone(name: ArcadeAudioToneName): void;
export function playArcadeTone(frequency?: number, delay?: number, duration?: number, type?: OscillatorType): void;
export function playArcadeTone(
  nameOrFrequency?: ArcadeAudioToneName | number,
  delay = 0,
  duration = 0.15,
  type: OscillatorType = 'sine',
): void {
  if (typeof nameOrFrequency === 'string') {
    if (nameOrFrequency === 'win') {
      playTone(440, 0, 0.11, 'triangle');
      playTone(554.37, 0.075, 0.11, 'triangle');
      playTone(659.25, 0.15, 0.12, 'triangle');
      playTone(880, 0.23, 0.2, 'triangle');
      return;
    }
    const preset = TONE_PRESETS[nameOrFrequency];
    if (preset) playTone(...preset);
    return;
  }
  playTone(nameOrFrequency ?? 440, delay, duration, type);
}

export function pauseArcadeAudio(): void {
  suspendShared();
}

export function resumeArcadeAudio(): void {
  if (snapshot.enabled && !snapshot.muted) resumeShared();
}

const MODULE_API = {
  toggle: toggleArcadeAudio,
  toggleMute: toggleArcadeAudioMute,
  play: playArcadeTone,
  pause: pauseArcadeAudio,
  resume: resumeArcadeAudio,
  stopTones: stopArcadeAudioTones,
} as const;

const ArcadeAudioReactContext = createContext<ArcadeAudioApi | null>(null);

/**
 * Singleton provider for PR 2's Theater host. Mounting it creates no
 * AudioContext and reads no storage beyond the mute pref — safe for prerender.
 */
export function ArcadeAudioProvider({ children }: PropsWithChildren): ReactNode {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const api = useMemo<ArcadeAudioApi>(() => ({
    ...state,
    audible: state.enabled && !state.muted,
    ...MODULE_API,
  }), [state]);
  return <ArcadeAudioReactContext.Provider value={api}>{children}</ArcadeAudioReactContext.Provider>;
}

/**
 * Shared audio hook. Works with or without `ArcadeAudioProvider` (same module
 * store either way) so existing modules need no wiring changes in PR 1.
 */
export function useArcadeAudio(): ArcadeAudioApi {
  const provided = useContext(ArcadeAudioReactContext);
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const fallback = useMemo<ArcadeAudioApi>(() => ({
    ...state,
    audible: state.enabled && !state.muted,
    ...MODULE_API,
  }), [state]);
  return provided ?? fallback;
}
