import { GameProgressFilter } from './GameProgressFilter';
import { useMemo, useState } from 'react';
import { durationLabel, progressLabels, getToolGameFacts } from './toolCatalogFacts';
import { compareForDisplay } from '../../lib/localePinning';
import './Phase3BTools.css';

const games = getToolGameFacts();

export default function SessionPlanner() {
  const [minutes, setMinutes] = useState('10');
  const [players, setPlayers] = useState('any');
  const [progress, setProgress] = useState('any');
  const [input, setInput] = useState('any');
  const parsed = Number(minutes);
  const total = Number.isFinite(parsed) && parsed !== 0 ? Math.round(Math.max(1, Math.min(240, parsed))) : 10;
  const matches = useMemo(() => games.filter((game) => {
    if (progress !== 'any' && game.progress !== progress) return false;
    if (players !== 'any' && game.players !== players) return false;
    if (input !== 'any' && !game.inputs.includes(input as 'keyboard' | 'pointer' | 'touch')) return false;
    return true;
  }).sort((a, b) => compareForDisplay(a.title, b.title)), [players, input, progress]);

  return (
    <div className="interactive-module phase3b-tool">
      <p className="phase3b-tool__intro">Plan a break across all published Arcade games and locally interactive Experiences. The budget shows countdown capacity only where a real round timer is known. Open-ended games have no guaranteed finish time.</p>
      <div className="phase3b-tool__fields">
        <GameProgressFilter value={progress} onChange={setProgress} />
        <label className="phase3b-tool__field">Minutes available
          <input aria-label="Minutes available" type="number" min="1" max="240" step="1" value={minutes} onChange={(event) => setMinutes(event.target.value)} />
        </label>
        <label className="phase3b-tool__field">Players
          <select aria-label="Planner players" value={players} onChange={(event) => setPlayers(event.target.value)}><option value="any">Any</option><option value="solo">Solo</option><option value="pass-and-play">Pass and play</option></select>
        </label>
        <label className="phase3b-tool__field">Input
          <select aria-label="Planner input" value={input} onChange={(event) => setInput(event.target.value)}><option value="any">Any</option><option value="keyboard">Keyboard</option><option value="pointer">Mouse</option><option value="touch">Touch</option></select>
        </label>
      </div>
      <p className="phase3b-tool__status" role="status" aria-live="polite">{matches.length ? `${total} min · ${players === 'any' ? 'any players' : players} · ${input === 'any' ? 'any input' : input} — ${matches.length} candidate game${matches.length === 1 ? '' : 's'}.` : 'No game matches both filters. Broaden one choice; nothing was ignored.'}</p>
      <div className="phase3b-tool__results">
        {matches.map((game) => {
          const runs = game.roundMinutes === null ? null : Math.floor(total / game.roundMinutes);
          return <article className="phase3b-tool__card" key={game.slug}>
            <h3><a href={game.href}>{game.title}</a></h3>
            <p>{game.category} · {durationLabel(game)} · {runs === null ? 'Choose your own stopping point' : `${runs} full countdown${runs === 1 ? '' : 's'} in ${total} min before setup or breaks`} · {progressLabels[game.progress]}</p>
            <p>{game.summary}</p>
          </article>;
        })}
      </div>
      <p className="phase3b-tool__note">Countdown capacity is floor(budget ÷ round timer), with no forced minimum. It excludes rules reading, setup and breaks. Untimed games have no run estimate. Local records do not resume a board; saved Experiences depend on this browser’s storage.</p>
    </div>
  );
}
