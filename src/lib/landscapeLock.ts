/**
 * Landscape lock for the Shattered Foil stage.
 *
 * The ported controller stores a "Prefer Landscape" choice, but inside the
 * shared Experience shell its own fullscreen button is redirected to immersive
 * mode, so `screen.orientation.lock()` was never reached. The stage now asks for
 * the lock itself when the experience opts in, using the same stored preference.
 *
 * Android Chrome only honours `lock()` while the document is fullscreen; every
 * other platform rejects or has no `lock()`, and iOS Safari has no orientation
 * API at all. All of that is a no-op here, never a thrown error.
 */

export const LANDSCAPE_PREFERENCE_KEY = 'shattered_foil_landscape_lock';

type OrientationLike = { lock?: (orientation: string) => Promise<void>; unlock?: () => void };

/** Reads the stored preference; absent storage means "prefer landscape". */
export function readLandscapePreference(key: string = LANDSCAPE_PREFERENCE_KEY): boolean {
  try {
    const stored = globalThis.localStorage?.getItem(key);
    return stored === null || stored === undefined ? true : stored !== 'false';
  } catch {
    return true;
  }
}

function orientationOf(target: object): OrientationLike | undefined {
  return (target as { screen?: { orientation?: OrientationLike } }).screen?.orientation;
}

let lockedByUs = false;

/**
 * Requests a landscape lock when the visitor prefers it.
 * Returns the outcome so tests and callers can reason about it without throwing.
 */
export async function requestLandscapeLock(options: {
  key?: string;
  screenTarget?: object;
} = {}): Promise<'locked' | 'declined' | 'unsupported' | 'failed'> {
  if (!readLandscapePreference(options.key)) return 'declined';
  const orientation = orientationOf(options.screenTarget ?? globalThis);
  if (!orientation?.lock) return 'unsupported';
  try {
    await orientation.lock('landscape');
    lockedByUs = true;
    return 'locked';
  } catch {
    return 'failed';
  }
}

/** Releases the lock only when this module acquired it. */
export function releaseLandscapeLock(screenTarget: object = globalThis): void {
  if (!lockedByUs) return;
  try {
    orientationOf(screenTarget)?.unlock?.();
  } catch {
    // Ignore: a browser that cannot unlock simply keeps its current rotation.
  }
  lockedByUs = false;
}

/** Test helper: clears the "we locked it" latch. */
export function resetLandscapeLock(): void {
  lockedByUs = false;
}

/**
 * Explicit, gesture-initiated orientation request (the toolbar toggle). Unlike
 * the preference-gated landscape entry above, this always attempts the lock for
 * whichever direction the visitor asked for and never reads the stored
 * preference. Returns the outcome so callers can run their own safe fallback;
 * it never throws. Android only honours lock() in fullscreen, so callers may
 * enter fullscreen first and retry — that is the caller's choice, not ours.
 */
export async function requestOrientationLock(
  orientation: 'landscape' | 'portrait',
  options: { screenTarget?: object } = {},
): Promise<'locked' | 'unsupported' | 'failed'> {
  const candidate = orientationOf(options.screenTarget ?? globalThis);
  if (!candidate?.lock) return 'unsupported';
  try {
    await candidate.lock(orientation);
    lockedByUs = true;
    return 'locked';
  } catch {
    return 'failed';
  }
}
