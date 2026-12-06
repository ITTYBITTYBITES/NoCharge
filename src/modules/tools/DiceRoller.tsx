import { useMemo, useState } from 'react';

function chance(count: number, sides: number, modifier: number, target: number) {
  let distribution = [1];
  for (let i = 0; i < count; i++) {
    const next = Array(distribution.length + sides).fill(0) as number[];
    distribution.forEach((p, total) => { for (let die = 1; die <= sides; die++) next[total + die] += p / sides; });
    distribution = next;
  }
  return distribution.reduce((sum, p, total) => sum + (total + modifier >= target ? p : 0), 0);
}
export default function DiceRoller() {
  const [count, setCount] = useState(2); const [sides, setSides] = useState(6); const [modifier, setModifier] = useState(0); const [target, setTarget] = useState(7); const [history, setHistory] = useState<string[]>([]);
  const probability = useMemo(() => chance(count, sides, modifier, target), [count, sides, modifier, target]);
  const roll = () => {
    const dice = Array.from({ length: count }, () => Math.floor(Math.random() * sides) + 1);
    setHistory(old => [`${count}d${sides} ${modifier >= 0 ? '+' : '−'} ${Math.abs(modifier)}: [${dice.join(', ')}] = ${dice.reduce((a, b) => a + b, modifier)}`, ...old].slice(0, 20));
  };
  return <div className="interactive-module new-tool">
    <label>Number of dice <input type="number" min="1" max="10" value={count} onChange={e => setCount(Math.max(1, Math.min(10, Math.floor(Number(e.target.value)) || 1)))} /></label>
    <label>Die <select value={sides} onChange={e => setSides(Number(e.target.value))}>{[4, 6, 8, 10, 12, 20, 100].map(n => <option key={n} value={n}>d{n}</option>)}</select></label>
    <label>Modifier <input type="number" min="-1000" max="1000" value={modifier} onChange={e => setModifier(Math.max(-1000, Math.min(1000, Math.floor(Number(e.target.value)) || 0)))} /></label>
    <label>Target total <input type="number" min="-1000" max="2000" value={target} onChange={e => setTarget(Math.max(-1000, Math.min(2000, Math.floor(Number(e.target.value)) || 0)))} /></label>
    <p>Minimum: <strong>{count + modifier}</strong> · Average: <strong>{(count * (sides + 1) / 2 + modifier).toFixed(1)}</strong> · Maximum: <strong>{count * sides + modifier}</strong>.</p>
    <p>Chance of meeting or exceeding target: <strong>{(probability * 100).toFixed(2)}%</strong> (independent fair dice).</p>
    <button type="button" className="button button--primary" onClick={roll}>Roll dice</button> <button type="button" className="button button--secondary" onClick={() => setHistory([])}>Clear history</button>
    <div aria-live="polite"><h3>Recent rolls</h3>{history.length ? <ol>{history.map((entry, i) => <li key={i}>{entry}</li>)}</ol> : <p>No rolls yet.</p>}</div>
    <p>Random rolls use the browser’s pseudo-random generator; do not use for security or wagering.</p>
  </div>;
}
