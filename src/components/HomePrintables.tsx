import { Link } from 'react-router';
import homePrintablePreviews from '../content/homePrintablePreviews.json';
import { getContentPath } from '../content/sections';
import type { PublishedPrintableItem } from '../content/schemas';
import { ArrowIcon } from './Icons';
import { PrintableSheetPreview } from './PrintableSheetPreview';
import { SectionHeading } from './Primitives';

const picks = [
  { slug: 'count-and-compare-small-collections', label: 'Number sense', description: 'Count, compare, and explain small collections.' },
  { slug: 'acorn-4x4-sudoku', label: 'Pencil puzzles', description: 'A compact number puzzle for a quiet break.' },
  { slug: 'logic-grids-three-friends-and-three-snacks', label: 'Logic & reasoning', description: 'Use the clues to match friends and snacks.' },
] as const;

// The three previews ship as committed JSON (see scripts/generate-content-manifests.mjs),
// so the homepage never pulls a printables catalog chunk.
const previews = homePrintablePreviews as unknown as readonly PublishedPrintableItem[];

export function HomePrintables() {
  const sheets = picks.flatMap(pick => {
    const entry = previews.find(item => item.slug === pick.slug && item.kind === 'printable' && item.sheetData);
    return entry ? [{ ...pick, entry }] : [];
  });
  return <section className="home-printables section-spacing" aria-labelledby="home-printables-title" data-home-printables>
    <SectionHeading id="home-printables-title" eyebrow="Ready for paper" title="Print something useful.">
      Puzzles and practice pages for a screen-free moment, a classroom, or the kitchen table.
    </SectionHeading>
    <div className="home-printables__grid">
      {sheets.map(({ entry, label, description }) => <article className="home-printable" key={entry.id} data-printable-slug={entry.slug}>
        <PrintableSheetPreview entry={entry} />
        <div className="home-printable__body">
          <p className="home-printable__meta">{label} <span aria-hidden="true">·</span> Preview excerpt <span aria-hidden="true">·</span> {entry.paperSizes.map(size => size === 'letter' ? 'US Letter' : 'A4').join(' / ')}</p>
          <h3><Link to={getContentPath(entry)}>{entry.title}</Link></h3>
          <p className="home-printable__description">{description}</p>
          <Link className="home-printable__link" to={getContentPath(entry)}>View sheet <span className="sr-only">{entry.title}</span> <ArrowIcon /></Link>
        </div>
      </article>)}
    </div>
    <Link className="button button--primary home-printables__cta" to="/printables/">Explore all Printables <ArrowIcon /></Link>
  </section>;
}
