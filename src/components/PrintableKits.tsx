import { Link } from 'react-router';
import { SectionHeading } from './Primitives';
import { getPrintableKits, PRINTABLE_KIT_INLINE_LIMIT } from '../content/printableKits';
import { getContentPath } from '../content/sections';

/** Hub section: curated sets of existing sheets, each with its companion guide. Crawlable without JS. */
export function PrintableKits() {
  const kits = getPrintableKits();
  if (!kits.length) return null;
  return <section className="section-spacing printable-kits" id="printable-kits" aria-labelledby="printable-kits-title">
    <SectionHeading id="printable-kits-title" eyebrow="Plan a session" title="Printable kits.">
      Sheets chosen to work together, each with a companion guide. A Kit label on a sheet shows which kit it belongs to.
    </SectionHeading>
    <div className="printable-kit-grid">
      {kits.map(kit => {
        const inline = kit.sheets.slice(0, PRINTABLE_KIT_INLINE_LIMIT);
        const remaining = kit.sheets.length - inline.length;
        return <article key={kit.id} className="printable-kit" aria-labelledby={`printable-kit-${kit.id}`} data-printable-kit={kit.id}>
          <p className="printable-kit-badge">Kit</p>
          <h3 id={`printable-kit-${kit.id}`}>{kit.title}</h3>
          <p>{kit.summary}</p>
          <p className="label-note">{kit.sheets.length} {kit.sheets.length === 1 ? 'sheet' : 'sheets'}</p>
          <ul>{inline.map(sheet => <li key={sheet.id}><Link to={getContentPath(sheet)}>{sheet.title}</Link></li>)}</ul>
          {remaining > 0 && !kit.collectionPath && <p className="label-note">And {remaining} more in this kit.</p>}
          <p className="printable-kit__links">
            {kit.guide && <Link to={getContentPath(kit.guide)}>Companion guide: {kit.guide.title}</Link>}
            {kit.collectionPath && <Link to={kit.collectionPath}>Open the full {kit.title} collection</Link>}
          </p>
        </article>;
      })}
    </div>
  </section>;
}
