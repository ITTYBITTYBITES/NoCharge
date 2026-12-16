import { categoryLabel, categorySlug, tagLabel } from './discoveryTaxonomy';
import { foldAsciiCase } from '../lib/localePinning';
import type { ContentSection } from './schemas';

/** Resolve only values from the published facet set, including presentation aliases. */
export function resolveFacet(raw: string | null, values: readonly string[], kind: 'tag' | 'category'): string {
  if (!raw || raw === 'all') return 'all';
  const label = kind === 'tag' ? tagLabel : categoryLabel;
  const target = label(raw);
  return values.find(value => foldAsciiCase(label(value)) === foldAsciiCase(target))
    ?? (categorySlug(target) ? values.find(value => categorySlug(label(value)) === categorySlug(target)) : undefined)
    ?? 'all';
}

export function tagFilterHref(section: ContentSection, tag: string): string {
  if (section === 'printables' && ['a4', 'us letter'].includes(foldAsciiCase(tag))) return '/guides/printing-browser-sheets-on-letter-and-a4/';
  const params = new URLSearchParams({ tag: tagLabel(tag) });
  return `/${section}/?${params.toString()}#${section === 'printables' ? 'printables-filter-results' : 'directory-title'}`;
}
