import { getPublishedBySection } from './registry';
import type { PublishedPrintableItem } from './schemas';

export interface PrintableCategory {
  name: string;
  slug: string;
  path: string;
  entries: readonly PublishedPrintableItem[];
}

export function printableCategorySlug(value: string): string {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase().replace(/[^a-z0-9]+/gu, '-').replace(/^-|-$/gu, '');
}

export function getPrintableCategoryPath(category: string): string {
  return `/printables/categories/${printableCategorySlug(category)}/`;
}

export function getPrintableCategories(): PrintableCategory[] {
  const groups = new Map<string, PublishedPrintableItem[]>();
  for (const publishedEntry of getPublishedBySection('printables')) {
    if (publishedEntry.kind !== 'printable') continue;
    const entries = groups.get(publishedEntry.category) ?? [];
    entries.push(publishedEntry);
    groups.set(publishedEntry.category, entries);
  }
  return [...groups.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, entries]) => ({
      name,
      slug: printableCategorySlug(name),
      path: getPrintableCategoryPath(name),
      entries: entries.sort((left, right) => left.title.localeCompare(right.title)),
    }));
}

export function getPrintableCategoryBySlug(slug: string | undefined): PrintableCategory | undefined {
  if (!slug) return undefined;
  return getPrintableCategories().find((category) => category.slug === slug);
}
