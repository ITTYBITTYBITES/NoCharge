import { getPublishedBySection } from './registry';
import { getProposedPrintableLeaf, plannedPrintableLeaves, type PrintableLeafDefinition } from './printableTaxonomy';
import type { PublishedPrintableItem } from './schemas';
import { compareForDisplay } from '../lib/localePinning';

export interface AvailablePrintableTopic extends PrintableLeafDefinition {
  readonly entries: readonly PublishedPrintableItem[];
}

/** Inventory browser only: planned leaves never become public routes automatically. */
export function getAvailablePrintableTopics(collectionName?: string): AvailablePrintableTopic[] {
  const groups = new Map<string, AvailablePrintableTopic>();
  for (const entry of getPublishedBySection('printables')) {
    if (entry.kind !== 'printable' || (collectionName && entry.category !== collectionName)) continue;
    const leaf = entry.leafId ? plannedPrintableLeaves.find(topic => topic.id === entry.leafId) : getProposedPrintableLeaf(entry.slug);
    if (!leaf) continue;
    const existing = groups.get(leaf.id);
    groups.set(leaf.id, { ...leaf, entries: [...(existing?.entries ?? []), entry] });
  }
  return [...groups.values()]
    .map(topic => ({ ...topic, entries: [...topic.entries].sort((a, b) => compareForDisplay(a.title, b.title)) }))
    .sort((a, b) => compareForDisplay(a.name, b.name));
}

/** Only complete teacher batch topics get indexable hubs; all other planned leaves remain unrouted. */
export function getPublishedPrintableTopics(): AvailablePrintableTopic[] {
  return getAvailablePrintableTopics().filter(topic => topic.teacherFocused && topic.entries.length === 20);
}
export function getPrintableTopicPath(slug: string): string {
  return `/printables/topics/${slug}/`;
}
