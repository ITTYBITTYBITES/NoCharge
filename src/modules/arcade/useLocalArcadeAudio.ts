import { useCallback } from 'react';
import { stopArcadeAudioTones, useArcadeAudio } from './ArcadeAudioContext';

/**
 * Backward-compatible shim over the singleton `ArcadeAudioContext` (PR 1).
 *
 * Return shape is unchanged for existing callers
 * (`{ enabled, toggle, play, pause, resume, destroy }`), including the legacy
 * `play(frequency, delay, duration, type)` signature. One deliberate behavior
 * change: `destroy()` now only stops in-flight tones — it does not close the
 * shared AudioContext and does not reset global `enabled`/`muted`, so sound
 * state survives game swaps. All callbacks keep stable identities.
 */
export function useLocalArcadeAudio() {
  const audio = useArcadeAudio();
  const destroy = useCallback(() => stopArcadeAudioTones(), []);
  return {
    enabled: audio.enabled,
    toggle: audio.toggle,
    play: audio.play,
    pause: audio.pause,
    resume: audio.resume,
    destroy,
  };
}
