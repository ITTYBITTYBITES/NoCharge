import { Link } from 'react-router';
import type { AvailablePrintableTopic } from '../content/printableTopics';
import { getContentPath } from '../content/sections';
import { LEVEL_DESIGN_PHASES, LEVEL_DESIGN_PRINT_FIRST } from '../content/level-design-workflow';
import { levelDesignGuides } from '../content/printable-level-design-guides';

/** Screen-only orientation for the Game Level Design hub: workflow, print order, phases and guides. */
export function LevelDesignHubIntro({ topic }: { topic: AvailablePrintableTopic }) {
  const sheets = new Map(topic.entries.map(entry => [entry.slug, entry]));
  const firstSheets = LEVEL_DESIGN_PRINT_FIRST.map(slug => sheets.get(slug)).filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  return (
    <section className="level-design-hub-intro section-spacing" aria-labelledby="level-design-hub-intro-title">
      <h2 id="level-design-hub-intro-title">How to plan a level on paper</h2>
      <p>
        Work through the sheets in four phases: concept, blockout, encounter or puzzle, then polish and playtest.
        Each phase ends with a decision, so most problems show up on paper rather than inside the engine.
      </p>
      <p>
        <strong>Print first:</strong>{' '}
        {firstSheets.map((entry, index) => (
          <span key={entry.slug}>{index > 0 && ', '}<Link to={getContentPath(entry)}>{entry.title}</Link></span>
        ))}
        . Add the blockout checklist as soon as you start drawing the room footprint.
      </p>
      <div className="level-design-phases">
        {LEVEL_DESIGN_PHASES.map(phase => (
          <section key={phase.id} className="level-design-phase" aria-labelledby={`ld-phase-${phase.id}`}>
            <h3 id={`ld-phase-${phase.id}`}>{phase.title}</h3>
            <p>{phase.blurb}</p>
            <ul>
              {phase.sheets.map(slug => {
                const entry = sheets.get(slug);
                return entry ? <li key={slug}><Link to={getContentPath(entry)}>{entry.title}</Link></li> : null;
              })}
            </ul>
          </section>
        ))}
      </div>
      <div className="level-design-guides">
        <h3>Companion guides</h3>
        <ul>
          {levelDesignGuides.map(guide => (
            <li key={guide.slug}><Link to={getContentPath({ section: 'guides', slug: guide.slug })}>{guide.title}</Link></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
