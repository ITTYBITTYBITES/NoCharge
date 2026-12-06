import { useEffect, useRef, useState } from 'react';

export default function VisualTimer() {
  const [minutes, setMinutes] = useState(5);
  const [intervals, setIntervals] = useState(1);
  const [active, setActive] = useState(1);
  const [remaining, setRemaining] = useState(300);
  const [running, setRunning] = useState(false);
  const [sound, setSound] = useState(false);
  const [finished, setFinished] = useState(false);
  const deadline = useRef(0);
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const now = Date.now();
      if (now < deadline.current) { setRemaining(Math.ceil((deadline.current - now) / 1000)); return; }
      const elapsedIntervals = Math.floor((now - deadline.current) / (minutes * 60000)) + 1;
      const nextActive = Math.min(intervals, active + elapsedIntervals);
      const done = active + elapsedIntervals > intervals;
      if (sound && audio.current) {
        const ctx = audio.current; const osc = ctx.createOscillator(); const gain = ctx.createGain();
        osc.frequency.value = 660; gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + .5);
        osc.connect(gain).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + .5);
      }
      setActive(nextActive);
      if (done) { setRemaining(0); setFinished(true); setRunning(false); }
      else { deadline.current += elapsedIntervals * minutes * 60000; setRemaining(Math.ceil((deadline.current - now) / 1000)); }
    };
    tick(); const id = window.setInterval(tick, 200); return () => window.clearInterval(id);
  }, [running, sound, active, intervals, minutes]);
  useEffect(() => () => { void audio.current?.close(); }, []);
  const start = () => {
    if (sound) { audio.current ??= new AudioContext(); void audio.current.resume(); }
    if (remaining <= 0) return;
    deadline.current = Date.now() + remaining * 1000; setRunning(true);
  };
  const reset = () => { setRunning(false); setRemaining(minutes * 60); setActive(1); setFinished(false); };
  const fraction = Math.max(0, Math.min(1, remaining / (minutes * 60)));
  return <div className="interactive-module new-tool">
    <label>Duration per interval in minutes <input type="number" min="1" max="180" value={minutes} disabled={running} onChange={e => setMinutes(Math.max(1, Math.min(180, Number(e.target.value) || 1)))} /></label>
    <label>Number of equal intervals <input type="number" min="1" max="20" value={intervals} disabled={running} onChange={e => setIntervals(Math.max(1, Math.min(20, Math.floor(Number(e.target.value)) || 1)))} /></label>
    <label><input type="checkbox" checked={sound} disabled={running} onChange={e => setSound(e.target.checked)} /> Sound at each interval</label>
    <div className="timer-ring" style={{ background: `conic-gradient(#075c37 ${fraction * 360}deg, #ddd ${fraction * 360}deg)` }}><div><span className="new-tool__result" role="timer">{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</span><span>Interval {Math.min(active, intervals)} of {intervals}</span></div></div>
    <progress max={minutes * 60} value={Math.min(remaining, minutes * 60)} aria-label="Time remaining in interval" />
    <p role="status">{finished ? 'All intervals complete.' : running ? 'Timer running.' : 'Timer paused.'}</p>
    <div className="module-actions"><button type="button" className="button button--primary" onClick={running ? () => setRunning(false) : start}>{running ? 'Pause' : 'Start or resume'}</button><button type="button" className="button button--secondary" onClick={reset}>Reset to duration</button></div>
    <p>Set the duration and interval count, then reset before starting. All intervals have the same length. The timer uses the device clock; sound and background operation depend on browser and device settings.</p>
  </div>;
}
