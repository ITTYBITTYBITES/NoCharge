import { tagFilterHref } from '../content/directoryFilters';
import { availabilityLabel } from '../content/experienceAvailability';
import { categoryLabel, tagLabel, uniqueLabels } from '../content/discoveryTaxonomy';
import { arcadePlayMode } from '../content/arcadeDiscovery';
import { Link } from 'react-router';
import { AdaptiveIcon } from './AdaptiveIcon';
import { ArcadeGamePreview } from './ArcadeGamePreview';
import { getContentPath, getSectionDefinition } from '../content/sections';
import type { ContentCardEntry } from '../content/schemas';

export function ContentCard({ entry, compact = false, actionLabel, tagLimit = compact ? 2 : 3, kitNames = [] }: { entry: ContentCardEntry; compact?: boolean; actionLabel?: string; tagLimit?: number; /** Printable kit titles this sheet belongs to; rendered as a Kit label. */ kitNames?: readonly string[] }) {
  const section = getSectionDefinition(entry.section);
  return (
    <article
      className={`catalog-card${compact ? ' catalog-card--compact' : ''}`}
      data-section={entry.section}
      data-category={entry.category}
      data-entry-slug={entry.slug}
    >
      {entry.kind === 'arcade' && <ArcadeGamePreview slug={entry.slug} />}
      <div className="catalog-card__meta">
        <span>{section.title}</span>
        <span aria-hidden="true">·</span>
        <span>{categoryLabel(entry.category)}</span>
        {entry.kind === 'experience' && <span className="experience-platform-badge">{availabilityLabel(entry)}</span>}
        {entry.kind === 'experience' && entry.featured && <span className="catalog-card__featured">Featured</span>}
        {entry.kind === 'arcade' && <><span aria-hidden="true">·</span><span>{arcadePlayMode(entry)}</span></>}
      </div>
      {kitNames.length > 0 && <p className="printable-kit-badge printable-kit-badge--sheet">Kit: {kitNames.join(' · ')}</p>}
      <h3><Link className="catalog-card__title-link" to={getContentPath(entry)}>
        {entry.assetIconId && <AdaptiveIcon iconId={entry.assetIconId} size={32} className="catalog-card__icon" />}
        <span>{entry.title}</span>
      </Link></h3>
      <p>{entry.summary}</p>
      <div className="catalog-card__bottom">
        <div className="catalog-card__tags" aria-label="Tags">
          {uniqueLabels(entry.tags.slice(0, tagLimit), tagLabel).map((tag) => <Link key={tag} to={tagFilterHref(entry.section, tag)} aria-label={`Browse ${section.title} by ${tag}`}>{tag}</Link>)}
        </div>
        {entry.kind !== 'experience' && entry.featured && <span className="catalog-card__featured">Featured</span>}
      </div>
      {(actionLabel || entry.kind === 'experience') && <Link className="button button--secondary catalog-card__action" to={getContentPath(entry)} aria-label={entry.kind === 'experience' && !actionLabel ? `View ${entry.title}` : undefined}>{actionLabel || 'View experience'}</Link>}
    </article>
  );
}
