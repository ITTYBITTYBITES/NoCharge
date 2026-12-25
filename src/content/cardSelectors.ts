/**
 * Pure, lightweight selectors shared by the build-time registry and the
 * client-side catalog cache / homepage manifest.
 *
 * Everything here operates on the `ContentCardEntry` projection (see
 * schemas.ts): published status, validation and full payloads are the
 * callers' concern. Callers must pass already-published candidates.
 */
import { CONTENT_SECTIONS } from './sections';
import { categoryLabel, tagLabel, uniqueLabels } from './discoveryTaxonomy';
import { compareForDisplay, compareUpdatedAt, foldAsciiCase } from '../lib/localePinning';
import type { ContentCardEntry, ContentSection } from './schemas';

export interface ContentFacets {
  sections: ReadonlyArray<{ id: ContentSection; label: string; count: number }>;
  categories: string[];
  tags: string[];
}

export function getFeaturedCardEntries<E extends ContentCardEntry>(
  candidates: readonly E[],
  section?: ContentSection,
): E[] {
  return candidates
    .filter((entry) => entry.featured && (!section || entry.section === section))
    .sort((left, right) => compareUpdatedAt(right.updatedAt, left.updatedAt) || compareForDisplay(left.title, right.title));
}

export function getFacetsOfCardEntries(
  candidates: readonly ContentCardEntry[],
  section?: ContentSection,
): ContentFacets {
  const published = section ? candidates.filter((entry) => entry.section === section) : [...candidates];
  return {
    sections: CONTENT_SECTIONS.map((definition) => ({
      id: definition.id,
      label: definition.title,
      count: published.filter((entry) => entry.section === definition.id).length,
    })).filter((entry) => entry.count > 0),
    categories: uniqueLabels(published.map((entry) => entry.category), categoryLabel),
    tags: uniqueLabels(published.flatMap((entry) => [...entry.tags]), tagLabel),
  };
}

/**
 * Related entries for a detail page. The entry's own `relatedSlugs` (when
 * present) win; otherwise entries are scored by shared tags, category,
 * section and the featured tie-break. Cross-section candidates resolve from
 * the caller's candidate list — the manifest — so a detail page never needs
 * another section's full catalog for its related rail.
 */
export function getRelatedCardEntries<E extends ContentCardEntry>(
  candidates: readonly E[],
  entry: ContentCardEntry & { readonly relatedSlugs?: readonly string[] },
  limit = 3,
): E[] {
  if (limit <= 0) return [];
  const hasRelatedSlugs = (entry.kind === 'tool' || entry.kind === 'guide' || entry.kind === 'printable'
    || (entry.kind === 'experience' && (entry.relatedSlugs?.length ?? 0) > 0));
  if (hasRelatedSlugs) {
    const publishedBySlug = new Map(candidates.map((candidate) => [candidate.slug, candidate]));
    return (entry.relatedSlugs ?? [])
      .map((slug) => publishedBySlug.get(slug))
      .filter((candidate): candidate is E => candidate !== undefined && candidate.id !== entry.id)
      .slice(0, limit);
  }
  const targetTags = new Set(entry.tags.map((tag) => foldAsciiCase(tagLabel(tag))));
  return candidates
    .filter((candidate) => candidate.id !== entry.id && candidate.slug !== entry.slug)
    .map((candidate) => {
      const sharedTags = candidate.tags.filter((tag) => targetTags.has(foldAsciiCase(tagLabel(tag)))).length;
      const score = sharedTags * 4 + (categoryLabel(candidate.category) === categoryLabel(entry.category) ? 2 : 0) + (candidate.section === entry.section ? 1 : 0) + (candidate.featured ? 0.5 : 0);
      return { candidate, score };
    })
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score
      || compareUpdatedAt(right.candidate.updatedAt, left.candidate.updatedAt)
      || compareForDisplay(left.candidate.title, right.candidate.title))
    .slice(0, limit)
    .map(({ candidate }) => candidate);
}
