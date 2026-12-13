import { useEffect, useState } from 'react';
import { DAILY_EVENT, DAILY_GAMES, DAILY_KEY, dateKey, readDaily, spotlightIndex } from '../lib/arcadeDaily';

export function ArcadeDaily({ expanded = false }: { expanded?: boolean }) {
  const [now, setNow] = useState<Date | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);
  useEffect(() => {
    const refresh = () => { setNow(new Date()); setCompleted(readDaily()); };
    refresh(); const timer = window.setInterval(refresh, 60000);
    const storage = (event: StorageEvent) => { if (!event.key || event.key === DAILY_KEY) refresh(); };
    window.addEventListener(DAILY_EVENT, refresh); window.addEventListener('storage', storage);
    return () => { clearInterval(timer); window.removeEventListener(DAILY_EVENT, refresh); window.removeEventListener('storage', storage); };
  }, []);
  const spotlight = now ? DAILY_GAMES[spotlightIndex(dateKey(now, true))]! : null;
  const card = (game: typeof DAILY_GAMES[number]) => {
    const day = now ? dateKey(now, game.clock === 'UTC') : null;
    return <article key={game.slug} className="daily-card surface-panel">
      <h3>{game.title}</h3>
      <p>{day ? <time dateTime={day}>{day}</time> : 'Date loads on this device'} · resets at {game.clock === 'UTC' ? '00:00 UTC' : 'local midnight'}.</p>
      <p role="status">{day && completed.includes(`${game.slug}:${day}`) ? 'Completed on this device' : 'No completion recorded on this device'}</p>
      <a className="button button--secondary" href={`/arcade/${game.slug}/${day ? `?daily=${day}` : ''}`}>Play {game.title}{day ? ` for ${day}` : ''}</a>
    </article>;
  };
  return <section className="arcade-daily surface-panel section-spacing" aria-labelledby="daily-title" data-arcade-daily>
    <h2 id="daily-title">Today&apos;s {expanded ? 'Spotlight Challenge' : 'Daily Challenge'}</h2>
    <p>{now ? `Spotlight rotation: ${dateKey(now, true)} (UTC).` : 'Today’s date and local completion status load on your device.'} No account required.</p>
    {spotlight && card(spotlight)}
    {!expanded ? <p><a href="/arcade/daily/">Open the full Daily Challenge hub →</a></p> : <>
      <h2>All daily challenges</h2><div className="daily-grid">{DAILY_GAMES.map(card)}</div>
      <p>Word Loom uses a local-calendar word seed. Nonogram rotates through a finite, bundled puzzle library using the UTC date; boards repeat. Dated links select the same challenge for that date. Practice modes remain available on the game pages.</p>
      <p>Completion badges are saved only in this browser after an unassisted solve—not after opening a game. They are not saved boards, synced progress, or public results. Blocked or cleared storage can remove badges. An active round keeps its starting date across midnight.</p>
      <p><a href="/arcade/">Back to Arcade</a></p>
    </>}
  </section>;
}
