import { getSectionDefinition } from '../content/sections';
import { catalogManifest } from '../content/manifest';
import type { ContentCardEntry } from '../content/schemas';
import { compareForDisplay, compareUpdatedAt, foldAsciiCase } from '../lib/localePinning';

export interface SearchDocument {
  id: string;
  kind: ContentCardEntry['kind'];
  section: ContentCardEntry['section'];
  title: string;
  excerpt: string;
  summary: string;
  category: string;
  href: string;
  keywords: readonly string[];
  featured: boolean;
  updatedAt: string;
}

export function normalizeSearchText(value: string): string {
  return foldAsciiCase(value.normalize('NFD').replace(/\p{Diacritic}/gu, '')).replace(/[^\p{Letter}\p{Number}]+/gu, ' ').trim();
}

export function createSearchIndex(entries: readonly (ContentCardEntry & { status?: 'draft' | 'published' | 'archived' })[] = catalogManifest): SearchDocument[] {
  return entries.filter((entry) => entry.status === undefined || entry.status === 'published').map((entry) => ({
    id: entry.id,
    kind: entry.kind,
    section: entry.section,
    title: entry.title,
    excerpt: entry.summary,
    summary: entry.summary,
    category: entry.category,
    href: `${getSectionDefinition(entry.section).path}${entry.slug}/`,
    keywords: [...entry.tags],
    featured: entry.featured,
    updatedAt: entry.updatedAt,
  }));
}

/** Derived only from the committed published manifest; there is no manually maintained search catalog. */
export const searchIndex: readonly SearchDocument[] = createSearchIndex();

function relevance(document: SearchDocument, queryTerms: readonly string[]): number {
  const title = normalizeSearchText(document.title);
  const summary = normalizeSearchText(document.summary);
  const category = normalizeSearchText(document.category);
  const section = normalizeSearchText(getSectionDefinition(document.section).title);
  const keywords = normalizeSearchText(document.keywords.join(' '));
  const allText = `${title} ${summary} ${category} ${section} ${keywords}`;
  if (!queryTerms.every((term) => allText.includes(term))) return 0;

  return queryTerms.reduce((score, term) => {
    if (title === term) return score + 12;
    if (title.startsWith(term)) return score + 9;
    if (title.includes(term)) return score + 6;
    if (category.includes(term)) return score + 4;
    if (keywords.includes(term)) return score + 3;
    if (section.includes(term)) return score + 2;
    return score + 1;
  }, 0);
}

export function searchSite(query: string, documents: readonly SearchDocument[] = searchIndex): SearchDocument[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [];
  const queryTerms = [...new Set(normalized.split(/\s+/u))];
  return documents
    .map((document) => ({ document, score: relevance(document, queryTerms) }))
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score
      || Number(right.document.featured) - Number(left.document.featured)
      || compareUpdatedAt(right.document.updatedAt, left.document.updatedAt)
      || compareForDisplay(left.document.title, right.document.title))
    .map(({ document }) => document);
}
