/**
 * Synchronous access to per-section content catalogs at render time.
 *
 * Heavy catalogs are loaded once per session by `loaders.ts` (dynamic
 * `import()`, memoized) before the route's page module renders — the route
 * loaders warm them in parallel with the page chunk, and the build-time
 * prerender warms them before `renderToString`. Components therefore read
 * catalogs synchronously with a clear error (rather than a silent empty
 * directory) if an entry point forgets to warm a section.
 */
import { foldAsciiCase } from '../lib/localePinning';
import type { ContentSection, PublishedCatalogEntry } from './schemas';

const sectionCatalogs = new Map<ContentSection, readonly PublishedCatalogEntry[]>();

/** Stores the published projection of a section catalog; called by loaders.ts. */
export function setSectionCatalog(section: ContentSection, entries: readonly PublishedCatalogEntry[]): readonly PublishedCatalogEntry[] {
  sectionCatalogs.set(section, entries);
  return entries;
}

export function getSectionEntries(section: ContentSection): readonly PublishedCatalogEntry[] {
  const entries = sectionCatalogs.get(section);
  if (!entries) {
    throw new Error(`NoCharge: the '${section}' content catalog was read before it was loaded. Route loaders must warm the section catalog (see loaders.ts) before rendering.`);
  }
  return entries;
}

/** Canonical slug lookup within one section catalog. */
export function getSectionEntryBySlug(section: ContentSection, slug: string): PublishedCatalogEntry | undefined {
  const normalizedSlug = foldAsciiCase(slug.trim());
  return getSectionEntries(section).find((entry) => entry.slug === normalizedSlug);
}

