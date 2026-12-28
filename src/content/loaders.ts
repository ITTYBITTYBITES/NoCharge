/**
 * Per-section dynamic catalog loaders.
 *
 * Route code never imports catalog modules statically. Instead, the route
 * loaders (and the prerenderer) warm exactly the sections a route renders —
 * in parallel with the page chunk — so hydrating one section never pulls the
 * others. Loads are memoized and shared, and a failed load is forgotten so
 * the next attempt can retry.
 */
import type { ContentSection, PublishedCatalogEntry, CatalogEntry } from './schemas';
import { setSectionCatalog } from './catalogCache';

const PENDING_KEYS = new Map<ContentSection, Promise<readonly PublishedCatalogEntry[]>>();

function publishedOnly(entries: readonly CatalogEntry[]): readonly PublishedCatalogEntry[] {
  // Catalog modules carry published records only today; the filter keeps the
  // cache honest if a draft is ever added to a catalog file, and preserves order.
  return entries.filter((entry): entry is PublishedCatalogEntry => entry.status === 'published');
}

function memoizedSectionCatalog(
  section: ContentSection,
  load: () => Promise<readonly CatalogEntry[]>,
): Promise<readonly PublishedCatalogEntry[]> {
  const existing = PENDING_KEYS.get(section);
  if (existing) return existing;
  const promise = load().then((entries) => setSectionCatalog(section, publishedOnly(entries)));
  PENDING_KEYS.set(section, promise);
  promise.catch(() => PENDING_KEYS.delete(section));
  return promise;
}

export function loadArcadeCatalog(): Promise<readonly PublishedCatalogEntry[]> {
  return memoizedSectionCatalog('arcade', async () => (await import('./catalogs/arcade')).arcadeCatalog);
}

export function loadExperiencesCatalog(): Promise<readonly PublishedCatalogEntry[]> {
  return memoizedSectionCatalog('experiences', async () => (await import('./catalogs/experiences')).experienceCatalog);
}

export function loadToolsCatalog(): Promise<readonly PublishedCatalogEntry[]> {
  return memoizedSectionCatalog('tools', async () => (await import('./catalogs/tools')).toolsCatalog);
}

export function loadGuidesCatalog(): Promise<readonly PublishedCatalogEntry[]> {
  return memoizedSectionCatalog('guides', async () => (await import('./catalogs/guides')).guidesCatalog);
}

export function loadPrintablesCatalog(): Promise<readonly PublishedCatalogEntry[]> {
  return memoizedSectionCatalog('printables', async () => (await import('./catalogs/printables')).printablesCatalog);
}

const SECTION_LOADERS: Readonly<Record<ContentSection, () => Promise<readonly PublishedCatalogEntry[]>>> = {
  arcade: loadArcadeCatalog,
  experiences: loadExperiencesCatalog,
  tools: loadToolsCatalog,
  guides: loadGuidesCatalog,
  printables: loadPrintablesCatalog,
};

/** Warms every section catalog. Build-time tooling only; routes warm only their own. */
export async function loadContentCatalogs(): Promise<void> {
  await Promise.all(Object.values(SECTION_LOADERS).map((load) => load()));
}

/** Sections each route renders, so the route loader can warm them in parallel with the page chunk. */
const ROUTE_CATALOGS: Readonly<Record<string, readonly ContentSection[]>> = {
  arcadeHub: ['arcade'],
  arcadeCategory: ['arcade'],
  arcadeDetail: ['arcade'],
  experiencesHub: ['experiences'],
  experienceDetail: ['experiences'],
  toolsHub: ['tools'],
  toolsDetail: ['tools'],
  toolEmbed: ['tools'],
  guidesHub: ['guides'],
  guideDetail: ['guides'],
  printablesHub: ['printables', 'guides'],
  printablesTopic: ['printables'],
  printablesCategory: ['printables'],
  printablesHoliday: ['printables'],
  printablesKits: ['printables', 'guides'],
  printableDetail: ['printables'],
};

export function warmCatalogsForRouteId(routeId: string) {
  const sections = ROUTE_CATALOGS[routeId];
  if (!sections || sections.length === 0) return Promise.resolve([]);
  return Promise.all(sections.map((section) => SECTION_LOADERS[section]()));
}

