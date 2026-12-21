import { useMemo, useState } from 'react';
type Entrant = { id: number; name: string };
function shuffle<T>(items: T[]): T[] { const result = [...items]; for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; } return result; }
export default function TournamentBracket() {
  const [text, setText] = useState('Avery\nBlake\nCasey\nDevon'); const [groups, setGroups] = useState(2); const [entrants, setEntrants] = useState<Entrant[]>([]); const [mode, setMode] = useState<'groups' | 'bracket'>('bracket'); const [choices, setChoices] = useState<Record<string, number>>({}); const [message, setMessage] = useState('');
  const rounds = useMemo(() => {
    if (!entrants.length) return [];
    const size = 2 ** Math.ceil(Math.log2(entrants.length)); let current: (Entrant | null)[] = [...entrants, ...Array(size - entrants.length).fill(null)];
    // Spread byes so no first-round match has two empty slots.
    if (size > entrants.length) { current = []; const byes = size - entrants.length; for (let i = 0; i < byes; i++) current.push(entrants[i], null); current.push(...entrants.slice(byes)); }
    const result: { a: Entrant | null; b: Entrant | null; winner: Entrant | null }[][] = [];
    while (current.length > 1) {
      const round = result.length; const matches = [];
      for (let i = 0; i < current.length; i += 2) { const a = current[i], b = current[i+1]; const selected = choices[`${round}-${i/2}`]; const winner = a && b ? (a.id === selected ? a : b.id === selected ? b : null) : round === 0 ? a || b : null; matches.push({ a, b, winner }); }
      result.push(matches); current = matches.map(m => m.winner);
    }
    return result;
  }, [entrants, choices]);
  const generate = (next: 'groups' | 'bracket') => { const names = text.split('\n').map(x => x.trim()).filter(Boolean); if (names.length < 2 || names.length > 64) { setMessage('Enter between 2 and 64 names, one per line.'); return; } setMessage(''); setMode(next); setChoices({}); setEntrants(shuffle(names.map((name, id) => ({ name, id })))); };
  const choose = (round: number, match: number, id: number) => { setChoices(old => { const next = { ...old, [`${round}-${match}`]: id }; for (const key of Object.keys(next)) if (Number(key.split('-')[0]) > round) delete next[key]; return next; }); };
  return <div className="interactive-module new-tool">
    <label>Players or teams, one per line <textarea rows={5} value={text} onChange={e => setText(e.target.value)} /></label>
    <label>Number of groups <input type="number" min="2" max="16" value={groups} onChange={e => setGroups(Math.max(2, Math.min(16, Math.floor(Number(e.target.value)) || 2)))} /></label>
    <div className="module-actions"><button className="button button--primary" type="button" data-analytics-action="bracket" onClick={() => generate('bracket')}>Generate bracket</button><button className="button button--secondary" type="button" data-analytics-action="groups" onClick={() => generate('groups')}>Split into groups</button></div>
    {message && <p role="alert">{message}</p>}
    {entrants.length > 0 && mode === 'groups' && <div><h3>Random groups</h3>{Array.from({ length: Math.min(groups, entrants.length) }, (_, i) => <div key={i}><h4>Group {i+1}</h4><ul>{entrants.filter((_, index) => index % Math.min(groups, entrants.length) === i).map(e => <li key={e.id}>{e.name}</li>)}</ul></div>)}</div>}
    {entrants.length > 0 && mode === 'bracket' && <div>{rounds.map((matches, r) => <section key={r}><h3>Round {r+1}</h3>{matches.map((match, m) => <div className="bracket-match" key={m}><strong>Match {m+1}</strong>{match.a && match.b ? [match.a, match.b].map(e => <button type="button" key={e.id} aria-pressed={match.winner?.id === e.id} onClick={() => choose(r,m,e.id)}>{e.name}</button>) : <span>{match.a?.name ?? match.b?.name ?? 'Awaiting players'}{r === 0 && (match.a || match.b) ? ' advances on a bye' : ''}</span>}</div>)}</section>)}{rounds.at(-1)?.[0]?.winner && <p role="status">🏆 Winner: {rounds.at(-1)?.[0]?.winner?.name}!</p>}</div>}
    <p>Changing an earlier winner clears later selections. Names and results stay in this page and are lost on reload. Random placement is not a skill ranking.</p>
  </div>;
}
