import type { PublishedCatalogEntry } from './schemas';
import { compareForDisplay, compareUpdatedAt } from '../lib/localePinning';

/** Publication date, not edits. Same-day releases have a stable explicit editorial tie-break. */
const sameDayOrder: readonly string[] = ['mancala', 'slitherlink'];
export function compareArcadeNewest(left: PublishedCatalogEntry, right: PublishedCatalogEntry): number {
  const date = compareUpdatedAt(right.publishedAt, left.publishedAt);
  if (date) return date;
  const rank = (slug: string) => { const i = sameDayOrder.indexOf(slug); return i < 0 ? sameDayOrder.length : i; };
  return rank(left.slug) - rank(right.slug) || compareForDisplay(left.title, right.title);
}
export function arcadePlayMode(entry: PublishedCatalogEntry): string {
  return (entry.category.startsWith('Pass & Play') || entry.tags.some(tag => tag === 'pass and play')) ? '2-Player Pass & Play' : 'Single Player';
}
