import { Link } from 'react-router';
import { tagFilterHref } from '../content/directoryFilters';
import { categoryLabel, tagLabel, uniqueLabels } from '../content/discoveryTaxonomy';
import { getPrintableCategoryPath } from '../content/printableDiscovery';
import { printableActivityPreview } from '../content/printableTopicPresentation';
import { getContentPath } from '../content/sections';
import type { PublishedPrintableItem } from '../content/schemas';
import { PrintableSheetPreview } from './PrintableSheetPreview';

function paperSizesLabel(entry: PublishedPrintableItem): string {
  return entry.paperSizes.map(size => size === 'letter' ? 'US Letter' : 'A4').join(' / ');
}

/** Paper-first listing: unique activity, not repeated grade/print/privacy boilerplate. */
export function PrintableSheetCard({ entry, showPreview = false }: { entry: PublishedPrintableItem; showPreview?: boolean }) {
  const tags = uniqueLabels(entry.tags.slice(0, 2), tagLabel);
  const content = <>
    {showPreview && <p className="home-printable__meta printable-sheet-card__paper-meta">{paperSizesLabel(entry)}</p>}
    <h3><Link className="catalog-card__title-link" to={getContentPath(entry)}>{entry.title}</Link></h3>
    <p>{printableActivityPreview(entry)}</p>
    {showPreview && <div className="catalog-card__bottom">
      <div className="catalog-card__tags" aria-label="Browse printable category and tags">
        <Link to={getPrintableCategoryPath(entry.category)} aria-label={`Browse ${categoryLabel(entry.category)} printables`}>{categoryLabel(entry.category)}</Link>
        {tags.map(tag => <Link key={tag} to={tagFilterHref('printables', tag)} aria-label={`Browse printables by ${tag}`}>{tag}</Link>)}
      </div>
    </div>}
  </>;

  return <article className={`catalog-card printable-sheet-card${showPreview ? ' printable-sheet-card--preview' : ''}`} data-section="printables" data-entry-slug={entry.slug}>
    {showPreview && <PrintableSheetPreview entry={entry} compact />}
    {showPreview ? <div className="printable-sheet-card__body">{content}</div> : content}
  </article>;
}
