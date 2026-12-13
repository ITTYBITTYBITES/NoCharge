import { useEffect, useRef, useState } from 'react';
import './Phase3BTools.css';

type Scene = 'meadow' | 'stream' | 'night' | 'soft-tones';
type AudioGraph = { context: AudioContext; master: GainNode; noise: GainNode; tones: GainNode; nodes: AudioNode[]; started: boolean };
const scenes: { id: Scene; label: string; description: string }[] = [
  { id: 'meadow', label: 'Meadow air', description: 'A warm, slowly swelling breeze with gently moving high notes.' },
  { id: 'stream', label: 'Flowing stream', description: 'A softly rippling water-like texture with a quiet, shifting tone.' },
  { id: 'night', label: 'Night field', description: 'A quiet low rustle with softly pulsing, cricket-like high tones.' },
  { id: 'soft-tones', label: 'Soft tones', description: 'A small chord made from slowly detuned sine waves.' },
];

function selectedFromUrl(): { scene: Scene; volume: number } {
  if (typeof window === 'undefined') return { scene: 'meadow', volume: 24 };
  const params = new URLSearchParams(window.location.search);
  const requested = params.get('scene');
  const requestedVolume = params.get('vol');
  const volume = requestedVolume === null ? Number.NaN : Number(requestedVolume);
  return {
    scene: scenes.some((item) => item.id === requested) ? requested as Scene : 'meadow',
    volume: Number.isFinite(volume) && volume >= 0 && volume <= 100 ? volume : 24,
  };
}

function createContext(): AudioContext {
  const Constructor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Constructor) throw new Error('This browser does not provide the Web Audio API.');
  return new Constructor();
}

function addNoise(context: AudioContext, master: GainNode, nodes: AudioNode[], color: 'low' | 'bright') {
  const length = Math.max(1, Math.floor(context.sampleRate * 8));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  // Correlated (brown) noise removes the flat, radio-static character of white
  // noise. A periodic envelope gives the breeze/water texture audible movement.
  let brown = 0;
  for (let index = 0; index < data.length; index += 1) {
    brown = (brown + (Math.random() * 2 - 1) * 0.035) / 1.02;
    const phase = index / data.length * Math.PI * 2;
    const swell = 0.65 + 0.2 * Math.sin(phase * (color === 'low' ? 2 : 7));
    data[index] = brown * swell;
  }
  // Close the loop continuously instead of introducing a click every repeat.
  const seam = Math.min(Math.floor(context.sampleRate * 0.08), Math.floor(length / 2));
  for (let index = 0; index < seam; index += 1) {
    const blend = index / Math.max(1, seam - 1);
    data[length - seam + index] = data[length - seam + index]! * (1 - blend) + data[0]! * blend;
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = color === 'low' ? 520 : 1800;
  filter.Q.value = 0.45;
  const level = context.createGain();
  level.gain.value = 0.42 * 0.22;
  source.connect(filter);
  filter.connect(level);
  level.connect(master);
  nodes.push(source, filter, level);
  addMotion(context, filter.frequency, nodes, color === 'low' ? 0.09 : 0.3, color === 'low' ? 160 : 550);
  source.start();
}

function addMotion(context: AudioContext, parameter: AudioParam, nodes: AudioNode[], rate: number, depth: number) {
  const motion = context.createOscillator();
  const amount = context.createGain();
  motion.type = 'sine';
  motion.frequency.value = rate;
  amount.gain.value = depth;
  motion.connect(amount);
  amount.connect(parameter);
  nodes.push(motion, amount);
  motion.start();
}

function addTone(context: AudioContext, master: GainNode, nodes: AudioNode[], frequency: number, waveform: OscillatorType, gain = 0.08) {
  const oscillator = context.createOscillator();
  const level = context.createGain();
  oscillator.type = waveform;
  oscillator.frequency.value = frequency;
  level.gain.value = gain * 0.22;
  oscillator.connect(level);
  level.connect(master);
  nodes.push(oscillator, level);
  oscillator.start();
}

function buildScene(context: AudioContext, noise: GainNode, tones: GainNode, nodes: AudioNode[], scene: Scene) {
  if (scene !== 'soft-tones') {
    const texture = context.createGain();
    texture.gain.value = 0.7;
    texture.connect(tones);
    nodes.push(texture);
    addMotion(context, texture.gain, nodes, scene === 'night' ? 3.4 : 0.14, 0.25);
    tones = texture;
  }
  if (scene === 'meadow') {
    addNoise(context, noise, nodes, 'low');
    addTone(context, tones, nodes, 523.25, 'sine', 0.035);
    addTone(context, tones, nodes, 783.99, 'sine', 0.025);
  } else if (scene === 'stream') {
    addNoise(context, noise, nodes, 'bright');
    addTone(context, tones, nodes, 261.63, 'sine', 0.035);
  } else if (scene === 'night') {
    addNoise(context, noise, nodes, 'low');
    addTone(context, tones, nodes, 1760, 'sine', 0.018);
    addTone(context, tones, nodes, 2349.32, 'sine', 0.012);
  } else {
    addTone(context, tones, nodes, 130.81, 'sine', 0.065);
    addTone(context, tones, nodes, 164.81, 'sine', 0.045);
    addTone(context, tones, nodes, 196, 'sine', 0.035);
  }
}

function stopNodes(nodes: AudioNode[]) {
  for (const node of nodes.splice(0)) {
    try { if ('stop' in node) (node as AudioScheduledSourceNode).stop(); } catch { /* A source may not have started or may already have stopped. */ }
    try { node.disconnect(); } catch { /* Disconnect is best-effort cleanup. */ }
  }
}

function disposeGraph(graph: AudioGraph) {
  graph.context.onstatechange = null;
  stopNodes(graph.nodes);
  for (const node of [graph.noise, graph.tones, graph.master]) {
    try { node.disconnect(); } catch { /* Cleanup must not prevent closing the context. */ }
  }
  if (graph.context.state !== 'closed') void graph.context.close().catch(() => undefined);
}

export default function AmbientMixer() {
  // Match prerendered HTML first; apply optional URL preferences after hydration.
  const initial = { scene: 'meadow' as Scene, volume: 24 };
  const [ready, setReady] = useState(false);
  const [scene, setScene] = useState<Scene>(initial.scene);
  const [volume, setVolume] = useState(initial.volume);
  const [noiseVolume, setNoiseVolume] = useState(100);
  const [toneVolume, setToneVolume] = useState(100);
  const [muted, setMuted] = useState(false);
  const [playback, setPlayback] = useState<'stopped' | 'starting' | 'playing'>('stopped');
  const [status, setStatus] = useState('Stopped. Choose a scene and press Play to create audio.');
  const graphRef = useRef<AudioGraph | null>(null);
  const sceneRef = useRef(scene);
  const volumeRef = useRef(volume);
  const noiseRef = useRef(noiseVolume);
  const tonesRef = useRef(toneVolume);
  const mutedRef = useRef(muted);

  const clearGraph = () => {
    const graph = graphRef.current;
    graphRef.current = null; // Invalidate any pending resume before releasing the graph.
    if (graph) disposeGraph(graph);
  };

  const stopAudio = (message = 'Stopped. No sound is being generated.') => {
    clearGraph();
    setPlayback('stopped');
    setStatus(message);
  };

  const startAudio = async () => {
    if (graphRef.current) return;
    let context: AudioContext | null = null;
    let graph: AudioGraph | null = null;
    try {
      context = createContext();
      // Invoke resume immediately in the Play gesture, before constructing the scene.
      const resumed = context.resume();
      // Handle a rejection even if graph construction itself throws before the await.
      void resumed.catch(() => undefined);
      const master = context.createGain();
      const noise = context.createGain();
      const tones = context.createGain();
      graph = { context, master, noise, tones, nodes: [], started: false };
      graphRef.current = graph;
      master.gain.value = mutedRef.current ? 0 : volumeRef.current / 100;
      noise.gain.value = noiseRef.current / 100;
      tones.gain.value = tonesRef.current / 100;
      noise.connect(master);
      tones.connect(master);
      master.connect(context.destination);
      buildScene(context, noise, tones, graph.nodes, sceneRef.current);
      setPlayback('starting');
      setStatus('Starting audio… You can press Stop to cancel.');
      await resumed;
      if (graphRef.current !== graph) return;
      if (context.state !== 'running') throw new Error('The browser did not start the audio context.');
      graph.started = true;
      context.onstatechange = () => {
        if (graphRef.current === graph && graph?.started && graph.context.state !== 'running') {
          stopAudio('Audio interrupted by the browser. Press Play to start again.');
        }
      };
      setPlayback('playing');
      setStatus(`${scenes.find((item) => item.id === sceneRef.current)?.label ?? 'Scene'} playing at ${volumeRef.current} percent volume${mutedRef.current ? ' (muted)' : ''}.`);
    } catch (error) {
      // A stopped or replaced graph must never be allowed to update the UI later.
      if (graph && graphRef.current !== graph) return;
      if (graph) clearGraph();
      else if (context && context.state !== 'closed') void context.close().catch(() => undefined);
      setPlayback('stopped');
      const message = error instanceof Error ? error.message : 'The audio graph could not start.';
      setStatus(`Audio unavailable: ${message} Press Play to try again.`);
    }
  };

  useEffect(() => {
    const preferences = selectedFromUrl();
    sceneRef.current = preferences.scene; volumeRef.current = preferences.volume;
    setScene(preferences.scene); setVolume(preferences.volume); setReady(true);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden' && graphRef.current) {
        stopAudio('Paused while this page is hidden. Press Play to start again.');
      }
    };
    const onPageHide = () => {
      if (graphRef.current) stopAudio('Stopped. Press Play to start again.');
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      clearGraph();
    };
  }, []);

  const changeVolume = (next: number) => {
    volumeRef.current = next;
    setVolume(next);
    const graph = graphRef.current;
    if (graph) graph.master.gain.value = mutedRef.current ? 0 : next / 100;
    if (playback === 'playing') setStatus(`${scenes.find((item) => item.id === sceneRef.current)?.label ?? 'Scene'} playing at ${next} percent volume${mutedRef.current ? ' (muted)' : ''}.`);
  };
  const changeChannel = (channel: 'noise' | 'tones', next: number) => {
    if (channel === 'noise') { noiseRef.current = next; setNoiseVolume(next); }
    else { tonesRef.current = next; setToneVolume(next); }
    const graph = graphRef.current;
    if (graph) graph[channel].gain.value = next / 100;
  };
  const toggleMute = () => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    const graph = graphRef.current;
    if (graph) graph.master.gain.value = next ? 0 : volumeRef.current / 100;
    setStatus(next ? 'Muted. Playback can continue silently.' : `Unmuted. Volume is ${volumeRef.current} percent.`);
  };
  const changeScene = (next: Scene) => {
    sceneRef.current = next;
    setScene(next);
    const graph = graphRef.current;
    if (!graph) return;
    try {
      stopNodes(graph.nodes);
      buildScene(graph.context, graph.noise, graph.tones, graph.nodes, next);
      setStatus(playback === 'starting' ? 'Starting audio… You can press Stop to cancel.' : `${scenes.find((item) => item.id === next)?.label ?? 'Scene'} playing at ${volumeRef.current} percent volume${mutedRef.current ? ' (muted)' : ''}.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The audio graph could not be built.';
      stopAudio(`Audio unavailable: ${message} Press Play to try again.`);
    }
  };

  return (
    <div className="interactive-module phase3b-tool">
      <p className="phase3b-tool__intro">These four textures are synthesized in this page with the Web Audio API. Playback begins only after you press Play; no audio file, recording, or server stream is loaded.</p>
      <div className="phase3b-tool__fields">
        <label className="phase3b-tool__field">Soundscape
          <select aria-label="Soundscape" disabled={!ready} value={scene} onChange={(event) => changeScene(event.target.value as Scene)}>
            {scenes.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="phase3b-tool__field">Volume <output>{volume}%</output>
          <input aria-label="Soundscape volume" type="range" disabled={!ready} min="0" max="100" value={volume} onChange={(event) => changeVolume(Number(event.target.value))} />
        </label>
        <label className="phase3b-tool__field">Noise <output>{noiseVolume}%</output>
          <input aria-label="Noise volume" type="range" disabled={!ready} min="0" max="100" value={noiseVolume} onChange={(event) => changeChannel('noise', Number(event.target.value))} />
        </label>
        <label className="phase3b-tool__field">Tones <output>{toneVolume}%</output>
          <input aria-label="Tones volume" type="range" disabled={!ready} min="0" max="100" value={toneVolume} onChange={(event) => changeChannel('tones', Number(event.target.value))} />
        </label>
      </div>
      <p className="phase3b-tool__note">{scenes.find((item) => item.id === scene)?.description}</p>
      <div className="phase3b-tool__actions">
        <button className="button button--primary" type="button" onClick={() => void startAudio()} disabled={!ready || playback !== 'stopped'}>Play soundscape</button>
        <button className="button button--secondary" type="button" onClick={toggleMute} disabled={!ready} aria-pressed={muted}>{muted ? 'Unmute' : 'Mute'}</button>
        <button className="button button--secondary" type="button" onClick={() => stopAudio()} disabled={playback === 'stopped'}>Stop</button>
      </div>
      <p className="phase3b-tool__status" role="status" aria-live="polite">{status}</p>
      <p className="phase3b-tool__note">Changing the scene updates the active sound. Hiding the tab stops audio; press Play again when you return. Leaving the page also stops it. This tool writes no sound preference or selection to storage.</p>
    </div>
  );
}
