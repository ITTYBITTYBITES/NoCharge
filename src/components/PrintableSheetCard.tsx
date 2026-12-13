import { Link } from 'react-router';
import { getContentPath } from '../content/sections';
import type { PublishedPrintableItem } from '../content/schemas';
import { printableActivityPreview } from '../content/printableTopicPresentation';

/** Paper-first listing: unique activity, not repeated grade/print/privacy boilerplate. */
export function PrintableSheetCard({ entry }: { entry: PublishedPrintableItem }) {
  return <article className="catalog-card printable-sheet-card" data-section="printables" data-entry-slug={entry.slug}>
    <h3><Link className="catalog-card__title-link" to={getContentPath(entry)}>{entry.title}</Link></h3>
    <p>{printableActivityPreview(entry)}</p>
  </article>;
}
