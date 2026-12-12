import { compareArcadeNewest } from '../content/arcadeDiscovery';
import { getPublishedBySection } from '../content/registry';
import { ContentCard } from './ContentCard';
import { SectionHeading, TextLink } from './Primitives';

/** The same release ordering as the full Arcade directory; no private history. */
export function NewArcadeGames() {
  return (
      <section className="section-spacing arcade-new" aria-labelledby="new-arcade-title">
        <SectionHeading id="new-arcade-title" eyebrow="Fresh play" title="New in the Arcade" aside={<a href="#directory-title">Browse all games ↓</a>}>
          The latest additions, ready to play on mobile or desktop.
        </SectionHeading>
        <div className="arcade-new__grid">{[...getPublishedBySection('arcade')].sort(compareArcadeNewest).slice(0, 2).map(entry => <div key={entry.id}>
          <ContentCard entry={entry} />
          <TextLink to={`/arcade/${entry.slug}/`}>Play {entry.title}</TextLink>
        </div>)}</div>
      </section>
  );
}
