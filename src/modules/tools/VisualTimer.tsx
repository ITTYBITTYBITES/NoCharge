import { useEffect, useRef, useState } from 'react';

export default function VisualTimer() {
  const [minutes, setMinutes] = useState(5);
  const [remaining, setRemaining] = useState(300);
  const [running, setRunning] = useState(false);
  const [sound, setSound] = useState(false);
  const deadline = useRef(0);
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const next = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setRemaining(next);
      if (!next) {
        setRunning(false);
        const ctx = audio.current;
        if (ctx && sound) {
          const osc = ctx.createOscillator(); const gain = ctx.createGain();
          osc.frequency.value = 660; gain.gain.setValueAtTime(0.1, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + .5);
          osc.connect(gain).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + .5);
        }
      }
    };
    tick(); const id = window.setInterval(tick, 200); return () => window.clearInterval(id);
  }, [running, sound]);
  useEffect(() => () => { void audio.current?.close(); }, []);
  const start = () => {
    if (sound) { audio.current ??= new AudioContext(); void audio.current.resume(); }
    if (remaining <= 0) return;
    deadline.current = Date.now() + remaining * 1000; setRunning(true);
  };
  return <div className="interactive-module new-tool">
    <label>Duration in minutes <input type="number" min="1" max="180" value={minutes} disabled={running} onChange={e => setMinutes(Math.max(1, Math.min(180, Number(e.target.value) || 1)))} /></label>
    <label><input type="checkbox" checked={sound} disabled={running} onChange={e => setSound(e.target.checked)} /> Sound when finished</label>
    <progress max={minutes * 60} value={Math.min(remaining, minutes * 60)} aria-label="Time remaining" />
    <p className="new-tool__result" role="timer">{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</p>
    <p role="status">{remaining === 0 ? 'Time is up.' : running ? 'Timer running.' : 'Timer paused.'}</p>
    <div className="module-actions"><button type="button" className="button button--primary" onClick={running ? () => setRunning(false) : start}>{running ? 'Pause' : 'Start or resume'}</button><button type="button" className="button button--secondary" onClick={() => { setRunning(false); setRemaining(minutes * 60); }}>Reset to duration</button></div>
    <p>Choose a duration and reset before starting. The timer uses the device clock; audio requires a supported browser and may be silenced by device settings.</p>
  </div>;
}
