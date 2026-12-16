import { Link } from 'react-router';
import { getPublishedBySection } from '../content/registry';
import { getContentPath } from '../content/sections';
import type { PublishedPrintableItem } from '../content/schemas';
import { ArrowIcon } from './Icons';
import { SectionHeading } from './Primitives';

const picks = [
  { slug: 'count-and-compare-small-collections', label: 'Number sense', description: 'Count, compare, and explain small collections.' },
  { slug: 'acorn-4x4-sudoku', label: 'Pencil puzzles', description: 'A compact number puzzle for a quiet break.' },
  { slug: 'logic-grids-three-friends-and-three-snacks', label: 'Logic & reasoning', description: 'Use the clues to match friends and snacks.' },
] as const;

/** A small, non-interactive excerpt of the actual authored sheet, not a replacement for printing it. */
function SheetPreview({ entry }: { entry: PublishedPrintableItem }) {
  const data = entry.sheetData!;
  const groups = data.logicGroups;
  return <div className="home-printable__preview" aria-hidden="true">
    <div className="home-printable__paper">
      <div className="home-printable__paper-kicker">NOCHARGE · PRINTABLE</div>
      <div className="home-printable__paper-title">{entry.title}</div>
      <div className="home-printable__paper-rule" />
      {data.grid ? <div className="home-printable__sudoku">{data.grid.flatMap((row, y) => row.map((cell, x) => <span key={`${y}-${x}`}>{cell}</span>))}</div>
        : groups ? <>
          <p className="home-printable__clue">{data.prompts[0]}</p>
          <table className="home-printable__logic"><tbody>
            <tr><th />{groups[1].members.map(member => <th key={member}>{member}</th>)}</tr>
            {groups[0].members.map(member => <tr key={member}><th>{member}</th>{groups[1].members.map(other => <td key={other} />)}</tr>)}
          </tbody></table>
        </> : <ol className="home-printable__prompts">{data.prompts.slice(0, 3).map(prompt => <li key={prompt}>{prompt}<span /></li>)}</ol>}
    </div>
  </div>;
}

export function HomePrintables() {
  const published = getPublishedBySection('printables');
  const sheets = picks.flatMap(pick => {
    const entry = published.find(item => item.slug === pick.slug && item.kind === 'printable' && item.sheetData);
    return entry && entry.kind === 'printable' ? [{ ...pick, entry }] : [];
  });
  return <section className="home-printables section-spacing" aria-labelledby="home-printables-title" data-home-printables>
    <SectionHeading id="home-printables-title" eyebrow="Ready for paper" title="Print something useful.">
      Puzzles and practice pages for a screen-free moment, a classroom, or the kitchen table.
    </SectionHeading>
    <div className="home-printables__grid">
      {sheets.map(({ entry, label, description }) => <article className="home-printable" key={entry.id} data-printable-slug={entry.slug}>
        <SheetPreview entry={entry} />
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
