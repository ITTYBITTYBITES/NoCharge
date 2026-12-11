import { getPublishedEntries } from './registry';

/** Editorial order only. Targets, titles and descriptions come from the live registry. */
export const HOME_FEATURED_SLUGS = ['shattered-foil', 'yearglass-sanctuary', 'barn-road-chronicles'] as const;
export function getHomeHighlights() {
  const entries = getPublishedEntries();
  return HOME_FEATURED_SLUGS.flatMap(slug => {
    const entry = entries.find(candidate => candidate.slug === slug);
    return entry ? [entry] : [];
  });
}

export function getRecentlyPlayableEntries(ids: readonly string[]) {
  const entries = getPublishedEntries();
  return [...new Set(ids)].flatMap(id => {
    const entry = entries.find(candidate => candidate.id === id);
    return entry && (entry.kind === 'arcade' || entry.kind === 'experience' && entry.presentation === 'interactive-demo') ? [entry] : [];
  }).slice(0, 6);
}
