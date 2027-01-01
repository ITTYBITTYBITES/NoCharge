# Sound design

NoCharge audio is small, procedural, and opt-in. Every audible sample is synthesized at runtime
with the Web Audio API: there are no recordings, music loops, downloaded media, speech calls, or
third-party audio samples. The public product description is **procedural soundscapes**, not
field recordings. `prefers-reduced-motion` changes visual motion only; sound has its own controls.

## Current audio surfaces (V2)

- **Ambient Mixer tool** (`src/modules/tools/AmbientMixer.tsx`, `/tools/ambient-mixer/`): four
  synthesized textures — Meadow air (soft filtered noise with two quiet sustained tones), Flowing
  stream (brighter filtered-noise texture with a slow low tone), Night field (a low noise bed and
  sparse steady oscillator tones), and Soft tones (slowly detuned sine chords). Playback begins
  only after an explicit Play press; the page loads no audio file or stream. It offers a labeled
  Soundscape selector, a labeled 0–100 volume, and a Mute that keeps playback running silently.
  State is session-only (optional `?scene=` and `?vol=` URL parameters); nothing is written to
  local storage. Status changes are announced in a live region.
- **Arcade game tones** (`src/modules/arcade/useLocalArcadeAudio.ts`): a shared hook for the
  clean-room arcade modules. Sound is off by default and starts only when the player toggles it
  on; each event is a short synthesized tone (sine/triangle oscillator with a soft attack and
  decay). Game pause suspends the audio context and resume restores it only if the player had
  enabled sound. Unmount stops all tones and closes the context. The preference is module state,
  not a storage key.

- **Barn Road Chronicles** (`src/modules/experiences/initBarnRoadGame.js`, `/experiences/barn-road-chronicles/`): procedural Web Audio `SoundEngine` (filtered-noise rain, 60 Hz hum, radio static, mechanical clicks, chimes) with zero downloaded audio files; story dialogue is delivered via in-game subtitles.

No other V2 module creates audio nodes. The V1 ambient engine (`audio/*` modules, AudioWorklet
noise source, ten-soundscape catalogue, `nocharge:pref:*` audio keys, per-game
`shared/audio/play()` events) is retired; its history is in
[`ARCHIVE_V1_NOTES.md`](./ARCHIVE_V1_NOTES.md).

## Policy (durable)

- Procedural synthesis only: no recordings, loops, impulse responses, or downloaded media.
- Nothing autoplays. Audio starts only after a user gesture (Play, or the in-game sound toggle).
- A visible mute/off control is always available; mute and zero volume stay silent.
- Live status announcements and essential feedback never depend on audio — every audible event has
  a visual counterpart (placement state, animation, result panel, status line).
- Calm by construction: soft attacks and decays, low volumes, sparse event timing; no notification
  beeps, no stingers, no loss-aversion sounds.
- Rapid input never queues a backlog of tones ahead of a result cue.
- Storage and privacy: audio state never leaves the session; the Privacy page's key list stays
  accurate (see [`MONITORING.md`](./MONITORING.md) and `/privacy/`).

## Verification

- `npm run test:ambient-mixer` renders the tool server-side and unit-tests its engine (node
  graph, mute, volume ramp, safe teardown) without browser globals.
- `npm run test:ambient-mixer-browser` drives the mounted tool in Chromium.
- `npm test` covers the game-lifecycle pause/resume paths that suspend and restore audio.
