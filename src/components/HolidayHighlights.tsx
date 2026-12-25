import { Link } from 'react-router';
import { HOLIDAY_COLLECTION_PATH } from '../content/holidayCollection';
import { arcadePlayMode } from '../content/arcadeDiscovery';
import { getPublishedManifestEntries } from '../content/manifest';
import type { ContentSection } from '../content/schemas';

/**
 * Seasonal highlights are rendered on every build and revealed by the palette
 * layer: the head bootstrap writes `data-event` before first paint, so December
 * visitors see them immediately, everyone else sees nothing, and neither case
 * moves the page after hydration (no layout shift, no post-load insertion).
 */

type HolidayLink = Readonly<{ title: string; href: string }>;

const PATH_PREFIX: Readonly<Record<'printables' | 'arcade' | 'tools', string>> = {
  printables: '/printables',
  arcade: '/arcade',
  tools: '/tools',
};

function publishedLink(section: ContentSection, slugs: readonly string[]): HolidayLink[] {
  const entries = getPublishedManifestEntries(section);
  return slugs.flatMap((slug) => {
    const entry = entries.find((candidate) => candidate.slug === slug);
    if (!entry) return [];
    const prefix = PATH_PREFIX[section as keyof typeof PATH_PREFIX];
    return [{ title: entry.title, href: `${prefix}/${entry.slug}/` }];
  });
}

const PRINT_LINKS = publishedLink('printables', ['mazes-circular-ring-route', 'acorn-4x4-sudoku']);
/** Only games the Arcade actually labels as 2-Player Pass & Play. */
const PLAY_LINKS = getPublishedManifestEntries('arcade')
  .filter((entry) => arcadePlayMode(entry) === '2-Player Pass & Play')
  .slice(0, 3)
  .map((entry) => ({ title: entry.title, href: `/arcade/${entry.slug}/` }));
const WRITE_LINKS = [
  ...publishedLink('tools', ['visual-timer']),
  ...publishedLink('printables', ['creative-writing-unexpected-object-at-the-door']),
];

function HolidayGroup({ label, marker, links }: { label: string; marker: string; links: readonly HolidayLink[] }) {
  if (links.length === 0) return null;
  return (
    <li className="holiday-rail__group">
      <p className="holiday-rail__label"><span className="holiday-mark" aria-hidden="true">{marker}</span>{label}</p>
      <ul className="holiday-rail__links">
        {links.map((link) => <li key={link.href}><Link to={link.href}>{link.title}</Link></li>)}
      </ul>
    </li>
  );
}

/** Home rail: quiet, screen-light things to do during the December season. */
export function HolidayHomeRail() {
  return (
    <section className="holiday-rail section-spacing" data-holiday-surface="home" aria-labelledby="holiday-rail-title">
      <div className="holiday-rail__head">
        <p className="eyebrow"><span className="holiday-mark" aria-hidden="true">❄</span> December, quietly</p>
        <h2 id="holiday-rail-title">Quiet things to do on a slow December evening.</h2>
        <p>Print a sheet for the table, share one device for a two-player game, or set a timer and write for ten minutes. Nothing here needs an account or an upload.</p>
      </div>
      <ul className="holiday-rail__groups">
        <HolidayGroup label={'Print & pencil'} marker="✳" links={PRINT_LINKS} />
        <HolidayGroup label="Play together" marker="✳" links={PLAY_LINKS} />
        <HolidayGroup label="Ten minutes of writing" marker="✳" links={WRITE_LINKS} />
      </ul>
      <p className="holiday-rail__more">
        <Link className="text-link" to={HOLIDAY_COLLECTION_PATH}>See the winter sheet collection <span aria-hidden="true">→</span></Link>
      </p>
    </section>
  );
}

/** Guides hub card: a screen-light afternoon, planned from the Game Night Kit. */
export function HolidayGuidesCard() {
  return (
    <aside className="holiday-card" data-holiday-surface="guides" aria-labelledby="holiday-guides-title">
      <p className="eyebrow"><span className="holiday-mark" aria-hidden="true">✳</span> Seasonal plan</p>
      <h2 id="holiday-guides-title">Plan a screen-light holiday afternoon.</h2>
      <p>Print two or three sheets, set up one pass-and-play game, and score the table instead of the screen. The Game Night Kit has the print → set up → play → score order end to end.</p>
      <p className="holiday-card__action"><Link className="text-link" to="/guides/game-night-kit/">Open the Game Night Kit <span aria-hidden="true">→</span></Link></p>
    </aside>
  );
}

/** Printables hub teaser for the curated December collection. */
export function HolidayPrintablesCard() {
  return (
    <aside className="holiday-card holiday-card--printables" data-holiday-surface="printables" aria-labelledby="holiday-printables-title">
      <p className="eyebrow"><span className="holiday-mark" aria-hidden="true">❄</span> Seasonal collection</p>
      <h2 id="holiday-printables-title">Winter &amp; holiday sheets.</h2>
      <p>Mazes, sudokus, writing prompts and journal pages picked from the published library. Same sheets, same Letter/A4 controls, nothing new to download.</p>
      <p className="holiday-card__action"><Link className="text-link" to={HOLIDAY_COLLECTION_PATH}>Browse the winter collection <span aria-hidden="true">→</span></Link></p>
    </aside>
  );
}
