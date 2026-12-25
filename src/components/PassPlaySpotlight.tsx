import { Link } from 'react-router';
import { getPublishedManifestEntries } from '../content/manifest';
import { arcadePlayMode } from '../content/arcadeDiscovery';

/** Public static links keep the complete local two-player lineup available without JavaScript. */
export function PassPlaySpotlight() {
  const entries = getPublishedManifestEntries('arcade').filter(entry => arcadePlayMode(entry) === '2-Player Pass & Play');
  return <section className="pass-play-spotlight section-spacing" aria-labelledby="pass-play-spotlight-title">
    <p className="eyebrow">Pass &amp; Play · Local 2-Player</p>
    <h2 id="pass-play-spotlight-title">Two players, one device.</h2>
    <p>Share a phone, tablet or computer for a local game. No account or online opponent required.</p>
    <ul>{entries.map(entry => <li key={entry.id}><Link to={`/arcade/${entry.slug}/`}>{entry.title}</Link></li>)}</ul>
  </section>;
}
