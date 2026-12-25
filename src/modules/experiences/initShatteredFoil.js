import { createItemFlip } from './itemFlip';
import { evaluateAutoComplete, findFoundationMove } from './shatteredFoilAutoComplete';
// Adapted from publisher source; see docs/EXPERIENCE-MIGRATION-AUDIT.md.
export function initShatteredFoil(root, onPlay = () => {}) {
  let disposed = false;
  const cleanup = [], timers = new Set(), frames = new Set();
  const listen = (target, type, handler, options) => {
    target.addEventListener(type, handler, options);
    cleanup.push(() => target.removeEventListener(type, handler, options));
  };
  const document = new Proxy(globalThis.document, { get(target, key) {
    if (key === 'body' || key === 'documentElement') return root;
    if (key === 'getElementById') return id => root.querySelector('[id="' + id + '"]');
    if (key === 'querySelector') return selector => root.querySelector(selector);
    if (key === 'querySelectorAll') return selector => root.querySelectorAll(selector);
    if (key === 'addEventListener') return (type, handler, options) => listen(target, type, handler, options);
    const value = Reflect.get(target, key, target);
    return typeof value === 'function' ? value.bind(target) : value;
  }});
  const window = new Proxy(globalThis.window, { get(target, key) {
    if (key === 'addEventListener') return (type, handler, options) => listen(target, type, handler, options);
    const value = Reflect.get(target, key, target);
    return typeof value === 'function' ? value.bind(target) : value;
  }});
  const setTimeout = (fn, ms) => { const id = globalThis.setTimeout(() => { timers.delete(id); if (!disposed) fn(); }, ms); timers.add(id); return id; };
  const setInterval = (fn, ms) => { const id = globalThis.setInterval(() => { if (!disposed) fn(); }, ms); timers.add(id); return id; };
  const requestAnimationFrame = fn => { const id = globalThis.requestAnimationFrame(time => { frames.delete(id); if (!disposed) fn(time); }); frames.add(id); return id; };

    // --- 1. MODAL CONTROLLERS ---
    function openModal(id) {
      var openModals = document.querySelectorAll('.modal-overlay.open');
      for (var i = 0; i < openModals.length; i++) {
        openModals[i].classList.remove('open');
        openModals[i].style.display = 'none';
      }

      var modal = document.getElementById(id);
      if (modal) {
        modal.style.display = 'flex';
        void modal.offsetWidth;
        modal.classList.add('open');
        if (id === 'gameStepsModal') renderStepsTimelineModal();
        if (id === 'themesModal') renderAtelierUI();
        if (id === 'settingsModal') updateAudioUIState();
      }
    }

    function closeModal(id) {
      var modal = document.getElementById(id);
      if (modal) {
        modal.classList.remove('open');
        modal.style.display = 'none';
      }
    }

    function closeModalOnBg(e, id) {
      if (e.target.id === id) {
        closeModal(id);
      }
    }

    // --- 2. ZERO-DEPENDENCY SYNTHESIZED WEB AUDIO & PROCEDURAL ZEN MUSIC ENGINE ---
    var audioCtx = null;
    var masterCompressor = null;
    var masterHighpass = null;
    var masterGainNode = null;
    var musicGainNode = null;
    var sfxGainNode = null;

    var isAudioMuted = (function() {
      try { return localStorage.getItem('shattered_foil_sound_enabled') === 'false'; } catch(e) { return false; }
    })();

    var isZenMusicEnabled = (function() {
      try { return localStorage.getItem('shattered_foil_music_enabled') !== 'false'; } catch(e) { return true; }
    })();

    var isZenMusicPlaying = false;
    var musicSchedulerTimer = null;
    var nextMeasureTime = 0;
    var stageActive = root.closest('.experience-stage')?.getAttribute('data-immersive') === 'on';
    var pausedForInactivity = false;
    var windowFocused = true;

    var musicLoopMode = (function() {
      try { return localStorage.getItem('shattered_foil_music_mode') || 'auto'; } catch(e) { return 'auto'; }
    })();

    var currentLoopIdx = 0;
    var currentMeasureInLoopIdx = 0;
    var loopRepeatCount = 0;

    // Start music volume calibrated to 60% by default
    var musicVolume = (function() {
      try { var v = parseFloat(localStorage.getItem('shattered_foil_music_vol')); return (!isNaN(v) && v >= 0 && v <= 1) ? v : 0.60; } catch(e) { return 0.60; }
    })();

    var sfxVolume = (function() {
      try { var v = parseFloat(localStorage.getItem('shattered_foil_sfx_vol')); return (!isNaN(v) && v >= 0 && v <= 1) ? v : 0.70; } catch(e) { return 0.70; }
    })();

    // True Logarithmic / Audio Taper Gain (Smooth human ear perception)
    function getEffectiveMusicGain() {
      if (!isZenMusicEnabled) return 0.0001;
      var g = Math.pow(musicVolume, 2);
      return Math.max(0.0001, Math.min(1.0, g));
    }

    function getEffectiveSfxGain() {
      if (isAudioMuted) return 0.0001;
      var g = Math.pow(sfxVolume, 2);
      return Math.max(0.0001, Math.min(1.0, g));
    }

    var toastTimeout = null;
    function showToast(message, duration) {
      duration = duration || 2400;
      var toast = document.getElementById('glassToast');
      if (!toast) return;
      toast.innerHTML = message;
      toast.classList.add('show');
      clearTimeout(toastTimeout);
      toastTimeout = setTimeout(function() {
        toast.classList.remove('show');
      }, duration);
    }

    // Precise Note Frequency Map (C2 to C7)
    var NOTE_MAP = {};
    (function initNoteMap() {
      var noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
      for (var oct = 2; oct <= 7; oct++) {
        for (var n = 0; n < 12; n++) {
          var midi = (oct + 1) * 12 + n;
          var freq = 440 * Math.pow(2, (midi - 69) / 12);
          NOTE_MAP[noteNames[n] + oct] = Math.round(freq * 100) / 100;
        }
      }
      var aliases = {'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'A#': 'Bb'};
      for (var o = 2; o <= 7; o++) {
        for (var k in aliases) {
          NOTE_MAP[k + o] = NOTE_MAP[aliases[k] + o];
        }
      }
    })();

    // 10 Melodic, Catchy, Soothing Stained-Glass Soundtrack Loops (Celesta, Marimba, Harp & Carillon)
    var MELODIC_MUSIC_LOOPS = [
      {
        id: 1,
        title: "Rose Window Serenade",
        genre: "Glass Celesta & Marimba • C Major",
        bpm: 116,
        bass: ['C3', 'F3', 'A3', 'G3'],
        chords: [['C4', 'E4', 'G4'], ['F3', 'A3', 'C4'], ['A3', 'C4', 'E4'], ['G3', 'B3', 'D4']],
        melody: [
          ['C4', 'E4', 'G4', 'B4', 'C5', 'B4', 'G4', 'E4'],
          ['F4', 'A4', 'C5', 'E5', 'G5', 'E5', 'C5', 'A4'],
          ['A4', 'C5', 'E5', 'G5', 'A5', 'G5', 'E5', 'C5'],
          ['G4', 'B4', 'D5', 'G5', 'B5', 'A5', 'G5', 'D5']
        ]
      },
      {
        id: 2,
        title: "Cobalt Spires Rhapsody",
        genre: "Gothic Glass Harp • A Minor",
        bpm: 112,
        bass: ['A3', 'E3', 'F3', 'D3'],
        chords: [['A3', 'C4', 'E4'], ['E3', 'G3', 'B3'], ['F3', 'A3', 'C4'], ['D3', 'F3', 'A3']],
        melody: [
          ['A4', 'E5', 'A5', 'C6', 'B5', 'A5', 'E5', 'C5'],
          ['E4', 'B4', 'E5', 'G5', 'A5', 'G5', 'E5', 'B4'],
          ['F4', 'C5', 'F5', 'A5', 'C6', 'A5', 'F5', 'C5'],
          ['D4', 'A4', 'D5', 'F5', 'G5', 'F5', 'D5', 'A4']
        ]
      },
      {
        id: 3,
        title: "Copper Artisan Waltz",
        genre: "Parisian Salon Dance • D Minor",
        bpm: 124,
        bass: ['D3', 'G3', 'C3', 'A3'],
        chords: [['D4', 'F4', 'A4'], ['G3', 'F4', 'B4'], ['C4', 'E4', 'G4'], ['A3', 'E4', 'A4']],
        melody: [
          ['D4', 'F4', 'A4', 'D5', 'C5', 'A4', 'F4', 'D4'],
          ['G4', 'B4', 'D5', 'F5', 'E5', 'D5', 'B4', 'G4'],
          ['C4', 'E4', 'G4', 'C5', 'D5', 'E5', 'D5', 'C5'],
          ['A3', 'C#4', 'E4', 'A4', 'C#5', 'B4', 'A4', 'E4']
        ]
      },
      {
        id: 4,
        title: "Tiffany Dragonfly Sparkle",
        genre: "Prismatic Celesta • G Major",
        bpm: 118,
        bass: ['G3', 'E3', 'C3', 'D3'],
        chords: [['G3', 'B3', 'D4'], ['E3', 'G3', 'B3'], ['C3', 'E3', 'G3'], ['D3', 'F#3', 'A3']],
        melody: [
          ['G4', 'B4', 'D5', 'E5', 'D5', 'B4', 'G4', 'D4'],
          ['E4', 'G4', 'B4', 'D5', 'B4', 'G4', 'E4', 'B3'],
          ['C4', 'E4', 'G4', 'C5', 'G4', 'E4', 'C4', 'G3'],
          ['D4', 'F#4', 'A4', 'D5', 'C5', 'A4', 'F#4', 'D4']
        ]
      },
      {
        id: 5,
        title: "Favrile Amber Sunset",
        genre: "Mellow Acoustic Rhodes • E Minor",
        bpm: 104,
        bass: ['E3', 'C3', 'A3', 'B3'],
        chords: [['E4', 'G4', 'B4'], ['C4', 'E4', 'G4'], ['A3', 'C4', 'E4'], ['B3', 'D#4', 'F#4']],
        melody: [
          ['E4', 'G4', 'B4', 'D5', 'E5', 'B4', 'G4', 'E4'],
          ['C4', 'E4', 'G4', 'B4', 'D5', 'B4', 'G4', 'E4'],
          ['A3', 'C4', 'E4', 'G4', 'C5', 'G4', 'E4', 'C4'],
          ['B3', 'D4', 'F#4', 'A4', 'B4', 'A4', 'F#4', 'D4']
        ]
      },
      {
        id: 6,
        title: "Notre-Dame Carillon Bells",
        genre: "Cathedral Carillon Melodies • F Lydian",
        bpm: 114,
        bass: ['F3', 'G3', 'E3', 'A3'],
        chords: [['F3', 'A3', 'C4'], ['G3', 'B3', 'D4'], ['E3', 'G3', 'B3'], ['A3', 'C4', 'E4']],
        melody: [
          ['F4', 'A4', 'C5', 'E5', 'F5', 'E5', 'C5', 'A4'],
          ['G4', 'B4', 'D5', 'G5', 'D5', 'B4', 'G4', 'D4'],
          ['E4', 'G4', 'B4', 'E5', 'B4', 'G4', 'E4', 'B3'],
          ['A4', 'C5', 'E5', 'G5', 'E5', 'C5', 'A4', 'E4']
        ]
      },
      {
        id: 7,
        title: "Murano Glass Carnival",
        genre: "Venetian Baroque Dance • D Minor",
        bpm: 122,
        bass: ['D3', 'Bb3', 'F3', 'C3'],
        chords: [['D4', 'F4', 'A4'], ['Bb3', 'D4', 'F4'], ['F3', 'A3', 'C4'], ['C4', 'E4', 'G4']],
        melody: [
          ['D4', 'F4', 'A4', 'D5', 'F5', 'D5', 'A4', 'F4'],
          ['D4', 'F4', 'Bb4', 'D5', 'F5', 'D5', 'Bb4', 'F4'],
          ['C4', 'F4', 'A4', 'C5', 'F5', 'C5', 'A4', 'F4'],
          ['C4', 'E4', 'G4', 'C5', 'E5', 'C5', 'G4', 'E4']
        ]
      },
      {
        id: 8,
        title: "Sainte-Chapelle Sunburst",
        genre: "Royal Court Fanfare • A Major",
        bpm: 116,
        bass: ['A3', 'F#3', 'D3', 'E3'],
        chords: [['A3', 'C#4', 'E4'], ['F#3', 'A3', 'C#4'], ['D3', 'F#3', 'A3'], ['E3', 'G#3', 'B3']],
        melody: [
          ['A4', 'C#5', 'E5', 'A5', 'G#5', 'E5', 'C#5', 'A4'],
          ['F#4', 'A4', 'C#5', 'F#5', 'E5', 'C#5', 'A4', 'F#4'],
          ['D4', 'F#4', 'A4', 'D5', 'C#5', 'A4', 'F#4', 'D4'],
          ['E4', 'G#4', 'B4', 'E5', 'D5', 'B4', 'G#4', 'E4']
        ]
      },
      {
        id: 9,
        title: "Obsidian Midnight Music Box",
        genre: "Crystal Music Box Lullaby • B Minor",
        bpm: 108,
        bass: ['B3', 'G3', 'E3', 'F#3'],
        chords: [['B3', 'D4', 'F#4'], ['G3', 'B3', 'D4'], ['E3', 'G3', 'B3'], ['F#3', 'A#3', 'C#4']],
        melody: [
          ['B4', 'D5', 'F#5', 'D5', 'B4', 'F#4', 'D4', 'F#4'],
          ['G4', 'B4', 'D5', 'B4', 'G4', 'D4', 'B3', 'D4'],
          ['E4', 'G4', 'B4', 'G4', 'E4', 'B3', 'G3', 'B3'],
          ['F#4', 'A4', 'C#5', 'A4', 'F#4', 'C#4', 'A3', 'C#4']
        ]
      },
      {
        id: 10,
        title: "Celestial Rose Grand Finale",
        genre: "Triumphant Polyphony • C Major",
        bpm: 120,
        bass: ['C3', 'B2', 'A2', 'F2'],
        chords: [['C4', 'E4', 'G4'], ['B3', 'D4', 'G4'], ['A3', 'C4', 'E4'], ['F3', 'A3', 'C4']],
        melody: [
          ['C4', 'G4', 'C5', 'E5', 'G5', 'E5', 'C5', 'G4'],
          ['B3', 'G4', 'B4', 'D5', 'G5', 'D5', 'B4', 'G4'],
          ['A3', 'E4', 'A4', 'C5', 'E5', 'C5', 'A4', 'E4'],
          ['F3', 'C4', 'F4', 'A4', 'C5', 'A4', 'F4', 'C4']
        ]
      }
    ];

    function getAudioContext() {
      // The shared stage gates Play and backgrounds must be silent. Do not
      // create or auto-resume an audio context in either state.
      if (!stageActive || document.hidden) return null;
      if (!audioCtx) {
        var AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          audioCtx = new AudioContextClass();
        }
      }
      
      if (audioCtx) {
        if (!masterCompressor) {
          try {
            // Transparent peak limiter only (-1.0 dB threshold) so volume slider response is 100% true
            masterCompressor = audioCtx.createDynamicsCompressor();
            masterCompressor.threshold.setValueAtTime(-1.0, audioCtx.currentTime);
            masterCompressor.knee.setValueAtTime(6.0, audioCtx.currentTime);
            masterCompressor.ratio.setValueAtTime(3.0, audioCtx.currentTime);
            masterCompressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
            masterCompressor.release.setValueAtTime(0.10, audioCtx.currentTime);

            // Highpass filter at 75 Hz (removes DC rumble)
            masterHighpass = audioCtx.createBiquadFilter();
            masterHighpass.type = 'highpass';
            masterHighpass.frequency.setValueAtTime(75, audioCtx.currentTime);
            masterHighpass.Q.setValueAtTime(0.707, audioCtx.currentTime);

            masterHighpass.connect(masterCompressor);
            masterCompressor.connect(audioCtx.destination);

            // Master Gain
            masterGainNode = audioCtx.createGain();
            masterGainNode.gain.setValueAtTime(1.0, audioCtx.currentTime);
            masterGainNode.connect(masterHighpass);

            // Music Gain Bus (Smooth, click-free audio taper)
            musicGainNode = audioCtx.createGain();
            var initMusicGain = isZenMusicPlaying ? getEffectiveMusicGain() : 0.0001;
            musicGainNode.gain.setValueAtTime(initMusicGain, audioCtx.currentTime);
            musicGainNode.connect(masterGainNode);

            // SFX Gain Bus (Crisp glass taps)
            sfxGainNode = audioCtx.createGain();
            var initSfxGain = isAudioMuted ? 0.0001 : getEffectiveSfxGain();
            sfxGainNode.gain.setValueAtTime(initSfxGain, audioCtx.currentTime);
            sfxGainNode.connect(masterGainNode);
          } catch(e) {}
        }
        if (audioCtx.state === 'suspended') {
          audioCtx.resume().catch(function() {});
        }
      }
      return audioCtx;
    }

    // Unlock audio context on user gesture (does NOT start music on menu!)
    function unlockAudioOnFirstInteraction() {
      if (!stageActive || document.hidden) return;
      var ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(function() {});
      }
    }

    listen(root, 'pointerdown', unlockAudioOnFirstInteraction);
    listen(root, 'touchstart', unlockAudioOnFirstInteraction);
    listen(root, 'click', unlockAudioOnFirstInteraction);
    listen(root, 'keydown', unlockAudioOnFirstInteraction);

    // High-Quality Glass Melodic Voice Synthesizer (Click-Free Smooth Envelope)
    function playMelodyNote(ctx, noteName, startTime, duration, volScale, customBus) {
      if (!ctx || !noteName) return;
      var freq = NOTE_MAP[noteName];
      if (!freq) return;

      var now = startTime;
      var dur = duration || 0.28;
      var vol = (volScale || 0.32);

      try {
        var osc1 = ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(freq, now);

        var osc2 = ctx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq * 2, now);

        var gain1 = ctx.createGain();
        gain1.gain.setValueAtTime(0.0001, now);
        gain1.gain.linearRampToValueAtTime(vol, now + 0.006);
        gain1.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        var gain2 = ctx.createGain();
        gain2.gain.setValueAtTime(0.0001, now);
        gain2.gain.linearRampToValueAtTime(vol * 0.25, now + 0.006);
        gain2.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.7);

        osc1.connect(gain1);
        osc2.connect(gain2);

        if (customBus === null) {
          var audGain = ctx.createGain();
          audGain.gain.setValueAtTime(getEffectiveMusicGain(), now);
          gain1.connect(audGain);
          gain2.connect(audGain);
          audGain.connect(masterGainNode || ctx.destination);
        } else {
          var dest = customBus || musicGainNode;
          gain1.connect(dest || ctx.destination);
          gain2.connect(dest || ctx.destination);
        }

        osc1.start(now);
        osc1.stop(now + dur + 0.02);
        osc2.start(now);
        osc2.stop(now + dur + 0.02);
      } catch(e) {}
    }

    // Warm Bass Pluck Voice Synthesizer
    function playBassPluck(ctx, noteName, startTime, duration, volScale, customBus) {
      if (!ctx || !noteName) return;
      var freq = NOTE_MAP[noteName];
      if (!freq) return;

      var now = startTime;
      var dur = duration || 0.42;
      var vol = (volScale || 0.38);

      try {
        var osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        var gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        var filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(500, now);

        osc.connect(gain);
        gain.connect(filter);

        if (customBus === null) {
          var audGain = ctx.createGain();
          audGain.gain.setValueAtTime(getEffectiveMusicGain(), now);
          filter.connect(audGain);
          audGain.connect(masterGainNode || ctx.destination);
        } else {
          filter.connect(customBus || musicGainNode || ctx.destination);
        }

        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch(e) {}
    }

    // Soft Background Harmony Chord
    function playBackgroundChord(ctx, chordNotes, startTime, duration, volScale, customBus) {
      if (!ctx || !chordNotes || chordNotes.length === 0) return;
      var now = startTime;
      var dur = duration || 0.65;
      var vol = (volScale || 0.12);

      try {
        var chordGain = ctx.createGain();
        chordGain.gain.setValueAtTime(0.0001, now);
        chordGain.gain.linearRampToValueAtTime(vol, now + 0.04);
        chordGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        var filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1200, now);

        chordGain.connect(filter);

        if (customBus === null) {
          var audGain = ctx.createGain();
          audGain.gain.setValueAtTime(getEffectiveMusicGain(), now);
          filter.connect(audGain);
          audGain.connect(masterGainNode || ctx.destination);
        } else {
          filter.connect(customBus || musicGainNode || ctx.destination);
        }

        for (var i = 0; i < chordNotes.length; i++) {
          var freq = NOTE_MAP[chordNotes[i]];
          if (freq) {
            var osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);
            osc.connect(chordGain);
            osc.start(now);
            osc.stop(now + dur + 0.02);
          }
        }
      } catch(e) {}
    }

    var ZenMusicEngine = {
      scheduleMeasure: function(isAudition) {
        var ctx = getAudioContext();
        if (!ctx) return;
        if (!isZenMusicPlaying && !isAudition) return;

        var activeLoop = MELODIC_MUSIC_LOOPS[currentLoopIdx % MELODIC_MUSIC_LOOPS.length];
        var bpm = activeLoop.bpm || 116;
        var beatDuration = 60 / bpm;
        var stepDuration = beatDuration / 2;

        var measIdx = isAudition ? 0 : currentMeasureInLoopIdx;
        var melodyNotes = activeLoop.melody[measIdx % activeLoop.melody.length];
        var bassNote = activeLoop.bass[measIdx % activeLoop.bass.length];
        var chordNotes = activeLoop.chords[measIdx % activeLoop.chords.length];

        var measureStartTime = isAudition ? (ctx.currentTime + 0.02) : Math.max(ctx.currentTime + 0.04, nextMeasureTime);
        var measureDuration = melodyNotes.length * stepDuration;
        if (!isAudition) {
          nextMeasureTime = measureStartTime + measureDuration;
        }

        var customBus = isAudition ? null : musicGainNode;

        // 1. Play Bass Note on measure downbeat
        playBassPluck(ctx, bassNote, measureStartTime, beatDuration * 1.5, 0.35, customBus);

        // 2. Play Soft Background Chord on beat 1 and beat 3
        playBackgroundChord(ctx, chordNotes, measureStartTime, beatDuration * 1.8, 0.12, customBus);
        if (melodyNotes.length >= 8) {
          playBackgroundChord(ctx, chordNotes, measureStartTime + beatDuration * 2, beatDuration * 1.8, 0.10, customBus);
        }

        // 3. Play Melodic Glass Celesta Sequence
        for (var s = 0; s < melodyNotes.length; s++) {
          var noteTime = measureStartTime + s * stepDuration;
          var nName = melodyNotes[s];
          playMelodyNote(ctx, nName, noteTime, stepDuration * 0.95, 0.32, customBus);
        }

        if (!isAudition) {
          currentMeasureInLoopIdx++;
          if (currentMeasureInLoopIdx >= activeLoop.melody.length) {
            currentMeasureInLoopIdx = 0;
            loopRepeatCount++;
            if (loopRepeatCount >= 2) {
              loopRepeatCount = 0;
              if (musicLoopMode === 'auto') {
                currentLoopIdx = (currentLoopIdx + 1) % MELODIC_MUSIC_LOOPS.length;
                // Auto-rotate is silent: the track-name toast used to pop up
                // over the menu row every ~15s, which read as random noise.
                // The track is still announced on explicit user actions and in
                // the settings/HUD status line.
                updateAudioUIState();
              }
            }
          }
        }
      },

      start: function(silentToast) {
        if (!stageActive || document.hidden) return;
        var ctx = getAudioContext();
        if (!ctx) return;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(function() {});
        }

        isZenMusicPlaying = true;

        if (musicGainNode && ctx) {
          var targetGain = getEffectiveMusicGain();
          musicGainNode.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.04);
        }

        nextMeasureTime = ctx ? (ctx.currentTime + 0.05) : 0;
        this.scheduleMeasure();

        clearInterval(musicSchedulerTimer);
        musicSchedulerTimer = setInterval(function() {
          if (!isZenMusicPlaying) return;
          var actx = getAudioContext();
          if (actx && nextMeasureTime < actx.currentTime + 0.6) {
            ZenMusicEngine.scheduleMeasure();
          }
        }, 180);

        updateAudioUIState();

        if (!silentToast) {
          var activeLoop = MELODIC_MUSIC_LOOPS[currentLoopIdx % MELODIC_MUSIC_LOOPS.length];
          showToast("🎵 " + activeLoop.id + ". " + activeLoop.title);
        }
      },

      stop: function(silentToast) {
        isZenMusicPlaying = false;
        clearInterval(musicSchedulerTimer);
        musicSchedulerTimer = null;

        if (musicGainNode && audioCtx) {
          musicGainNode.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.04);
        }

        updateAudioUIState();

        if (!silentToast) {
          showToast("🔇 Soundtrack Muted");
        }
      },

      nextLoop: function() {
        currentLoopIdx = (currentLoopIdx + 1) % MELODIC_MUSIC_LOOPS.length;
        currentMeasureInLoopIdx = 0;
        loopRepeatCount = 0;
        var activeLoop = MELODIC_MUSIC_LOOPS[currentLoopIdx];
        showToast("🎵 " + activeLoop.id + ". " + activeLoop.title);
        if (isZenMusicPlaying) {
          var ctx = getAudioContext();
          if (ctx) nextMeasureTime = ctx.currentTime + 0.02;
          this.scheduleMeasure();
        }
        updateAudioUIState();
      }
    };

    function updateAudioUIState() {
      var activeLoop = MELODIC_MUSIC_LOOPS[currentLoopIdx % MELODIC_MUSIC_LOOPS.length];

      // Menu Music Button
      var btnMenu = document.getElementById('btnMusicToggle');
      if (btnMenu) {
        btnMenu.classList.toggle('music-active', isZenMusicPlaying);
        btnMenu.classList.toggle('muted', !isZenMusicEnabled);
        btnMenu.title = isZenMusicEnabled ? 'In-Game Soundtrack (Enabled for Gameplay)' : 'In-Game Soundtrack (Muted)';
      }

      // Game HUD Music Button
      var btnGame = document.getElementById('btnMusicToggleGame');
      if (btnGame) {
        btnGame.classList.toggle('music-active', isZenMusicPlaying);
        btnGame.classList.toggle('muted', !isZenMusicPlaying);
        btnGame.title = isZenMusicPlaying ? ('Playing: ' + activeLoop.id + '. ' + activeLoop.title + ' - Tap to Mute') : 'Soundtrack (Muted - Tap to Play)';
      }

      // Menu Sound Button
      var btnSoundMenu = document.getElementById('btnSoundToggle');
      var svgSound = document.getElementById('soundIconSvg');
      if (btnSoundMenu) {
        btnSoundMenu.classList.toggle('muted', isAudioMuted);
      }
      if (svgSound) {
        if (isAudioMuted) {
          svgSound.innerHTML = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>';
        } else {
          svgSound.innerHTML = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>';
        }
      }

      // Game HUD Sound Button
      var btnSoundGame = document.getElementById('btnSoundToggleGame');
      if (btnSoundGame) {
        btnSoundGame.classList.toggle('muted', isAudioMuted);
        btnSoundGame.textContent = isAudioMuted ? '🔇' : '🔊';
      }

      // Settings Modal Sync
      var toggleMusicCheck = document.getElementById('toggleZenMusicCheckbox');
      if (toggleMusicCheck) toggleMusicCheck.checked = isZenMusicEnabled;

      var toggleSoundCheck = document.getElementById('toggleSoundCheckbox');
      if (toggleSoundCheck) toggleSoundCheck.checked = !isAudioMuted;

      var musicVolSlider = document.getElementById('musicVolSlider');
      var musicVolInt = Math.round(musicVolume * 100);
      if (musicVolSlider) musicVolSlider.value = String(musicVolInt);

      var musicVolLabel = document.getElementById('musicVolLabel');
      if (musicVolLabel) musicVolLabel.textContent = musicVolInt + '%';

      var soundVolSlider = document.getElementById('soundVolSlider');
      var soundVolInt = Math.round(sfxVolume * 100);
      if (soundVolSlider) soundVolSlider.value = String(soundVolInt);

      var soundVolLabel = document.getElementById('soundVolLabel');
      if (soundVolLabel) soundVolLabel.textContent = soundVolInt + '%';

      var loopSelect = document.getElementById('musicLoopSelect');
      if (loopSelect) loopSelect.value = musicLoopMode === 'auto' ? 'auto' : String(currentLoopIdx);

      var loopSubtitle = document.getElementById('currentLoopSubtitle');
      if (loopSubtitle) {
        if (musicLoopMode === 'auto') {
          loopSubtitle.textContent = 'Auto-Rotating (Now: ' + activeLoop.id + '. ' + activeLoop.title + ')';
        } else {
          loopSubtitle.textContent = 'Locked to: ' + activeLoop.id + '. ' + activeLoop.title;
        }
      }

      var musicStatusLabel = document.getElementById('zenMusicStatusLabel');
      if (musicStatusLabel) {
        musicStatusLabel.textContent = isZenMusicPlaying 
          ? ('Playing In-Game: ' + activeLoop.id + '. ' + activeLoop.title)
          : (isZenMusicEnabled ? 'Ready (Plays in-game)' : 'Muted');
      }
    }

    function toggleZenMusic() {
      if (isZenMusicPlaying) {
        isZenMusicEnabled = false;
        try { localStorage.setItem('shattered_foil_music_enabled', 'false'); } catch(e) {}
        ZenMusicEngine.stop();
      } else {
        isZenMusicEnabled = true;
        try { localStorage.setItem('shattered_foil_music_enabled', 'true'); } catch(e) {}
        ZenMusicEngine.start();
        SoundFX.playGlassTap();
      }
    }

    function toggleZenMusicFromSettings(enabled) {
      isZenMusicEnabled = enabled;
      try { localStorage.setItem('shattered_foil_music_enabled', String(enabled)); } catch(e) {}
      
      var gameplayView = document.getElementById('gameplayView');
      var isInGame = gameplayView && !gameplayView.classList.contains('view-hidden');
      
      if (enabled && isInGame) {
        ZenMusicEngine.start();
      } else if (!enabled) {
        ZenMusicEngine.stop();
      }
      SoundFX.playGlassTap();
      updateAudioUIState();
    }

    // Smooth, click-free real-time volume adjustment (uses exponential timeConstant smoothing)
    function setMusicVolume(val, isRelease) {
      var numVal = Math.max(0, Math.min(100, parseInt(val, 10)));
      musicVolume = numVal / 100;
      try { localStorage.setItem('shattered_foil_music_vol', String(musicVolume)); } catch(e) {}
      
      var ctx = getAudioContext();
      if (musicGainNode && ctx) {
        var targetGain = isZenMusicPlaying ? getEffectiveMusicGain() : 0.0001;
        // setTargetAtTime provides click-free, zipper-free exponential smoothing
        musicGainNode.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.025);
      }
      
      var lbl = document.getElementById('musicVolLabel');
      if (lbl) lbl.textContent = numVal + '%';

      var slider = document.getElementById('musicVolSlider');
      if (slider && slider.value !== String(numVal)) slider.value = String(numVal);

      // Audition only on slider release/finger lift (NEVER during active dragging)
      if (isRelease && !isZenMusicPlaying && musicVolume > 0.02) {
        ZenMusicEngine.scheduleMeasure(true);
      }
    }

    function setMusicLoopMode(mode) {
      musicLoopMode = mode;
      try { localStorage.setItem('shattered_foil_music_mode', mode); } catch(e) {}
      
      if (mode !== 'auto') {
        currentLoopIdx = parseInt(mode, 10);
        currentMeasureInLoopIdx = 0;
        loopRepeatCount = 0;
      }
      var activeLoop = MELODIC_MUSIC_LOOPS[currentLoopIdx % MELODIC_MUSIC_LOOPS.length];
      showToast("🎵 Selected: " + activeLoop.id + ". " + activeLoop.title);
      if (isZenMusicPlaying) {
        var ctx = getAudioContext();
        if (ctx) nextMeasureTime = ctx.currentTime + 0.02;
        ZenMusicEngine.scheduleMeasure();
      }
      updateAudioUIState();
    }

    function skipToNextZenLoop() {
      ZenMusicEngine.nextLoop();
    }

    function toggleSoundFromSettings(enabled) {
      isAudioMuted = !enabled;
      try { localStorage.setItem('shattered_foil_sound_enabled', String(!isAudioMuted)); } catch(e) {}
      var ctx = getAudioContext();
      if (sfxGainNode && ctx) {
        var targetGain = !isAudioMuted ? getEffectiveSfxGain() : 0.0001;
        sfxGainNode.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.025);
      }
      updateAudioUIState();
      if (!isAudioMuted) {
        SoundFX.playGlassTap();
        showToast("🔊 Foley Sound FX Enabled");
      } else {
        showToast("🔇 Foley Sound FX Muted");
      }
    }

    function setSoundVolume(val, isRelease) {
      var numVal = Math.max(0, Math.min(100, parseInt(val, 10)));
      sfxVolume = numVal / 100;
      try { localStorage.setItem('shattered_foil_sfx_vol', String(sfxVolume)); } catch(e) {}
      
      var ctx = getAudioContext();
      if (sfxGainNode && ctx && !isAudioMuted) {
        var targetGain = getEffectiveSfxGain();
        sfxGainNode.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.025);
      }
      
      var lbl = document.getElementById('soundVolLabel');
      if (lbl) lbl.textContent = numVal + '%';

      var slider = document.getElementById('soundVolSlider');
      if (slider && slider.value !== String(numVal)) slider.value = String(numVal);

      if (isRelease && !isAudioMuted && sfxVolume > 0.02) {
        SoundFX.playGlassTap();
      }
    }

    function testGlassAudioPreview() {
      SoundFX.playGlassTap();
      setTimeout(function() { SoundFX.playCopperSnap(); }, 140);
      setTimeout(function() { SoundFX.playFoundationChime(2); }, 280);
      showToast("🔔 Tested: Glass Tap, Copper Snap & Foundation Chime");
    }

    function testZenChordPreview() {
      getAudioContext();
      ZenMusicEngine.scheduleMeasure(true);
      var activeLoop = MELODIC_MUSIC_LOOPS[currentLoopIdx % MELODIC_MUSIC_LOOPS.length];
      showToast("🎵 Auditioning: " + activeLoop.id + ". " + activeLoop.title);
    }

    var SoundFX = {
      // Acoustic Glass Tap (Crisp Crystal Overtone with Soft Attack)
      playGlassTap: function() {
        if (isAudioMuted) return;
        var ctx = getAudioContext();
        if (!ctx) return;
        try {
          var now = ctx.currentTime;
          var osc = ctx.createOscillator();
          var gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1350 + Math.random() * 150, now);
          osc.frequency.exponentialRampToValueAtTime(700, now + 0.07);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.30, now + 0.004);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
          osc.connect(gain);
          gain.connect(sfxGainNode || ctx.destination);
          osc.start(now);
          osc.stop(now + 0.08);
        } catch (e) {}
      },

      // Copper Solder Snap / Drop Impact
      playCopperSnap: function() {
        if (isAudioMuted) return;
        var ctx = getAudioContext();
        if (!ctx) return;
        try {
          var now = ctx.currentTime;
          var osc = ctx.createOscillator();
          var gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(340, now);
          osc.frequency.exponentialRampToValueAtTime(130, now + 0.08);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.32, now + 0.005);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
          osc.connect(gain);
          gain.connect(sfxGainNode || ctx.destination);
          osc.start(now);
          osc.stop(now + 0.09);
        } catch (e) {}
      },

      // Foundation Harmonic Locking Chime
      playFoundationChime: function(fndIndex) {
        if (isAudioMuted) return;
        var ctx = getAudioContext();
        if (!ctx) return;
        try {
          var now = ctx.currentTime;
          var notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
          var freq = notes[fndIndex % notes.length] || 523.25;
          
          var osc = ctx.createOscillator();
          var gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.35, now + 0.005);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.60);
          osc.connect(gain);
          gain.connect(sfxGainNode || ctx.destination);
          osc.start(now);
          osc.stop(now + 0.62);

          var osc2 = ctx.createOscillator();
          var gain2 = ctx.createGain();
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(freq * 2, now);
          gain2.gain.setValueAtTime(0.0001, now);
          gain2.gain.linearRampToValueAtTime(0.14, now + 0.005);
          gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
          osc2.connect(gain2);
          gain2.connect(sfxGainNode || ctx.destination);
          osc2.start(now);
          osc2.stop(now + 0.37);
        } catch (e) {}
      },

      // Card Flip Sound
      playCardFlip: function() {
        if (isAudioMuted) return;
        var ctx = getAudioContext();
        if (!ctx) return;
        try {
          var now = ctx.currentTime;
          var osc = ctx.createOscillator();
          var gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(580, now);
          osc.frequency.exponentialRampToValueAtTime(1100, now + 0.05);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.20, now + 0.004);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
          osc.connect(gain);
          gain.connect(sfxGainNode || ctx.destination);
          osc.start(now);
          osc.stop(now + 0.06);
        } catch (e) {}
      },

      // Victory Cathedral Chord Fanfare
      playVictoryFanfare: function() {
        if (isAudioMuted) return;
        var ctx = getAudioContext();
        if (!ctx) return;
        try {
          var now = ctx.currentTime;
          var chord = [523.25, 659.25, 783.99, 1046.50, 1318.51];
          for (var i = 0; i < chord.length; i++) {
            var osc = ctx.createOscillator();
            var gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(chord[i], now + i * 0.13);
            gain.gain.setValueAtTime(0.0001, now + i * 0.13);
            gain.gain.linearRampToValueAtTime(0.25, now + i * 0.13 + 0.005);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.13 + 1.3);
            osc.connect(gain);
            gain.connect(sfxGainNode || ctx.destination);
            osc.start(now + i * 0.13);
            osc.stop(now + i * 0.13 + 1.32);
          }
        } catch (e) {}
      }
    };

    function toggleAudioEngine() {
      isAudioMuted = !isAudioMuted;
      try { localStorage.setItem('shattered_foil_sound_enabled', String(!isAudioMuted)); } catch(e) {}
      var ctx = getAudioContext();
      if (sfxGainNode && ctx) {
        var targetGain = !isAudioMuted ? getEffectiveSfxGain() : 0.0001;
        sfxGainNode.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.025);
      }
      updateAudioUIState();

      if (!isAudioMuted) {
        SoundFX.playGlassTap();
        showToast("🔊 Foley Sound FX Enabled");
      } else {
        showToast("🔇 Foley Sound FX Muted");
      }
    }

    // --- 3. THE GLASS ATELIER & STAINED GLASS DECKS ---
    var DECK_CATALOG = [
      {
        id: "copper_foil",
        title: "Classic Copper Foil",
        collection: "Signature Series",
        desc: "Hand-cut jewel glass bound by authentic Tiffany copper foil solder lines.",
        unlocked: true,
        stamps: 3,
        renderSVG: function(w, h) {
          return '<svg viewBox="0 0 120 180" style="width: 100%; height: 100%;">' +
            '<defs>' +
              '<linearGradient id="gRuby" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#C0262D"/><stop offset="100%" stop-color="#7B1113"/></linearGradient>' +
              '<linearGradient id="gCobalt" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#2060A0"/><stop offset="100%" stop-color="#0E2F56"/></linearGradient>' +
              '<linearGradient id="gAmber" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#F5A623"/><stop offset="100%" stop-color="#B7650C"/></linearGradient>' +
              '<linearGradient id="gEmerald" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#2E8555"/><stop offset="100%" stop-color="#14462C"/></linearGradient>' +
            '</defs>' +
            '<rect x="4" y="4" width="112" height="172" rx="8" fill="#0C121A" stroke="#C86432" stroke-width="2.5"/>' +
            '<path d="M 10 16 L 60 10 L 60 48 L 10 40 Z" fill="url(#gCobalt)" stroke="#C86432" stroke-width="2"/>' +
            '<path d="M 110 16 L 60 10 L 60 48 L 110 40 Z" fill="url(#gRuby)" stroke="#C86432" stroke-width="2"/>' +
            '<circle cx="60" cy="90" r="30" fill="#4A235A" stroke="#C86432" stroke-width="2.5"/>' +
            '<path d="M 60 60 L 74 76 L 60 90 L 46 76 Z" fill="url(#gAmber)" stroke="#C86432" stroke-width="1.8"/>' +
            '<path d="M 60 120 L 74 104 L 60 90 L 46 104 Z" fill="url(#gAmber)" stroke="#C86432" stroke-width="1.8"/>' +
            '<path d="M 28 90 L 46 76 L 60 90 L 46 104 Z" fill="url(#gEmerald)" stroke="#C86432" stroke-width="1.8"/>' +
            '<path d="M 92 90 L 74 76 L 60 90 L 74 104 Z" fill="url(#gEmerald)" stroke="#C86432" stroke-width="1.8"/>' +
            '<circle cx="60" cy="90" r="8" fill="url(#gRuby)" stroke="#FFC49B" stroke-width="2"/>' +
            '<path d="M 10 164 L 60 170 L 60 132 L 10 140 Z" fill="url(#gRuby)" stroke="#C86432" stroke-width="2"/>' +
            '<path d="M 110 164 L 60 170 L 60 132 L 110 140 Z" fill="url(#gCobalt)" stroke="#C86432" stroke-width="2"/>' +
          '</svg>';
        }
      },
      {
        id: "cathedral_azure",
        title: "Notre-Dame Azure",
        collection: "Cathedral Gothic",
        desc: "French high Gothic cathedral lancet window with deep cobalt and ultramarine tones.",
        unlocked: true,
        stamps: 3,
        renderSVG: function(w, h) {
          return '<svg viewBox="0 0 120 180" style="width: 100%; height: 100%;">' +
            '<defs>' +
              '<linearGradient id="cDeepBlue" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#0984E3"/><stop offset="100%" stop-color="#0A3D62"/></linearGradient>' +
              '<linearGradient id="cSky" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#74B9FF"/><stop offset="100%" stop-color="#2E86DE"/></linearGradient>' +
            '</defs>' +
            '<rect x="4" y="4" width="112" height="172" rx="8" fill="#060C14" stroke="#74B9FF" stroke-width="2.5"/>' +
            '<path d="M 60 12 C 30 40, 14 70, 14 168 L 106 168 C 106 70, 90 40, 60 12 Z" fill="url(#cDeepBlue)" stroke="#A0C4FF" stroke-width="2"/>' +
            '<circle cx="60" cy="70" r="24" fill="none" stroke="#FFA473" stroke-width="2"/>' +
            '<circle cx="60" cy="70" r="14" fill="url(#cSky)" stroke="#A0C4FF" stroke-width="1.5"/>' +
            '<path d="M 60 94 L 60 168 M 38 94 L 38 168 M 82 94 L 82 168" stroke="#A0C4FF" stroke-width="1.8"/>' +
          '</svg>';
        }
      },
      {
        id: "tiffany_flora",
        title: "Tiffany Dragonfly",
        collection: "Art Nouveau",
        desc: "Iridescent emerald wings, sapphire waterlilies, and delicate organic copper solder.",
        unlocked: false,
        stamps: 2,
        renderSVG: function(w, h) {
          return '<svg viewBox="0 0 120 180" style="width: 100%; height: 100%;">' +
            '<defs>' +
              '<linearGradient id="tGreen" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#00B894"/><stop offset="100%" stop-color="#006266"/></linearGradient>' +
              '<linearGradient id="tAqua" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#81ECEC"/><stop offset="100%" stop-color="#00CEC9"/></linearGradient>' +
            '</defs>' +
            '<rect x="4" y="4" width="112" height="172" rx="8" fill="#071714" stroke="#00B894" stroke-width="2.5"/>' +
            '<circle cx="60" cy="90" r="32" fill="url(#tGreen)" stroke="#C86432" stroke-width="2"/>' +
            '<path d="M 20 60 Q 60 75 60 90 Q 60 75 100 60" fill="url(#tAqua)" stroke="#FFC49B" stroke-width="1.8"/>' +
            '<path d="M 20 120 Q 60 105 60 90 Q 60 105 100 120" fill="url(#tAqua)" stroke="#FFC49B" stroke-width="1.8"/>' +
            '<line x1="60" y1="30" x2="60" y2="150" stroke="#FFC49B" stroke-width="2.5"/>' +
          '</svg>';
        }
      },
      {
        id: "favrile_amber",
        title: "Favrile Amber Pearl",
        collection: "Art Nouveau",
        desc: "Opalescent amber swirls and warm radiant sunburst gold leaf craftsmanship.",
        unlocked: false,
        stamps: 1,
        renderSVG: function(w, h) {
          return '<svg viewBox="0 0 120 180" style="width: 100%; height: 100%;">' +
            '<defs>' +
              '<linearGradient id="fGold" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FDCB6E"/><stop offset="100%" stop-color="#E17055"/></linearGradient>' +
            '</defs>' +
            '<rect x="4" y="4" width="112" height="172" rx="8" fill="#1C1008" stroke="#FDCB6E" stroke-width="2.5"/>' +
            '<circle cx="60" cy="90" r="36" fill="url(#fGold)" stroke="#D47242" stroke-width="2"/>' +
            '<circle cx="60" cy="90" r="20" fill="#2D1A0E" stroke="#FFC49B" stroke-width="1.5"/>' +
            '<circle cx="60" cy="90" r="8" fill="#FDCB6E"/>' +
          '</svg>';
        }
      },
      {
        id: "murano_mosaic",
        title: "Murano Millefiori",
        collection: "Venetian Murano",
        desc: "Kaleidoscopic mosaic rosettes in royal purple, turquoise, and gold leaf.",
        unlocked: false,
        stamps: 0,
        renderSVG: function(w, h) {
          return '<svg viewBox="0 0 120 180" style="width: 100%; height: 100%;">' +
            '<defs>' +
              '<linearGradient id="mPurple" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#A29BFE"/><stop offset="100%" stop-color="#6C5CE7"/></linearGradient>' +
            '</defs>' +
            '<rect x="4" y="4" width="112" height="172" rx="8" fill="#100A18" stroke="#A29BFE" stroke-width="2.5"/>' +
            '<circle cx="60" cy="55" r="18" fill="url(#mPurple)" stroke="#FFC49B" stroke-width="1.8"/>' +
            '<circle cx="60" cy="125" r="18" fill="url(#mPurple)" stroke="#FFC49B" stroke-width="1.8"/>' +
            '<circle cx="60" cy="90" r="22" fill="#E84393" stroke="#FFC49B" stroke-width="2"/>' +
          '</svg>';
        }
      },
      {
        id: "prism_bauhaus",
        title: "Prismatic Bauhaus",
        collection: "Modern Prism",
        desc: "Minimalist optical crystal facets with clean geometric diagonal silver bevels.",
        unlocked: false,
        stamps: 0,
        renderSVG: function(w, h) {
          return '<svg viewBox="0 0 120 180" style="width: 100%; height: 100%;">' +
            '<defs>' +
              '<linearGradient id="pCyan" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#00CEC9"/><stop offset="0984E3"/></linearGradient>' +
            '</defs>' +
            '<rect x="4" y="4" width="112" height="172" rx="8" fill="#060E14" stroke="#00CEC9" stroke-width="2.5"/>' +
            '<polygon points="60,20 105,90 60,160 15,90" fill="url(#pCyan)" stroke="#FFFFFF" stroke-width="2"/>' +
            '<line x1="15" y1="90" x2="105" y2="90" stroke="#FFFFFF" stroke-width="1.5"/>' +
            '<line x1="60" y1="20" x2="60" y2="160" stroke="#FFFFFF" stroke-width="1.5"/>' +
          '</svg>';
        }
      }
    ];

    var equippedDeckId = "copper_foil";
    var inspectingDeckId = "copper_foil";

    function getEquippedDeck() {
      for (var i = 0; i < DECK_CATALOG.length; i++) {
        if (DECK_CATALOG[i].id === equippedDeckId) return DECK_CATALOG[i];
      }
      return DECK_CATALOG[0];
    }

    function renderAtelierUI() {
      var grid = document.getElementById('deckCatalogGrid');
      if (!grid) return;

      var html = '';
      for (var i = 0; i < DECK_CATALOG.length; i++) {
        var d = DECK_CATALOG[i];
        var isEquipped = (d.id === equippedDeckId);
        var isInspecting = (d.id === inspectingDeckId);
        var activeClass = isInspecting ? 'active-deck' : '';
        var statusText = isEquipped ? 'Equipped ✓' : (d.unlocked ? 'Unlocked' : (d.stamps + '/3 Stamps ★'));

        html += '<div class="deck-thumb-box ' + activeClass + '" data-sf-deck="' + d.id + '" role="button" tabindex="0">' +
          '<div class="deck-mini-glass-frame">' + d.renderSVG(46, 66) + '</div>' +
          '<div class="deck-thumb-name">' + d.title + '</div>' +
          '<div class="deck-thumb-status">' + statusText + '</div>' +
        '</div>';
      }
      grid.innerHTML = html;

      var deck = null;
      for (var j = 0; j < DECK_CATALOG.length; j++) {
        if (DECK_CATALOG[j].id === inspectingDeckId) { deck = DECK_CATALOG[j]; break; }
      }
      if (!deck) deck = DECK_CATALOG[0];

      document.getElementById('atelierPreviewCard').innerHTML = deck.renderSVG(78, 112);
      document.getElementById('atelierDeckCollection').textContent = deck.collection;
      document.getElementById('atelierDeckTitle').textContent = deck.title;
      document.getElementById('atelierDeckDesc').textContent = deck.desc;

      var btnEquip = document.getElementById('btnEquipDeck');
      var btnStamp = document.getElementById('btnForgeStamp');

      if (deck.id === equippedDeckId) {
        btnEquip.textContent = 'Equipped ✓';
        btnEquip.className = 'deck-equip-btn equipped';
        btnEquip.disabled = true;
        btnStamp.style.display = 'none';
      } else if (deck.unlocked) {
        btnEquip.textContent = 'Equip Theme';
        btnEquip.className = 'deck-equip-btn';
        btnEquip.disabled = false;
        btnStamp.style.display = 'none';
      } else {
        btnEquip.textContent = 'Locked (' + deck.stamps + '/3)';
        btnEquip.className = 'deck-equip-btn equipped';
        btnEquip.disabled = true;
        btnStamp.style.display = 'block';
      }

      updateMainMenuCardBack();
    }

    function selectDeckToInspect(deckId) {
      inspectingDeckId = deckId;
      SoundFX.playGlassTap();
      renderAtelierUI();
    }

    function equipSelectedDeck() {
      var deck = null;
      for (var i = 0; i < DECK_CATALOG.length; i++) {
        if (DECK_CATALOG[i].id === inspectingDeckId) { deck = DECK_CATALOG[i]; break; }
      }
      if (!deck || !deck.unlocked) return;

      equippedDeckId = deck.id;
      SoundFX.playCopperSnap();
      renderAtelierUI();
      renderBoard();
    }

    function updateMainMenuCardBack() {
      var deck = getEquippedDeck();
      var menuPane = document.getElementById('menuHeroCardPane');
      var menuBadge = document.getElementById('menuHeroDeckBadge');
      if (menuPane) menuPane.innerHTML = deck.renderSVG(168, 242);
      if (menuBadge) menuBadge.textContent = deck.title;
      var preloaderCard = document.getElementById('preloaderCardHero');
      if (preloaderCard) preloaderCard.innerHTML = deck.renderSVG(90, 130);
    }

    // --- 4. ACCESSIBILITY & SETTINGS TOGGLES ---
    function toggleLeftHandedMode(isLeftHanded) {
      // The stylesheet mirrors on `.shattered-foil-root.left-handed`;
      // toggling document.body made the mirror a no-op.
      var gameRoot = document.querySelector('.shattered-foil-root');
      if (gameRoot) gameRoot.classList.toggle('left-handed', isLeftHanded);
      SoundFX.playGlassTap();
    }

    function toggleFourColorMode(isFourColor) {
      document.body.classList.toggle('four-color-suits', isFourColor);
      SoundFX.playGlassTap();
      renderBoard();
    }

    // --- 5. SAFE STORAGE & LORE DATABASE ---
    var SafeStorage = {
      getItem: function(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
      },
      setItem: function(key, value) {
        try { localStorage.setItem(key, value); } catch (e) {}
      }
    };

    var HISTORY_LORE = {
      klondike: {
        title: "Klondike: The True Original",
        year: "EST. 1896 • KLONDIKE GOLD RUSH",
        text: "<strong>Klondike</strong> is the world's quintessential solitaire game. Named during the 1896 Klondike Gold Rush in the Canadian Yukon, prospectors and miners played it by candlelight in rugged taverns during brutal northern winters.<br><br>In 1990, Microsoft bundled Klondike into <strong>Windows 3.0</strong> (coded by intern Wes Cherry), turning it into the most played video game in human history."
      },
      spider: {
        title: "Spider Solitaire: Tactical Sequences",
        year: "EST. 1949 • 2-DECK PUZZLE",
        text: "<strong>Spider Solitaire</strong> was created in 1949 and named for its eight foundation legs, resembling a spider. Unlike Klondike, Spider uses two full decks (104 cards) across 10 columns, requiring players to build complete 13-card same-suit runs from King to Ace to clear them from the board."
      },
      freecell: {
        title: "FreeCell: The Solvable Masterpiece",
        year: "EST. 1978 • PAUL ALFILLE",
        text: "Created by Paul Alfille in 1978, <strong>FreeCell</strong> revolutionized card puzzles by dealing all 52 cards face-up and providing 4 open holding 'cells'. Unlike luck-dependent games, virtually 100% of all FreeCell deals are mathematically solvable through pure forward planning."
      },
      tripeaks: {
        title: "TriPeaks: The Mosaic Chain",
        year: "EST. 1989 • ROBERT HOGUE",
        text: "Invented by Robert Hogue in 1989, <strong>TriPeaks</strong> combines elements of Pyramid and Golf. Cards are arranged in three overlapping pyramid peaks, rewarding quick arithmetic instincts and streak multipliers by clearing cards ±1 in rank."
      },
      pyramid: {
        title: "Pyramid: Ancient Pair Arithmetic",
        year: "CLASSICAL GEOMETRIC SOLITAIRE",
        text: "<strong>Pyramid Solitaire</strong> challenges players to dismantle a 28-card triangle by pairing exposed cards whose numeric values sum exactly to 13 (Kings count as 13 alone). It is one of the oldest recorded geometric pairing pastimes."
      }
    };

    function showHistory(modeKey) {
      var lore = HISTORY_LORE[modeKey];
      if (!lore) return;
      document.getElementById('historyTitle').textContent = lore.title;
      document.getElementById('historyContent').innerHTML = 
        '<div class="history-card">' +
          '<div class="history-year">' + lore.year + '</div>' +
          '<p>' + lore.text + '</p>' +
        '</div>';
      closeModal('quickPlayModal');
      openModal('historyModal');
    }

    // --- 6. THEME CONTROLLER ---
    var currentActiveTheme = 'daylight';
    var THEME_LABELS = {
      daylight: 'Cathedral Daylight',
      dark: 'Dark Cathedral Oak',
      sapphire: 'Cathedral Sapphire',
      amethyst: 'Amethyst Sanctuary',
      obsidian: 'Obsidian Noir (OLED)'
    };

    function openThemeSelector() {
      closeModal('settingsModal');
      openModal('themeSelectModal');
    }

    // Applies the visual theme only. No modal side effects, so it is safe to
    // call during boot when restoring a saved preference.
    function applyTheme(themeKey, themeLabel) {
      currentActiveTheme = themeKey;
      document.body.setAttribute('data-theme', themeKey);
      try { localStorage.setItem('shattered_foil_theme', themeKey); } catch (e) {}
      var themeLabelEl = document.getElementById('currentThemeLabel');
      if (themeLabelEl) themeLabelEl.textContent = themeLabel;
      var metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', getComputedStyle(document.body).getPropertyValue('--bg-canvas').trim() || '#E6DCC8');
      }

      var cards = document.querySelectorAll('.theme-card-option');
      for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        var isActive = card.id === ('optTheme-' + themeKey);
        card.classList.toggle('active', isActive);
        var labelEl = card.querySelector('span:last-child');
        if (labelEl) {
          labelEl.textContent = isActive ? 'Active' : 'Select';
          labelEl.style.color = isActive ? 'var(--copper-foil-bright)' : 'var(--text-muted)';
        }
      }

    }

    // User-facing pick from the Select Atmosphere modal.
    function selectAtmosphere(themeKey, themeLabel) {
      applyTheme(themeKey, themeLabel);
      closeModal('themeSelectModal');
      openModal('settingsModal');
    }

    // --- 7. GDPR & PRIVACY CONSENT MANAGEMENT ---
    // --- 8. FTUE ORCHESTRATOR ---
    var sponsorSplash = document.getElementById('sponsorSplash');
    var gamePreloader = document.getElementById('gamePreloader');
    var progressFill = document.getElementById('progressFill');
    var loaderStatus = document.getElementById('loaderStatus');
    var consentModal = document.getElementById('consentModal');

    var LOADING_STEPS = [
      { progress: 25, text: "Calibrating Stained Glass Shaders..." },
      { progress: 60, text: "Pre-Calculating Solvable Seeds..." },
      { progress: 90, text: "Tuning Acoustic Glass Soundbank..." },
      { progress: 100, text: "Studio Ready." }
    ];

    var hasStartedInit = false;
    var preloaderFinished = false;

    function skipSplashFast() {
      if (sponsorSplash) {
        sponsorSplash.classList.add('fade-out');
        sponsorSplash.style.display = 'none';
      }
      if (!preloaderFinished) {
        runPreloader(function() { finishPreloaderFlow(); });
      }
    }

    function runPreloader(onComplete) {
      var stepIndex = 0;
      function nextStep() {
        if (stepIndex < LOADING_STEPS.length) {
          var step = LOADING_STEPS[stepIndex];
          if (progressFill) progressFill.style.width = step.progress + '%';
          if (loaderStatus) loaderStatus.textContent = step.text;
          stepIndex++;
          setTimeout(nextStep, 160);
        } else {
          setTimeout(onComplete, 180);
        }
      }
      nextStep();
    }

    function finishPreloaderFlow() {
      preloaderFinished = true;
      if (gamePreloader) {
        gamePreloader.classList.add('hidden');
        gamePreloader.style.display = 'none';
      }
      
    }

    function restoreSavedTheme() {
      var saved = SafeStorage.getItem('shattered_foil_theme');
      if (!saved || !THEME_LABELS[saved]) return;
      applyTheme(saved, THEME_LABELS[saved]);
    }

    function initExperience() {
      if (hasStartedInit) return;
      hasStartedInit = true;

      restoreSavedTheme();
      restoreDisplayPreferences();

      updateMainMenuCardBack();

      if (gamePreloader) gamePreloader.style.display = 'none';
      preloaderFinished = true;
    }

    // --- 9. FULL 5-GAME SUITE CONTROLLER & ENGINE ---
    var SUITS = [
      { name: 'spades', symbol: '♠', cssClass: 'suit-spades', isRed: false, fndIndex: 0 },
      { name: 'hearts', symbol: '♥', cssClass: 'suit-hearts', isRed: true, fndIndex: 1 },
      { name: 'diamonds', symbol: '♦', cssClass: 'suit-diamonds', isRed: true, fndIndex: 2 },
      { name: 'clubs', symbol: '♣', cssClass: 'suit-clubs', isRed: false, fndIndex: 3 }
    ];
    var RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

    var activeGameMode = 'klondike';
    var stock = [];
    var waste = [];
    var foundations = [[], [], [], []];
    var tableau = [[], [], [], [], [], [], []];
    var freeCells = [null, null, null, null];
    var undoHistory = [];
    var gameStepLogs = [];

    var hasActiveGame = false;
    var score = 0;
    var moves = 0;
    var timerSeconds = 0;
    var timerInterval = null;
    var isWon = false;

    function launchGameMode(modeKey) {
      activeGameMode = modeKey;
      closeModal('quickPlayModal');
      startNewDeal();
    }

    function startDailyChallenge() {
      activeGameMode = 'klondike';
      startNewDeal(true);
    }

    function startMusicIfAllowed() {
      if (isZenMusicEnabled && stageActive && !document.hidden) ZenMusicEngine.start();
    }

    function handleHeroButtonClick() {
      if (hasActiveGame && !isWon) {
        resumeActiveGame();
      } else {
        startNewDeal();
      }
    }

    function startNewDeal(isDaily) {
      root.dataset.mode = activeGameMode;
      onPlay();
      closeModal('quickPlayModal');
      closeModal('dailyModal');
      closeModal('victoryModal');
      closeModal('campaignModal');
      document.getElementById('mainMenuView').classList.add('view-hidden');
      document.getElementById('gameplayView').classList.remove('view-hidden');

      cancelAutoComplete();
      hasActiveGame = true;
      score = 0;
      moves = 0;
      timerSeconds = 0;
      isWon = false;
      undoHistory = [];
      gameStepLogs = [];

      var modeTitles = {
        klondike: 'Klondike',
        spider: 'Spider Solitaire',
        freecell: 'FreeCell',
        tripeaks: 'TriPeaks',
        pyramid: 'Pyramid'
      };
      document.getElementById('hudModeName').textContent = modeTitles[activeGameMode] || 'Klondike';

      startTimer();
      updateHUD();
      dealSelectedGameMode(isDaily);
      recordStep("New " + (modeTitles[activeGameMode] || 'Klondike') + " Deal started", 0);
      startMusicIfAllowed();
    }

    function resumeActiveGame() {
      onPlay();
      closeModal('quickPlayModal');
      closeModal('dailyModal');
      document.getElementById('mainMenuView').classList.add('view-hidden');
      document.getElementById('gameplayView').classList.remove('view-hidden');

      startTimer();
      updateHUD();
      renderBoard();
      startMusicIfAllowed();
    }

    function startTimer() {
      clearInterval(timerInterval);
      timerInterval = setInterval(function() {
        timerSeconds++;
        var mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
        var secs = String(timerSeconds % 60).padStart(2, '0');
        document.getElementById('hudTimer').textContent = mins + ':' + secs;
      }, 1000);
    }

    function returnToMenu() {
      cancelAutoComplete();
      clearInterval(timerInterval);
      document.getElementById('gameplayView').classList.add('view-hidden');
      document.getElementById('mainMenuView').classList.remove('view-hidden');
      ZenMusicEngine.stop(true);
      updateMainMenuHeroButton();
    }

    function suspendAudio() {
      clearInterval(musicSchedulerTimer);
      musicSchedulerTimer = null;
      if (audioCtx && audioCtx.state === 'running') {
        audioCtx.suspend().catch(function() {});
      }
    }

    function setStageActive(next) {
      if (stageActive === next) return;
      stageActive = next;
      if (!next) {
        cancelAutoComplete();
        pausedForInactivity = false;
        root.querySelectorAll('.modal-overlay.open').forEach(function(modal) { closeModal(modal.id); });
        if (hasActiveGame || !document.getElementById('gameplayView').classList.contains('view-hidden')) returnToMenu();
        ZenMusicEngine.stop(true);
        suspendAudio();
      }
    }

    function handleStageActiveChange(event) {
      var detail = event && event.detail;
      if (!detail || detail.slug !== 'shattered-foil') return;
      setStageActive(Boolean(detail.active));
    }

    function pauseForInactivity() {
      if (!stageActive) return;
      cancelAutoComplete();
      if (isZenMusicPlaying) pausedForInactivity = true;
      ZenMusicEngine.stop(true);
      clearInterval(timerInterval);
      suspendAudio();
    }

    function resumeFromInactivity() {
      if (!stageActive || document.hidden || !windowFocused) return;
      if (pausedForInactivity) {
        pausedForInactivity = false;
        startMusicIfAllowed();
      }
      var gameplayView = document.getElementById('gameplayView');
      if (hasActiveGame && !isWon && gameplayView && !gameplayView.classList.contains('view-hidden')) {
        startTimer();
      }
      relayoutBoardSoon();
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        pauseForInactivity();
        return;
      }
      resumeFromInactivity();
    }

    function handleWindowBlur() {
      windowFocused = false;
      pauseForInactivity();
    }

    function handleWindowFocus() {
      windowFocused = true;
      resumeFromInactivity();
    }

    function updateMainMenuHeroButton() {
      var heroMainText = document.getElementById('heroMainText');
      var heroSubText = document.getElementById('heroSubText');
      var heroBadgeText = document.getElementById('heroBadgeText');

      if (hasActiveGame && !isWon) {
        heroMainText.textContent = "Resume Game";
        var mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
        var secs = String(timerSeconds % 60).padStart(2, '0');
        heroSubText.textContent = activeGameMode.toUpperCase() + " • Score: " + score + " • " + mins + ":" + secs;
        heroBadgeText.textContent = "Resume ›";
        heroBadgeText.style.background = "rgba(240, 142, 88, 0.25)";
      } else {
        heroMainText.textContent = "Play Solitaire";
        heroSubText.textContent = "Classic Klondike • True Original";
        heroBadgeText.textContent = "Start";
        heroBadgeText.style.background = "rgba(200, 100, 50, 0.2)";
      }
    }

    function dealSelectedGameMode(isDaily) {
      var deck = [];
      var idCounter = 1;
      var numDecks = (activeGameMode === 'spider') ? 2 : 1;

      for (var d = 0; d < numDecks; d++) {
        for (var s = 0; s < 4; s++) {
          for (var r = 0; r < 13; r++) {
            deck.push({
              id: 'card-' + (idCounter++),
              suitIndex: s,
              suit: SUITS[s].symbol,
              cssClass: SUITS[s].cssClass,
              isRed: SUITS[s].isRed,
              rankIndex: r + 1,
              rank: RANKS[r],
              isFaceUp: false
            });
          }
        }
      }

      for (var i = deck.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var temp = deck[i];
        deck[i] = deck[j];
        deck[j] = temp;
      }

      var tableauRow = document.getElementById('tableauRow');
      tableauRow.className = 'tableau-grid-row';

      if (activeGameMode === 'klondike') {
        tableau = [[], [], [], [], [], [], []];
        for (var col = 0; col < 7; col++) {
          for (var row = 0; row <= col; row++) {
            var c = deck.pop();
            if (row === col) c.isFaceUp = true;
            tableau[col].push(c);
          }
        }
        stock = deck;
        waste = [];
        foundations = [[], [], [], []];
      } else if (activeGameMode === 'spider') {
        tableauRow.classList.add('spider-grid');
        tableau = [[], [], [], [], [], [], [], [], [], []];
        for (var cCol = 0; cCol < 10; cCol++) {
          var count = (cCol < 4) ? 6 : 5;
          for (var rRow = 0; rRow < count; rRow++) {
            var sc = deck.pop();
            if (rRow === count - 1) sc.isFaceUp = true;
            tableau[cCol].push(sc);
          }
        }
        stock = deck;
        waste = [];
        foundations = [[], [], [], []];
      } else if (activeGameMode === 'freecell') {
        tableauRow.classList.add('freecell-grid');
        tableau = [[], [], [], [], [], [], [], []];
        var fcIndex = 0;
        while (deck.length > 0) {
          var fcc = deck.pop();
          fcc.isFaceUp = true;
          tableau[fcIndex % 8].push(fcc);
          fcIndex++;
        }
        freeCells = [null, null, null, null];
        stock = [];
        waste = [];
        foundations = [[], [], [], []];
      } else {
        tableau = [[], [], [], [], [], [], []];
        for (var ac = 0; ac < 7; ac++) {
          for (var ar = 0; ar <= ac; ar++) {
            var arc = deck.pop();
            arc.isFaceUp = true;
            tableau[ac].push(arc);
          }
        }
        stock = deck;
        waste = [];
        foundations = [[], [], [], []];
      }

      renderBoard();
    }

    function recordStep(description, points) {
      gameStepLogs.push({
        stepNumber: gameStepLogs.length + 1,
        time: document.getElementById('hudTimer').textContent,
        description: description,
        points: points > 0 ? ('+' + points) : (points < 0 ? String(points) : '0')
      });
    }

    function renderStepsTimelineModal() {
      document.getElementById('stepModalMoves').textContent = moves;
      document.getElementById('stepModalScore').textContent = score;
      document.getElementById('stepModalTime').textContent = document.getElementById('hudTimer').textContent;

      var scrubber = document.getElementById('timelineScrubberRange');
      var scrubberLabel = document.getElementById('scrubberPosLabel');
      if (scrubber) {
        scrubber.max = undoHistory.length;
        scrubber.value = undoHistory.length;
      }
      if (scrubberLabel) {
        scrubberLabel.textContent = 'Step ' + moves + ' / ' + moves;
      }

      var listContainer = document.getElementById('stepsTimelineList');
      if (gameStepLogs.length === 0) {
        listContainer.innerHTML = '<div style="color: var(--text-muted); text-align: center; padding: 12px;">No moves recorded yet.</div>';
        return;
      }

      var html = '';
      for (var i = gameStepLogs.length - 1; i >= 0; i--) {
        var log = gameStepLogs[i];
        html += '<div class="step-entry">' +
          '<span class="step-num">#' + log.stepNumber + '</span>' +
          '<span class="step-desc">' + log.description + ' <small style="color: var(--text-muted);">(' + log.time + ')</small></span>' +
          '<span class="step-pts">' + log.points + '</span>' +
        '</div>';
      }
      listContainer.innerHTML = html;
    }

    function handleScrubTimeline(targetStep) {
      while (undoHistory.length > targetStep && undoHistory.length > 0) {
        undoMove();
      }
      document.getElementById('scrubberPosLabel').textContent = 'Step ' + targetStep + ' / ' + moves;
    }

    function saveStateForUndo() {
      undoHistory.push({
        stock: JSON.parse(JSON.stringify(stock)),
        waste: JSON.parse(JSON.stringify(waste)),
        foundations: JSON.parse(JSON.stringify(foundations)),
        tableau: JSON.parse(JSON.stringify(tableau)),
        freeCells: JSON.parse(JSON.stringify(freeCells)),
        score: score,
        moves: moves,
        stepLogsCount: gameStepLogs.length
      });
      if (undoHistory.length > 50) undoHistory.shift();
      document.getElementById('btnUndo').disabled = false;
    }

    function undoMove() {
      if (undoHistory.length === 0) return;
      clearHints();
      SoundFX.playGlassTap();
      var prev = undoHistory.pop();
      stock = prev.stock;
      waste = prev.waste;
      foundations = prev.foundations;
      tableau = prev.tableau;
      freeCells = prev.freeCells || [null, null, null, null];
      score = prev.score;
      moves = prev.moves;
      gameStepLogs = gameStepLogs.slice(0, prev.stepLogsCount);
      recordStep("Undid last move", 0);
      updateHUD();
      renderBoard();
      if (undoHistory.length === 0) document.getElementById('btnUndo').disabled = true;
    }

    function updateHUD() {
      document.getElementById('hudScore').textContent = score;
      document.getElementById('btnUndo').disabled = (undoHistory.length === 0);
      refreshAutoComplete();
    }

    // --- AUTO-COMPLETE (foundation cascade) ---
    // Eligibility and move choice live in shatteredFoilAutoComplete.js. This
    // block only drives timing: one card at a time, each landing through the
    // same foundation rules a tap uses, so score, moves, undo and the win check
    // match hand play. The whole cascade is a single undo entry.
    var AUTO_FLIGHT_MS = 180;
    var AUTO_GAP_MS = 60;
    var AUTO_REDUCED_GAP_MS = 110;
    var AUTO_START_DELAY_MS = 450;
    var autoFinishEnabled = false;  // off = show the Auto-Complete button instead
    var autoCompleteRun = null;     // { timer, flight, moves, cancelled } while a cascade runs
    var autoFinishTimer = null;     // delayed start when Auto-Finish is on

    function getAutoCompleteState() {
      return { mode: activeGameMode, won: isWon, stock: stock, waste: waste,
               foundations: foundations, tableau: tableau, freeCells: freeCells };
    }

    function prefersReducedMotion() {
      return !!(globalThis.matchMedia && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function refreshAutoComplete() {
      var btn = document.getElementById('btnAutoComplete');
      var eligible = !!hasActiveGame && !autoCompleteRun && evaluateAutoComplete(getAutoCompleteState()).eligible;
      if (btn) btn.style.display = (eligible && !autoFinishEnabled) ? '' : 'none';
      if (eligible && autoFinishEnabled) {
        if (!autoFinishTimer) {
          autoFinishTimer = setTimeout(function () { autoFinishTimer = null; startAutoComplete(); }, AUTO_START_DELAY_MS);
        }
      } else if (autoFinishTimer) {
        clearTimeout(autoFinishTimer); autoFinishTimer = null;
      }
    }

    function startAutoComplete() {
      if (autoCompleteRun || !stageActive || !hasActiveGame) return;
      if (!evaluateAutoComplete(getAutoCompleteState()).eligible) return;
      clearHints();
      saveStateForUndo();
      autoCompleteRun = { timer: null, flight: null, moves: 0, cancelled: false };
      refreshAutoComplete();
      stepAutoComplete();
    }

    function stepAutoComplete() {
      var run = autoCompleteRun;
      if (!run) return;
      var move = findFoundationMove(getAutoCompleteState());
      if (!move) { autoCompleteRun = null; updateHUD(); return; }
      var reduced = prefersReducedMotion();
      var land = function () {
        if (autoCompleteRun !== run) return;          // cancelled while flying
        commitAutoMove(move);
        if (autoCompleteRun !== run) return;          // the last card completed the game
        run.timer = setTimeout(stepAutoComplete, reduced ? AUTO_REDUCED_GAP_MS : AUTO_GAP_MS);
      };
      // Reduced motion keeps the same card-by-card state changes and sounds,
      // but skips the flight so nothing sweeps across the table.
      if (!reduced) run.flight = launchAutoFlight(move, land);
      if (reduced || !run.flight) land();
    }

    function commitAutoMove(move) {
      var col = tableau[move.col];
      var card = col[col.length - 1];
      if (!card || !canDropOnFoundation(card, move.fnd)) { autoCompleteRun = null; updateHUD(); return; }
      col.pop();
      foundations[move.fnd].push(card);
      score += 15;
      moves++;
      if (autoCompleteRun) autoCompleteRun.moves++;
      SoundFX.playFoundationChime(move.fnd);
      recordStep("Auto-completed " + card.rank + card.suit + " to Foundation", 15);
      afterMoveCleanup({ type: 'tableau', col: move.col });
      if (isWon) { autoCompleteRun = null; updateHUD(); }
    }

    // Stops a run and its timers without touching the board. Returns the run
    // that was stopped, or null.
    function stopAutoComplete() {
      var run = autoCompleteRun;
      clearTimeout(autoFinishTimer); autoFinishTimer = null;
      if (!run) return null;
      autoCompleteRun = null;
      run.cancelled = true;
      clearTimeout(run.timer);
      if (run.flight) run.flight.cancel();
      return run;
    }

    // Called on leaving the stage, going to the menu, hiding the page, or a new
    // deal. A run that has not landed a card leaves no undo entry behind.
    function cancelAutoComplete() {
      var run = stopAutoComplete();
      if (!run) return;
      if (run.moves === 0 && undoHistory.length) undoHistory.pop();
      renderBoard();
      updateHUD();
    }

    // Any direct input on the stage stops a run. Idle input leaves the
    // Auto-Finish countdown alone.
    function onStageInteraction() {
      if (autoCompleteRun) cancelAutoComplete();
    }

    function launchAutoFlight(move, onLanded) {
      var card = tableau[move.col][tableau[move.col].length - 1];
      var source = root.querySelector('.game-card[data-id="' + card.id + '"]');
      var target = document.getElementById('fnd-' + move.fnd);
      var host = document.getElementById('appFrame') || root;
      if (!source || !target || typeof source.animate !== 'function') return null;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

      // Flight coordinates are host-local; undo any CSS scale on the stage.
      var hostRect = host.getBoundingClientRect();
      var scale = (host.offsetWidth ? hostRect.width / host.offsetWidth : 1) || 1;
      var from = source.getBoundingClientRect();
      var to = target.getBoundingClientRect();

      var fly = createCardElement(card, { type: 'tableau', col: move.col });
      fly.removeAttribute('data-id');
      fly.removeAttribute('role');
      fly.tabIndex = -1;
      fly.setAttribute('aria-hidden', 'true');
      fly.classList.add('sf-auto-flight');
      fly.style.left = ((from.left - hostRect.left) / scale) + 'px';
      fly.style.top = ((from.top - hostRect.top) / scale) + 'px';
      fly.style.width = (from.width / scale) + 'px';
      fly.style.height = (from.height / scale) + 'px';
      host.appendChild(fly);
      source.classList.add('drag-source-hidden');

      var dx = (to.left + (to.width - from.width) / 2 - from.left) / scale;
      var dy = (to.top + (to.height - from.height) / 2 - from.top) / scale;
      var anim = fly.animate([
        { transform: 'translate3d(0px, 0px, 0) scale(1)' },
        { transform: 'translate3d(' + dx + 'px, ' + dy + 'px, 0) scale(0.96)' }
      ], { duration: AUTO_FLIGHT_MS, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
      var flight = {
        active: true,
        cancel: function () {
          if (!flight.active) return;
          flight.active = false;
          anim.cancel();
          fly.remove();
        }
      };
      anim.onfinish = function () {
        if (!flight.active) return;
        flight.active = false;
        fly.remove();
        onLanded();
      };
      return flight;
    }

    function toggleAutoFinish(enabled) {
      autoFinishEnabled = !!enabled;
      try { localStorage.setItem('shattered_foil_auto_finish', String(autoFinishEnabled)); } catch (e) {}
      SoundFX.playGlassTap();
      refreshAutoComplete();
    }

    // --- DIRECT TOUCH STOCK & WASTE DRAWING ---
    function drawFromStock() {
      if (isWon) return;
      clearHints();
      saveStateForUndo();
      moves++;

      if (stock.length > 0) {
        var card = stock.pop();
        card.isFaceUp = true;
        waste.push(card);
        SoundFX.playGlassTap();
        recordStep("Drew " + card.rank + card.suit + " (" + stock.length + " left)", 0);
      } else {
        if (waste.length === 0) return;
        while (waste.length > 0) {
          var c = waste.pop();
          c.isFaceUp = false;
          stock.push(c);
        }
        score = Math.max(0, score - 20);
        SoundFX.playCopperSnap();
        recordStep("Recycled waste to stock", -20);
      }
      updateHUD();
      renderBoard();
    }

    // --- RULES VALIDATION ---
    function canDropOnFoundation(card, fndIndex) {
      var fndPile = foundations[fndIndex];
      if (card.suitIndex !== fndIndex) return false;
      if (fndPile.length === 0) {
        return card.rankIndex === 1; // Must be Ace
      }
      var topCard = fndPile[fndPile.length - 1];
      return card.rankIndex === topCard.rankIndex + 1;
    }

    function canDropOnTableau(card, colIndex) {
      var colPile = tableau[colIndex];
      if (colPile.length === 0) {
        return card.rankIndex === 13; // King only
      }
      var topCard = colPile[colPile.length - 1];
      if (!topCard.isFaceUp) return false;
      return card.isRed !== topCard.isRed && card.rankIndex === topCard.rankIndex - 1;
    }

    // --- AUTO-MOVE (TOUCH/TAP TO MOVE) ---
    function tryAutoMoveCard(card, sourceLocation) {
      if (isWon || !card.isFaceUp) return;
      clearHints();

      // The cards that would travel with this one. removeCardFromSource()
      // splices a tableau column from this card to the end, so anything above
      // it comes along whether we want it or not.
      var movingStack = getStackFromSource(card, sourceLocation);

      // Foundations take exactly one card. Without this guard, tapping a
      // buried card sent that single card to the foundation while the splice
      // silently deleted every card stacked on top of it.
      var isTopCard = movingStack.length === 1;

      // A buried run only travels as a unit if it is a genuine descending,
      // alternating-colour sequence -- the same rule drag enforces.
      var stackIsMovable = isTopCard || isSequentialRun(movingStack);

      // 1. Foundation Move
      for (var f = 0; f < 4; f++) {
        if (isTopCard && canDropOnFoundation(card, f)) {
          saveStateForUndo();
          removeCardFromSource(card, sourceLocation);
          foundations[f].push(card);
          score += 15;
          moves++;
          SoundFX.playFoundationChime(f);
          recordStep("Moved " + card.rank + card.suit + " to Foundation", 15);
          afterMoveCleanup(sourceLocation);
          return;
        }
      }

      // 2. Tableau Move
      if (!stackIsMovable) return;

      for (var c = 0; c < tableau.length; c++) {
        if (sourceLocation.type === 'tableau' && sourceLocation.col === c) continue;
        if (canDropOnTableau(card, c)) {
          saveStateForUndo();
          removeCardFromSource(card, sourceLocation);
          for (var k = 0; k < movingStack.length; k++) {
            tableau[c].push(movingStack[k]);
          }
          score += 5;
          moves++;
          SoundFX.playCopperSnap();
          recordStep("Placed " + card.rank + card.suit + " on Col " + (c+1), 5);
          afterMoveCleanup(sourceLocation);
          return;
        }
      }
    }

    function getStackFromSource(card, source) {
      if (source.type === 'tableau') {
        var col = tableau[source.col];
        var idx = -1;
        for (var i = 0; i < col.length; i++) {
          if (col[i].id === card.id) { idx = i; break; }
        }
        return col.slice(idx);
      }
      return [card];
    }

    function removeCardFromSource(card, source) {
      if (source.type === 'waste') {
        waste.pop();
      } else if (source.type === 'tableau') {
        var col = tableau[source.col];
        var idx = -1;
        for (var i = 0; i < col.length; i++) {
          if (col[i].id === card.id) { idx = i; break; }
        }
        col.splice(idx);
      } else if (source.type === 'foundation') {
        foundations[source.fnd].pop();
      }
    }

    function afterMoveCleanup(source) {
      if (source.type === 'tableau') {
        var col = tableau[source.col];
        if (col.length > 0 && !col[col.length - 1].isFaceUp) {
          col[col.length - 1].isFaceUp = true;
          score += 10;
          SoundFX.playGlassTap();
          recordStep("Turned up card in Col " + (source.col+1), 10);
        }
      }

      checkWinCondition();
      updateHUD();
      renderBoard();
    }

    function checkWinCondition() {
      var totalFoundationCards = 0;
      for (var f = 0; f < 4; f++) totalFoundationCards += foundations[f].length;

      if (totalFoundationCards === 52) {
        isWon = true;
        hasActiveGame = false;
        clearInterval(timerInterval);
        score += 500;
        SoundFX.playVictoryFanfare();
        recordStep("Window Assembled! Solitaire Complete.", 500);
        document.getElementById('vicScore').textContent = score;
        document.getElementById('vicMoves').textContent = moves;
        var mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
        var secs = String(timerSeconds % 60).padStart(2, '0');
        document.getElementById('vicTime').textContent = mins + ':' + secs;
        openModal('victoryModal');
        updateMainMenuHeroButton();
      }
    }

    function closeVictoryAndRestart() {
      closeModal('victoryModal');
      startNewDeal();
    }

    // --- SMART HINTS ---
    function giveSmartHint() {
      clearHints();
      SoundFX.playGlassTap();
      if (waste.length > 0) {
        var topWaste = waste[waste.length - 1];
        for (var f = 0; f < 4; f++) {
          if (canDropOnFoundation(topWaste, f)) {
            highlightCard(topWaste.id);
            return;
          }
        }
        for (var c = 0; c < tableau.length; c++) {
          if (canDropOnTableau(topWaste, c)) {
            highlightCard(topWaste.id);
            return;
          }
        }
      }
      for (var cCol = 0; cCol < tableau.length; cCol++) {
        var col = tableau[cCol];
        for (var i = 0; i < col.length; i++) {
          var card = col[i];
          if (!card.isFaceUp) continue;
          for (var fFnd = 0; fFnd < 4; fFnd++) {
            if (i === col.length - 1 && canDropOnFoundation(card, fFnd)) {
              highlightCard(card.id);
              return;
            }
          }
          for (var tc = 0; tc < tableau.length; tc++) {
            if (tc !== cCol && canDropOnTableau(card, tc)) {
              if (i === 0 && card.rankIndex === 13 && tableau[tc].length === 0) continue;
              highlightCard(card.id);
              return;
            }
          }
        }
      }
      if (stock.length > 0 || waste.length > 0) {
        var stockSlot = document.getElementById('stockSlot');
        stockSlot.style.boxShadow = '0 0 16px #F1C40F';
        setTimeout(function() { stockSlot.style.boxShadow = ''; }, 2000);
      }
    }

    function highlightCard(cardId) {
      var el = document.querySelector('[data-id="' + cardId + '"]');
      if (el) {
        el.classList.add('highlight-hint');
        setTimeout(function() { el.classList.remove('highlight-hint'); }, 2500);
      }
    }

    function clearHints() {
      var hints = document.querySelectorAll('.highlight-hint');
      for (var i = 0; i < hints.length; i++) hints[i].classList.remove('highlight-hint');
    }

    // --- BOARD RENDERING (IMMACULATE CRISP CARDS) ---
    function renderBoard() {
      var activeDeck = getEquippedDeck();

      // 1. Stock Pile (Column 6 of Top Grid)
      var stockSlot = document.getElementById('stockSlot');
      var countBadge = document.getElementById('stockCountBadge');
      var stockIcon = document.getElementById('stockIcon');

      if (stock.length > 0) {
        stockSlot.style.borderColor = 'var(--copper-foil-bright)';
        stockSlot.innerHTML = activeDeck.renderSVG(100, 142) + '<span class="stock-counter-badge" id="stockCountBadge">' + stock.length + '</span>';
      } else {
        stockSlot.style.background = 'rgba(0,0,0,0.25)';
        stockSlot.style.borderColor = 'rgba(200, 100, 50, 0.35)';
        stockSlot.innerHTML = '<span style="font-size: 16px; opacity: 0.4;">🔄</span>';
      }

      // 2. Waste Pile (Column 5 of Top Grid)
      var wasteSlot = document.getElementById('wasteSlot');
      wasteSlot.innerHTML = '';
      if (waste.length > 0) {
        var topWaste = waste[waste.length - 1];
        var wasteCard = createCardElement(topWaste, { type: 'waste' });
        wasteSlot.appendChild(wasteCard);
      } else {
        wasteSlot.innerHTML = '<span style="font-size: 8.5px; opacity: 0.35; pointer-events: none;">WASTE</span>';
      }

      // 3. Foundations (Columns 0-3 of Top Grid)
      for (var f = 0; f < 4; f++) {
        var fndSlot = document.getElementById('fnd-' + f);
        fndSlot.innerHTML = '';
        if (foundations[f].length > 0) {
          var topCard = foundations[f][foundations[f].length - 1];
          var fndCard = createCardElement(topCard, { type: 'foundation', fnd: f });
          fndSlot.appendChild(fndCard);
        } else {
          fndSlot.textContent = SUITS[f].symbol;
        }
      }

      // 4. Tableau Columns
      var colCount = tableau.length;
      var colContainerParent = document.getElementById('tableauRow');
      colContainerParent.innerHTML = '';

      var builtCols = [];
      for (var c = 0; c < colCount; c++) {
        var colDiv = document.createElement('div');
        colDiv.className = 'tableau-col';
        colDiv.id = 'col-' + c;
        colDiv.innerHTML = '<div class="card-slot"></div>';

        var colCards = tableau[c];
        var colEls = [];
        for (var idx = 0; idx < colCards.length; idx++) {
          var cardEl = createCardElement(colCards[idx], { type: 'tableau', col: c, index: idx });
          colDiv.appendChild(cardEl);
          colEls.push(cardEl);
        }
        colContainerParent.appendChild(colDiv);
        builtCols.push(colEls);
      }

      layoutTableauFan(colContainerParent, builtCols, colCount);
    }

    // Positions the cards in each tableau column.
    //
    // The old code used a flat 21px step, but the corner index needs ~28px of
    // exposed card to render un-clipped, so ranks and suits on covered cards
    // were being cut in half. Face-down cards carry no information, so they
    // overlap tightly and hand their spare room to the face-up cards. If a
    // column still runs past the bottom of the board the whole fan is scaled
    // down proportionally rather than spilling out of the clipped board area.
    function layoutTableauFan(container, builtCols, colCount) {
      var narrow = colCount > 7;
      var gapUp = narrow ? 22 : 28;
      var gapDown = narrow ? 11 : 14;
      var minScale = 0.4;

      var firstCol = container.firstChild;
      var cardW = firstCol ? firstCol.clientWidth : 0;
      var cardH = cardW ? cardW * 1.42 : 0;
      var availH = container.clientHeight;

      for (var c = 0; c < builtCols.length; c++) {
        var els = builtCols[c];
        var pile = tableau[c];
        if (!els.length) continue;

        var gaps = [];
        var stackH = cardH;
        for (var i = 1; i < els.length; i++) {
          var g = pile[i - 1].isFaceUp ? gapUp : gapDown;
          gaps.push(g);
          stackH += g;
        }

        // Only compress when we actually know the box and it overflows.
        var scale = 1;
        if (cardH > 0 && availH > cardH && stackH > availH && stackH > cardH) {
          scale = (availH - cardH) / (stackH - cardH);
          if (scale < minScale) scale = minScale;
          if (scale > 1) scale = 1;
        }

        // Immersive floors keep corner ranks legible, but they must never push a
        // column past the board (that would scroll the tableau). When the floors
        // would overflow, the proportional fan is used instead, which fits.
        var immersive = root.closest('[data-immersive="on"]');
        var steps = [];
        var floored = 0;
        for (var s = 1; s < els.length; s++) {
          var minimum = pile[s - 1].isFaceUp ? 18 : 8;
          var step = immersive ? Math.max(minimum, gaps[s - 1] * scale) : gaps[s - 1] * scale;
          steps.push(step);
          floored += step;
        }
        if (immersive && cardH > 0 && availH > 0 && cardH + floored > availH) {
          steps = gaps.map(function (gap) { return gap * scale; });
        }
        var top = 0;
        els[0].style.top = '0px';
        for (var j = 1; j < els.length; j++) {
          top += steps[j - 1];
          els[j].style.top = Math.round(top) + 'px';
        }
        els[0].parentElement.style.minHeight = immersive ? Math.ceil(top + cardH) + 'px' : '';
      }
    }

    function createCardElement(card, sourceLocation) {
      var el = document.createElement('div');
      el.className = 'game-card ' + card.cssClass + ' ' + (!card.isFaceUp ? 'face-down' : '');
      el.setAttribute('data-id', card.id);
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', card.isFaceUp ? card.rank + ' ' + card.suit : 'Face-down card');
      el.addEventListener('keydown', function(event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (card.isFaceUp) tryAutoMoveCard(card, sourceLocation);
          else el.click();
        }
      });

      if (card.isFaceUp) {
        // Pure, Luminous Face-Up Design (Zero Center Clutter)
        el.innerHTML = 
          '<div class="card-inner-fillet"></div>' +
          '<div class="card-corner">' +
            '<span class="card-rank">' + card.rank + '</span>' +
            '<span class="card-suit">' + card.suit + '</span>' +
          '</div>' +
          '<div class="card-corner" style="transform: rotate(180deg);">' +
            '<span class="card-rank">' + card.rank + '</span>' +
            '<span class="card-suit">' + card.suit + '</span>' +
          '</div>';

        el.classList.add('is-draggable');
        el.addEventListener('pointerdown', function(e) {
          if (e.button !== undefined && e.button !== 0) return;
          e.stopPropagation();
          beginCardDrag(e, card, sourceLocation, el);
        });
      } else {
        // Pure Stained Glass Artwork on Card Backs (No suits/numbers)
        var activeDeck = getEquippedDeck();
        el.innerHTML = activeDeck.renderSVG(100, 142);

        el.onclick = function(e) {
          e.stopPropagation();
          if (sourceLocation.type === 'tableau') {
            var col = tableau[sourceLocation.col];
            if (col.length > 0 && col[col.length - 1].id === card.id) {
              card.isFaceUp = true;
              SoundFX.playGlassTap();
              recordStep("Revealed card in Col " + (sourceLocation.col+1), 10);
              score += 10;
              updateHUD();
              renderBoard();
            }
          }
        };
      }

      return el;
    }



    // ------------------------------------------------------------------
    // FULLSCREEN & ORIENTATION
    //
    // Fullscreen cannot be forced: browsers only honour requestFullscreen
    // inside a real user gesture, which is why this hangs off a HUD button.
    //
    // iPhone Safari implements no Fullscreen API at all, and
    // screen.orientation.lock() works only while fullscreen on Android. So
    // installing to the home screen (see manifest.json, display:fullscreen)
    // is the only dependable way to lose the browser URL bar, and we point
    // the user there when the API is missing.
    // ------------------------------------------------------------------
    var prefersLandscapeLock = true;

    function toggleLandscapePreference(enabled) {
      prefersLandscapeLock = !!enabled;
      try { localStorage.setItem('shattered_foil_landscape_lock', String(prefersLandscapeLock)); } catch (e) {}
      SoundFX.playGlassTap();
      if (prefersLandscapeLock && getFullscreenElement()) tryLockLandscape();
    }

    function restoreDisplayPreferences() {
      var saved = SafeStorage.getItem('shattered_foil_landscape_lock');
      if (saved !== null) prefersLandscapeLock = (saved !== 'false');
      var box = document.getElementById('toggleLandscapeLock');
      if (box) box.checked = prefersLandscapeLock;
      var savedAutoFinish = SafeStorage.getItem('shattered_foil_auto_finish');
      if (savedAutoFinish !== null) autoFinishEnabled = (savedAutoFinish === 'true');
      var autoBox = document.getElementById('toggleAutoFinish');
      if (autoBox) autoBox.checked = autoFinishEnabled;
      syncFullscreenButton();
    }

    function isStandaloneDisplay() {
      if (window.navigator.standalone === true) return true;
      try {
        return window.matchMedia('(display-mode: fullscreen)').matches ||
               window.matchMedia('(display-mode: standalone)').matches ||
               window.matchMedia('(display-mode: minimal-ui)').matches;
      } catch (e) { return false; }
    }

    function getFullscreenElement() {
      return document.fullscreenElement || document.webkitFullscreenElement ||
             document.mozFullScreenElement || document.msFullscreenElement || null;
    }

    function isFullscreenSupported() {
      var el = document.documentElement;
      return !!(el.requestFullscreen || el.webkitRequestFullscreen ||
                el.mozRequestFullScreen || el.msRequestFullscreen);
    }

    function tryLockLandscape() {
      if (!prefersLandscapeLock) return;
      try {
        if (screen.orientation && screen.orientation.lock) {
          var res = screen.orientation.lock('landscape');
          // Rejects on iOS and on desktop; harmless, so swallow it.
          if (res && res.catch) res.catch(function () {});
        }
      } catch (e) {}
    }

    function enterFullscreen() {
      var el = document.documentElement;
      var req = el.requestFullscreen || el.webkitRequestFullscreen ||
                el.mozRequestFullScreen || el.msRequestFullscreen;
      if (!req) return false;
      try {
        var res = req.call(el, { navigationUI: 'hide' });
        if (res && res.then) res.then(tryLockLandscape).catch(function () {});
        else tryLockLandscape();
      } catch (e) {
        try { req.call(el); } catch (e2) { return false; }
      }
      return true;
    }

    function exitFullscreen() {
      var fn = document.exitFullscreen || document.webkitExitFullscreen ||
               document.mozCancelFullScreen || document.msExitFullscreen;
      if (!fn) return;
      try {
        if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
      } catch (e) {}
      try { fn.call(document); } catch (e) {}
    }

    function toggleFullscreen() {
      if (root.closest('[data-experience-stage]')) {
        root.dispatchEvent(new CustomEvent('experience-request-immersive', { bubbles: true }));
        return;
      }
      SoundFX.playGlassTap();

      if (getFullscreenElement()) { exitFullscreen(); return; }

      if (!isFullscreenSupported()) {
        // Almost always iPhone Safari.
        showToast(isStandaloneDisplay()
          ? 'Already running full screen'
          : 'Tap Share ▸ Add to Home Screen to play without the address bar', 4200);
        return;
      }

      enterFullscreen();
    }

    function syncFullscreenButton() {
      var btn = document.getElementById('btnFullscreen');
      if (!btn) return;

      // Installed to the home screen: there is no browser chrome left to hide.
      if (isStandaloneDisplay() && !isFullscreenSupported()) {
        btn.style.display = 'none';
        return;
      }

      var on = !!getFullscreenElement();
      btn.textContent = on ? '⤡' : '⛶';
      btn.title = on ? 'Exit fullscreen' : 'Fullscreen';
      btn.classList.toggle('is-active', on);
    }

    ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange']
      .forEach(function (evt) { document.addEventListener(evt, function () {
        syncFullscreenButton();
        relayoutBoardSoon();
      }); });

    // The fan layout is measured from live element sizes, so any resize or
    // rotation needs a re-render to stay correctly spaced.
    var relayoutTimer = null;
    function relayoutBoardSoon() {
      if (relayoutTimer) return;
      relayoutTimer = requestAnimationFrame(function () {
        relayoutTimer = null;
        var view = document.getElementById('gameplayView');
        if (view && !view.classList.contains('view-hidden')) {
          // A rotation invalidates pointer coordinates, not the current deal.
          if (dragCtx) finishDrag(null);
          renderBoard();
        }
      });
    }

    cleanup.push(() => cancelAnimationFrame(relayoutTimer));
    const stageObserver = new ResizeObserver(relayoutBoardSoon);
    stageObserver.observe(root);
    cleanup.push(() => stageObserver.disconnect());
    window.addEventListener('resize', relayoutBoardSoon);
    window.addEventListener('orientationchange', relayoutBoardSoon);
    if (window.visualViewport) listen(window.visualViewport, 'resize', relayoutBoardSoon);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    listen(window, 'blur', handleWindowBlur);
    listen(window, 'focus', handleWindowFocus);
    listen(window, 'nocharge:experience-stage-active', handleStageActiveChange);

    // ------------------------------------------------------------------
    // DRAG & DROP
    //
    // Built on Pointer Events, so one code path serves mouse, touch and
    // stylus (same approach the hero-tilt controller already uses).
    //
    // Key constraints this has to respect:
    //  - renderBoard() rebuilds the whole tableau subtree on every move, so
    //    the drag ghost is mounted on .app-frame instead, out of its reach.
    //  - A drag under DRAG_THRESHOLD px falls through to the original
    //    tap-to-auto-move, so existing one-tap play is untouched.
    //  - All legality still goes through canDropOnFoundation /
    //    canDropOnTableau, and every commit goes through saveStateForUndo +
    //    afterMoveCleanup, so undo, scoring, sound and the step log keep
    //    working exactly as before.
    // ------------------------------------------------------------------
    var DRAG_THRESHOLD = 7;
    var dragCtx = null;

    // A run is only liftable as a unit if it is a proper descending,
    // alternating-colour sequence.
    function isSequentialRun(cards) {
      for (var i = 1; i < cards.length; i++) {
        var lower = cards[i - 1], upper = cards[i];
        if (!lower.isFaceUp || !upper.isFaceUp) return false;
        if (upper.rankIndex !== lower.rankIndex - 1) return false;
        if (upper.isRed === lower.isRed) return false;
      }
      return true;
    }

    function collectDropZones() {
      var zones = [];
      for (var f = 0; f < 4; f++) {
        var fEl = document.getElementById('fnd-' + f);
        if (fEl) zones.push({ type: 'foundation', fnd: f, el: fEl, rect: fEl.getBoundingClientRect() });
      }
      for (var c = 0; c < tableau.length; c++) {
        var cEl = document.getElementById('col-' + c);
        if (cEl) zones.push({ type: 'tableau', col: c, el: cEl, rect: cEl.getBoundingClientRect() });
      }
      return zones;
    }

    // Rects are cached at drag start (the board never scrolls) and matched by
    // hit test, with a small forgiveness radius for fat fingers.
    function zoneAtPoint(x, y) {
      if (!dragCtx) return null;
      var nearest = null, nearestDist = Infinity;
      for (var i = 0; i < dragCtx.zones.length; i++) {
        var z = dragCtx.zones[i], r = z.rect;
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return z;
        var dx = x < r.left ? r.left - x : (x > r.right ? x - r.right : 0);
        var dy = y < r.top ? r.top - y : (y > r.bottom ? y - r.bottom : 0);
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < nearestDist) { nearestDist = d; nearest = z; }
      }
      return nearestDist <= 26 ? nearest : null;
    }

    function canDropStackOn(stack, zone) {
      if (!zone || !stack.length) return false;
      if (zone.type === 'foundation') {
        return stack.length === 1 && canDropOnFoundation(stack[0], zone.fnd);
      }
      if (zone.type === 'tableau') {
        if (dragCtx && dragCtx.source.type === 'tableau' && dragCtx.source.col === zone.col) return false;
        return canDropOnTableau(stack[0], zone.col);
      }
      return false;
    }

    function beginCardDrag(e, card, sourceLocation, el) {
      if (isWon || !card.isFaceUp || dragCtx) return;

      var stack = getStackFromSource(card, sourceLocation);
      // Refuse to lift a jumbled pile; only a real run travels together.
      if (stack.length > 1 && !isSequentialRun(stack)) {
        dragCtx = null;
        el.classList.remove('refuse-shake');
        void el.offsetWidth;
        el.classList.add('refuse-shake');
        setTimeout(function () { el.classList.remove('refuse-shake'); }, 240);
        return;
      }

      var els = [el];
      if (sourceLocation.type === 'tableau') {
        var sib = el.nextSibling;
        while (sib && els.length < stack.length) {
          if (sib.classList && sib.classList.contains('game-card')) els.push(sib);
          sib = sib.nextSibling;
        }
      }

      dragCtx = {
        card: card,
        source: sourceLocation,
        stack: stack,
        els: els,
        el: el,
        startX: e.clientX,
        startY: e.clientY,
        pointerId: e.pointerId,
        active: false,
        ghost: null,
        zones: null,
        hoverZone: null,
        originRect: el.getBoundingClientRect()
      };
    }

    function activateDrag() {
      var ctx = dragCtx;
      ctx.active = true;
      ctx.zones = collectDropZones();
      clearHints();

      var host = document.getElementById('appFrame') || document.body;
      var ghost = document.createElement('div');
      ghost.className = 'drag-ghost';

      var base = ctx.originRect;
      ghost.style.width = base.width + 'px';

      for (var i = 0; i < ctx.els.length; i++) {
        var src = ctx.els[i];
        var r = src.getBoundingClientRect();
        var clone = src.cloneNode(true);
        clone.classList.remove('drag-source-hidden', 'highlight-hint');
        clone.style.position = 'absolute';
        clone.style.left = '0px';
        clone.style.top = (r.top - base.top) + 'px';
        clone.style.width = base.width + 'px';
        ghost.appendChild(clone);
        src.classList.add('drag-source-hidden');
      }

      ctx.ghost = ghost;
      var hostRect = host.getBoundingClientRect();
      ctx.ghostBaseX = base.left - hostRect.left;
      ctx.ghostBaseY = base.top - hostRect.top;
      host.appendChild(ghost);
      moveGhost(ctx.startX, ctx.startY);
      SoundFX.playGlassTap();
    }

    function moveGhost(x, y) {
      var ctx = dragCtx;
      if (!ctx || !ctx.ghost) return;
      var tx = ctx.ghostBaseX + (x - ctx.startX);
      var ty = ctx.ghostBaseY + (y - ctx.startY);
      ctx.ghost.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
    }

    function setHoverZone(zone, isLegal) {
      var ctx = dragCtx;
      if (ctx.hoverZone === zone && ctx.hoverLegal === isLegal) return;
      if (ctx.hoverZone && ctx.hoverZone.el) ctx.hoverZone.el.classList.remove('drop-ok');
      ctx.hoverZone = zone;
      ctx.hoverLegal = isLegal;
      if (zone && isLegal && zone.el) zone.el.classList.add('drop-ok');
    }

    function onDragPointerMove(e) {
      if (!dragCtx || e.pointerId !== dragCtx.pointerId) return;
      var dx = e.clientX - dragCtx.startX;
      var dy = e.clientY - dragCtx.startY;

      if (!dragCtx.active) {
        if (Math.sqrt(dx * dx + dy * dy) < DRAG_THRESHOLD) return;
        activateDrag();
      }

      e.preventDefault();
      moveGhost(e.clientX, e.clientY);
      var zone = zoneAtPoint(e.clientX, e.clientY);
      setHoverZone(zone, canDropStackOn(dragCtx.stack, zone));
    }

    function finishDrag(commitZone) {
      var ctx = dragCtx;
      if (!ctx) return;

      if (ctx.hoverZone && ctx.hoverZone.el) ctx.hoverZone.el.classList.remove('drop-ok');

      if (commitZone) {
        if (ctx.ghost && ctx.ghost.parentNode) ctx.ghost.parentNode.removeChild(ctx.ghost);
        var card = ctx.card, source = ctx.source, stack = ctx.stack;
        dragCtx = null;
        commitDrop(card, source, stack, commitZone);
        return;
      }

      // Illegal or missed drop: glide the ghost home, then restore.
      var els = ctx.els, ghost = ctx.ghost;
      dragCtx = null;

      function restore() {
        for (var i = 0; i < els.length; i++) els[i].classList.remove('drag-source-hidden');
        if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
      }

      if (!ghost) { restore(); return; }
      ghost.classList.add('is-returning');
      ghost.style.transform = 'translate3d(' + ctx.ghostBaseX + 'px,' + ctx.ghostBaseY + 'px,0)';
      setTimeout(restore, 190);
    }

    function commitDrop(card, source, stack, zone) {
      saveStateForUndo();

      if (zone.type === 'foundation') {
        removeCardFromSource(card, source);
        foundations[zone.fnd].push(card);
        score += 15;
        moves++;
        SoundFX.playFoundationChime(zone.fnd);
        recordStep("Moved " + card.rank + card.suit + " to Foundation", 15);
      } else {
        removeCardFromSource(card, source);
        for (var k = 0; k < stack.length; k++) tableau[zone.col].push(stack[k]);
        score += 5;
        moves++;
        SoundFX.playCopperSnap();
        recordStep("Placed " + card.rank + card.suit + " on Col " + (zone.col + 1), 5);
      }

      afterMoveCleanup(source);
    }

    function onDragPointerUp(e) {
      if (!dragCtx || e.pointerId !== dragCtx.pointerId) return;

      if (!dragCtx.active) {
        // Never crossed the threshold: this was a tap. Preserve legacy behaviour.
        var card = dragCtx.card, source = dragCtx.source;
        dragCtx = null;
        tryAutoMoveCard(card, source);
        return;
      }

      e.preventDefault();
      var zone = zoneAtPoint(e.clientX, e.clientY);
      finishDrag(canDropStackOn(dragCtx.stack, zone) ? zone : null);
    }

    function onDragPointerCancel(e) {
      if (!dragCtx || e.pointerId !== dragCtx.pointerId) return;
      if (!dragCtx.active) { dragCtx = null; return; }
      finishDrag(null);
    }

    window.addEventListener('pointermove', onDragPointerMove, { passive: false });
    window.addEventListener('pointerup', onDragPointerUp, { passive: false });
    window.addEventListener('pointercancel', onDragPointerCancel);

    // Inspect the menu's decorative card in either direction. Game cards retain
    // their rule-governed face-up/face-down state and drag interactions.
    var heroSection = document.getElementById('heroSection');
    var card3d = document.getElementById('card3d');
    if (heroSection && card3d) {
      card3d.classList.remove('floating-idle');
      var heroFront = globalThis.document.createElement('div');
      heroFront.className = 'hero-card-front';
      while (card3d.firstChild) heroFront.append(card3d.firstChild);
      var heroBack = globalThis.document.createElement('div');
      heroBack.className = 'hero-card-back';
      heroBack.innerHTML = '<span>Shattered Foil</span><strong>Reverse</strong><span>Glass atelier · deck preview</span>';
      cleanup.push(createItemFlip({ item: card3d, front: heroFront, back: heroBack, controlsHost: heroSection, label: 'Deck preview' }));
    }

    const handleAction = function(event) {
      // The shared stage exposes this menu as an inert preview before Play.
      if (!stageActive) return;
      let element = event.target instanceof Element ? event.target : null;
      while (element && root.contains(element)) {
        const deck = element.getAttribute('data-sf-deck');
        if (deck && event.type === 'click') { selectDeckToInspect(deck); return; }
        const action = element.getAttribute('data-sf-' + event.type);
        if (action !== null) {
          (function(event) { switch (action) { case "0": { toggleAudioEngine(); break; }
case "1": { toggleZenMusic(); break; }
case "2": { openModal('settingsModal'); break; }
case "3": { handleHeroButtonClick(); break; }
case "4": { openModal('quickPlayModal'); break; }
case "5": { openModal('themesModal'); break; }
case "6": { openModal('dailyModal'); break; }
case "7": { openModal('campaignModal'); break; }
case "8": { returnToMenu(); break; }
case "9": { toggleAudioEngine(); break; }
case "10": { toggleZenMusic(); break; }
case "11": { giveSmartHint(); break; }
case "12": { undoMove(); break; }
case "13": { openModal('gameStepsModal'); break; }
case "14": { toggleFullscreen(); break; }
case "15": { openModal('settingsModal'); break; }
case "16": { drawFromStock(); break; }
case "17": { closeModalOnBg(event, 'quickPlayModal'); break; }
case "18": { closeModal('quickPlayModal'); break; }
case "19": { launchGameMode('klondike'); break; }
case "20": { showHistory('klondike'); break; }
case "21": { launchGameMode('spider'); break; }
case "22": { showHistory('spider'); break; }
case "23": { launchGameMode('freecell'); break; }
case "24": { showHistory('freecell'); break; }
case "25": { launchGameMode('tripeaks'); break; }
case "26": { showHistory('tripeaks'); break; }
case "27": { launchGameMode('pyramid'); break; }
case "28": { showHistory('pyramid'); break; }
case "29": { closeModalOnBg(event, 'historyModal'); break; }
case "30": { closeModal('historyModal'); break; }
case "31": { closeModalOnBg(event, 'themesModal'); break; }
case "32": { closeModal('themesModal'); break; }
case "33": { equipSelectedDeck(); break; }

case "35": { closeModalOnBg(event, 'dailyModal'); break; }
case "36": { closeModal('dailyModal'); break; }
case "37": { closeModal('dailyModal'); startDailyChallenge();; break; }
case "38": { closeModalOnBg(event, 'campaignModal'); break; }
case "39": { closeModal('campaignModal'); break; }
case "40": { alert('Realm I: Botanical Gardens Completed! ⭐⭐⭐'); break; }
case "41": { closeModal('campaignModal'); launchGameMode('klondike');; break; }
case "42": { alert('Complete Realm II to unlock Crystal Caverns!'); break; }
case "43": { closeModalOnBg(event, 'settingsModal'); break; }
case "44": { closeModal('settingsModal'); break; }
case "45": { toggleZenMusicFromSettings(this.checked); break; }
case "46": { setMusicVolume(this.value, false); break; }
case "47": { setMusicVolume(this.value, true); break; }
case "48": { setMusicLoopMode(this.value); break; }
case "49": { skipToNextZenLoop(); break; }
case "50": { testZenChordPreview(); break; }
case "51": { toggleSoundFromSettings(this.checked); break; }
case "52": { setSoundVolume(this.value, false); break; }
case "53": { setSoundVolume(this.value, true); break; }
case "54": { testGlassAudioPreview(); break; }
case "55": { openThemeSelector(); break; }
case "56": { toggleLeftHandedMode(this.checked); break; }
case "57": { toggleLandscapePreference(this.checked); break; }
case "58": { toggleFourColorMode(this.checked); break; }
case "59": { closeModalOnBg(event, 'themeSelectModal'); break; }
case "60": { closeModal('themeSelectModal'); break; }
case "61": { selectAtmosphere('daylight', 'Cathedral Daylight'); break; }
case "62": { selectAtmosphere('dark', 'Dark Cathedral Oak'); break; }
case "63": { selectAtmosphere('sapphire', 'Cathedral Sapphire'); break; }
case "64": { selectAtmosphere('amethyst', 'Amethyst Sanctuary'); break; }
case "65": { selectAtmosphere('obsidian', 'Obsidian Noir (OLED)'); break; }
case "66": { closeModalOnBg(event, 'gameStepsModal'); break; }
case "67": { closeModal('gameStepsModal'); break; }
case "68": { handleScrubTimeline(this.value); break; }
case "69": { closeModal('gameStepsModal'); startNewDeal();; break; }
case "70": { closeVictoryAndRestart(); break; }
case "71": { startAutoComplete(); break; }
case "72": { toggleAutoFinish(this.checked); break; } } }).call(element, event);
        }
        element = element.parentElement;
      }
    };
    ['click','change','input'].forEach(type => root.addEventListener(type, handleAction));
    // Capture phase, so a run stops before the interaction reaches a card or button.
    ['pointerdown', 'keydown', 'wheel'].forEach(type => listen(root, type, onStageInteraction, { capture: true, passive: true }));
    root.querySelectorAll('[data-sf-click]:not(button):not(.modal-overlay)').forEach(element => {
      element.setAttribute('role', 'button'); element.tabIndex = 0;
    });
    listen(root, 'keydown', event => {
      const target = event.target;
      if ((event.key === 'Enter' || event.key === ' ') && target instanceof HTMLElement && target.getAttribute('role') === 'button' && !target.classList.contains('game-card')) {
        event.preventDefault(); target.click();
      }
      if (event.key === 'Escape') {
        root.querySelectorAll('.modal-overlay.open').forEach(modal => closeModal(modal.id));
      }
    });
    // Browser-test seam. Inert unless the page URL carries ?sfTest=1, so normal
    // visitors never reach it. It loads a hand-built position so the
    // Auto-Complete path can be checked without playing a full deal.
    if (/[?&]sfTest=1(?:&|$)/.test(location.search)) {
      const SUIT_CODES = { S: 0, H: 1, D: 2, C: 3 };
      globalThis.__shatteredFoilTest = {
        load(spec) {
          cancelAutoComplete();
          let n = 0;
          const build = code => {
            const s = SUIT_CODES[code.slice(-1)];
            const rank = code.slice(0, -1);
            return { id: 'test-' + (n++), suitIndex: s, suit: SUITS[s].symbol, cssClass: SUITS[s].cssClass,
              isRed: SUITS[s].isRed, rankIndex: RANKS.indexOf(rank) + 1, rank, isFaceUp: true };
          };
          activeGameMode = spec.mode || 'klondike';
          hasActiveGame = true; isWon = false; score = 0; moves = 0; timerSeconds = 0;
          undoHistory = []; gameStepLogs = [];
          stock = (spec.stock || []).map(build); waste = (spec.waste || []).map(build);
          freeCells = [null, null, null, null];
          tableau = spec.tableau.map(col => col.map(build));
          foundations = [[], [], [], []];
          (spec.foundations || []).forEach((col, i) => { foundations[i] = col.map(build); });
          document.getElementById('mainMenuView').classList.add('view-hidden');
          document.getElementById('gameplayView').classList.remove('view-hidden');
          renderBoard();
          updateHUD();
        },
        state() {
          return {
            won: isWon, score, moves, undo: undoHistory.length, running: !!autoCompleteRun,
            foundationCount: foundations.map(pile => pile.length),
            tableauCount: tableau.reduce((total, col) => total + col.length, 0)
          };
        }
      };
    }
    initExperience();
    return () => {
      disposed = true;
      cleanup.forEach(fn => fn());
      stopAutoComplete();
      delete globalThis.__shatteredFoilTest;
      timers.forEach(id => { globalThis.clearTimeout(id); globalThis.clearInterval(id); });
      frames.forEach(id => globalThis.cancelAnimationFrame(id));
      if (audioCtx) audioCtx.close().catch(() => {});
      ['click','change','input'].forEach(type => root.removeEventListener(type, handleAction));
      if (globalThis.document.fullscreenElement === root) globalThis.document.exitFullscreen().catch(() => {});
      try { globalThis.screen?.orientation?.unlock?.(); } catch (e) {}
    };

}
