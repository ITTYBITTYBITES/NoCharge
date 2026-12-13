import { GameProgressFilter } from './GameProgressFilter';
import { useMemo, useState } from 'react';
import { durationLabel, matchesGame, progressLabels, getToolGameFacts } from './toolCatalogFacts';
import { compareForDisplay } from '../../lib/localePinning';
import './Phase3BTools.css';

const games = getToolGameFacts();
type Answers = { time: string; players: string; pace: string; input: string; kind: string; progress: string };
const initial: Answers = { time: 'any', players: 'any', pace: 'any', input: 'any', kind: 'any', progress: 'any' };

export default function GameFinder() {
  const [answers, setAnswers] = useState<Answers>(initial);
  const results = useMemo(() => games.filter(game => matchesGame(game, {
    minutes: answers.time, players: answers.players, pace: answers.pace,
    input: answers.input, progress: answers.progress,
  })).filter(game => answers.kind === 'any' || game.category === answers.kind).sort((a, b) => compareForDisplay(a.title, b.title)), [answers]);
  const set = (key: keyof Answers, value: string) => setAnswers((previous) => ({ ...previous, [key]: value }));
  const groups: { key: keyof Answers; legend: string; options: [string, string][] }[] = [
    { key: 'time', legend: 'Known countdown cap?', options: [['any', 'Include open-ended games'], ['5', 'Up to 5 minutes'], ['10', 'Up to 10 minutes'], ['20', 'Up to 20 minutes']] },
    { key: 'players', legend: 'Who is playing?', options: [['any', 'Any'], ['solo', 'Solo'], ['pass-and-play', 'Pass and play']] },
    { key: 'pace', legend: 'Which pace?', options: [['any', 'Any'], ['untimed', 'No countdown'], ['timed', 'Timed']] },
    { key: 'input', legend: 'Preferred input?', options: [['any', 'Any'], ['keyboard', 'Keyboard'], ['pointer', 'Mouse or touch']] },
    { key: 'kind', legend: 'What kind?', options: [['any', 'Anything'], ...[...new Set(games.map(game => game.category))].sort(compareForDisplay).map(value => [value, value] as [string, string])] },
  ];

  return (
    <div className="interactive-module phase3b-tool">
      <p className="phase3b-tool__intro">Choose any combination of answers. The tool intersects the selected constraints against all published Arcade games and locally interactive Experiences and orders matches by title, not by a recommendation score.</p>
      <div className="phase3b-tool__results">
        {groups.map((group) => (
          <fieldset className="phase3b-tool__card" key={group.key}>
            <legend><strong>{group.legend}</strong></legend>
            <div className="phase3b-tool__actions">
              {group.options.map(([value, label]) => (
                <label className="phase3b-tool__pills" key={value}>
                  <input type="radio" name={`finder-${group.key}`} value={value} checked={answers[group.key] === value} onChange={() => set(group.key, value)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <GameProgressFilter value={answers.progress} onChange={value => set('progress', value)} />
      <div className="phase3b-tool__actions"><button className="button button--secondary" type="button" onClick={() => setAnswers(initial)}>Reset answers</button></div>
      <p className="phase3b-tool__status" role="status" aria-live="polite">{results.length ? `${results.length} matching game${results.length === 1 ? '' : 's'} — alphabetical, not a ranking.` : 'No game in the current catalog matches every selected answer. Broaden one choice; no filter was silently skipped.'}</p>
      <div className="phase3b-tool__results">
        {results.map((game) => (
          <article className="phase3b-tool__card" key={game.slug}>
            <h3><a href={game.href}>{game.title}</a></h3>
            <p>{game.category} · {durationLabel(game)} · {game.players} · {game.pressure} · {progressLabels[game.progress]}</p>
            <p>{game.summary}</p>
          </article>
        ))}
      </div>
      <p className="phase3b-tool__note">A countdown cap includes only games with a verified countdown, not open-ended games with unknown completion times. Local records are not resumable boards. Experience saves depend on browser storage.</p>
    </div>
  );
}
