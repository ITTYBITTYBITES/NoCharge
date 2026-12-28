import { Link } from 'react-router';
import { SectionHeading } from './Primitives';
import { getPrintableKits, PRINTABLE_KITS_PATH } from '../content/printableKits';
import { getContentPath } from '../content/sections';

/** Live kit count: only kits whose sheets resolve count toward the number shown. */
function liveKitCount(): number {
  return getPrintableKits().filter(kit => kit.sheets.length > 0).length;
}

/** Hub callout: a compact link card to the kits subpage. The full kit cards live at /printables/kits/. */
export function PrintableKitsCallout() {
  const count = liveKitCount();
  if (!count) return null;
  return <section className="section-spacing printable-kits-callout" id="printable-kits" aria-labelledby="printable-kits-title" data-printable-kits-callout>
    <SectionHeading id="printable-kits-title" eyebrow="Plan a session" title="Printable kits.">
      Sheets chosen to work together, each with a companion guide.
    </SectionHeading>
    <p className="printable-kits-callout__link">
      <Link className="text-link" to={PRINTABLE_KITS_PATH} data-printable-kits-link>Browse {count} printable {count === 1 ? 'kit' : 'kits'} <span aria-hidden="true">→</span></Link>
    </p>
  </section>;
}

/** Full kit directory for /printables/kits/: every curated kit, its sheets and its companion guide. Crawlable without JS. */
export function PrintableKitsDirectory() {
  const kits = getPrintableKits().filter(kit => kit.sheets.length > 0);
  if (!kits.length) return null;
  return <section className="section-spacing printable-kits" aria-labelledby="printable-kits-directory-title">
    <SectionHeading id="printable-kits-directory-title" eyebrow="Plan a session" title="Printable kits."
      aside={<span className="catalog-count">{kits.length} {kits.length === 1 ? 'kit' : 'kits'}</span>}>
      Sheets chosen to work together, each with a companion guide. A Kit label on a sheet shows which kit it belongs to.
    </SectionHeading>
    <div className="printable-kit-grid">
      {kits.map(kit => {
        const sheetCount = kit.sheets.length;
        return <article key={kit.id} id={`kit-${kit.id}`} className="printable-kit" aria-labelledby={`printable-kit-${kit.id}`} data-printable-kit={kit.id}>
          <p className="printable-kit-badge">Kit</p>
          <h3 id={`printable-kit-${kit.id}`}>{kit.title}</h3>
          <p>{kit.summary}</p>
          <p className="label-note">{sheetCount} {sheetCount === 1 ? 'sheet' : 'sheets'}</p>
          <ul>{kit.sheets.map(sheet => <li key={sheet.id}><Link to={getContentPath(sheet)}>{sheet.title}</Link></li>)}</ul>
          <p className="printable-kit__links">
            {kit.guide && <Link to={getContentPath(kit.guide)}>Companion guide: {kit.guide.title}</Link>}
            {kit.collectionPath && <Link to={kit.collectionPath}>Open the full {kit.title} collection</Link>}
          </p>
        </article>;
      })}
    </div>
  </section>;
}
