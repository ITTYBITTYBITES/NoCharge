import { getSectionEntries } from './catalogCache';
import type { PublishedCatalogEntry } from './schemas';
import { compareForDisplay } from '../lib/localePinning';

/**
 * Guides that explain printable sheets: any published guide whose explicit
 * `relatedSlugs` point at a published printable. Articles and client-setup pages
 * have their own catalogs and never enter this list.
 */
export function getPrintableRelatedGuides(): readonly PublishedCatalogEntry[] {
  const printableSlugs = new Set(
    getSectionEntries('printables').filter(entry => entry.kind === 'printable').map(entry => entry.slug),
  );
  return getSectionEntries('guides')
    .filter(guide => guide.kind === 'guide' && (guide as { relatedSlugs?: readonly string[] }).relatedSlugs?.some(slug => printableSlugs.has(slug)))
    .slice()
    .sort((left, right) =>
      Number(right.featured) - Number(left.featured)
      || (right.publishedAt > left.publishedAt ? 1 : right.publishedAt < left.publishedAt ? -1 : 0)
      || compareForDisplay(left.title, right.title));
}
