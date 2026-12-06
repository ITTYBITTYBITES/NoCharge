import { useEffect, useRef, useState } from 'react';
export default function Metronome() {
  const [bpm, setBpm] = useState(100); const [beats, setBeats] = useState(4); const [subdivision, setSubdivision] = useState(1); const [running, setRunning] = useState(false); const [beat, setBeat] = useState(0);
  const context = useRef<AudioContext | null>(null); const timer = useRef<number | undefined>(); const flashes = useRef<number[]>([]); const taps = useRef<number[]>([]);
  useEffect(() => {
    if (!running) return;
    const ctx = context.current; if (!ctx) return;
    let next = ctx.currentTime + .05, index = 0;
    const schedule = () => {
      while (next < ctx.currentTime + .1) {
        const osc = ctx.createOscillator(), gain = ctx.createGain(); const current = index;
        osc.frequency.value = current % (beats * subdivision) === 0 ? 1200 : current % subdivision === 0 ? 800 : 500;
        gain.gain.setValueAtTime(.12, next); gain.gain.exponentialRampToValueAtTime(.001, next + .045);
        osc.connect(gain).connect(ctx.destination); osc.start(next); osc.stop(next + .05);
        const id = window.setTimeout(() => { setBeat(Math.floor(current / subdivision) % beats + 1); flashes.current = flashes.current.filter(x => x !== id); }, Math.max(0, (next - ctx.currentTime) * 1000));
        flashes.current.push(id); next += 60 / bpm / subdivision; index++;
      }
    };
    schedule(); timer.current = window.setInterval(schedule, 25);
    return () => { window.clearInterval(timer.current); flashes.current.forEach(window.clearTimeout); flashes.current = []; };
  }, [running, bpm, beats, subdivision]);
  useEffect(() => () => { void context.current?.close(); }, []);
  const start = async () => { try { context.current ??= new AudioContext(); await context.current.resume(); setRunning(true); } catch { setRunning(false); } };
  const tap = () => { const now = performance.now(); taps.current = [...taps.current.filter(t => now - t < 4000), now].slice(-6); if (taps.current.length > 1) { const average = (now - taps.current[0]) / (taps.current.length - 1); setBpm(Math.min(240, Math.max(30, Math.round(60000 / average)))); } };
  return <div className="interactive-module new-tool">
    <label>Tempo (BPM) <input type="number" min="30" max="240" value={bpm} onChange={e => setBpm(Math.max(30, Math.min(240, Math.floor(Number(e.target.value)) || 30)))} /></label>
    <label>Beats per bar <select value={beats} onChange={e => setBeats(Number(e.target.value))}>{[2,3,4,5,6,7].map(n => <option key={n}>{n}</option>)}</select></label>
    <label>Clicks per beat <select value={subdivision} onChange={e => setSubdivision(Number(e.target.value))}><option value="1">Quarter pulse</option><option value="2">Two subdivisions</option><option value="3">Three subdivisions</option><option value="4">Four subdivisions</option></select></label>
    <p className="new-tool__result metronome-beat" key={beat} aria-live="off">Beat {beat || '—'} of {beats}</p>
    <div className="module-actions"><button className="button button--primary" type="button" onClick={running ? () => { setRunning(false); setBeat(0); } : () => void start()}>{running ? 'Stop' : 'Start metronome'}</button><button className="button button--secondary" type="button" onClick={tap}>Tap tempo</button></div>
    <p>Tap several times to estimate BPM. Audio begins only after Start. Browser throttling, device latency, and background tabs can affect playback and visual timing.</p>
  </div>;
}
