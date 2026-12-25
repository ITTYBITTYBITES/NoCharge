import { getPublishedManifestEntries } from './manifest';

/**
 * Editorial order only. Targets, titles and descriptions come from the live manifest.
 *
 * The homepage shows one featured Experience card. Yearglass Sanctuary and
 * Barn Road Chronicles: Act 1 keep their published `/experiences/*` pages, but
 * their cards are no longer part of the homepage display.
 */
export const HOME_FEATURED_SLUGS = ['shattered-foil'] as const;
export function getHomeHighlights() {
  const entries = getPublishedManifestEntries();
  return HOME_FEATURED_SLUGS.flatMap(slug => {
    const entry = entries.find(candidate => candidate.slug === slug);
    return entry ? [entry] : [];
  });
}

export function getRecentlyPlayedArcadeEntries(ids: readonly string[]) {
  const entries = getPublishedManifestEntries();
  return [...new Set(ids)].flatMap(id => {
    const entry = entries.find(candidate => candidate.id === id);
    return entry && entry.kind === 'arcade' ? [entry] : [];
  }).slice(0, 6);
}

/**
 * Experiences whose cards are not part of the homepage display.
 *
 * Yearglass Sanctuary and Barn Road Chronicles: Act 1 stay published at
 * `/experiences/*` and remain listed in the Experiences directory, Discover,
 * search and the sitemap. Only their homepage cards are withdrawn, so this is a
 * display list here rather than a status or routing change on the records.
 */
export const HOME_EXPERIENCE_CARD_EXCLUSIONS = ['yearglass-sanctuary', 'barn-road-chronicles'] as const;

export function getHomeExperienceCards() {
  return getPublishedManifestEntries('experiences')
    .filter(entry => !HOME_EXPERIENCE_CARD_EXCLUSIONS.includes(entry.slug as typeof HOME_EXPERIENCE_CARD_EXCLUSIONS[number]));
}
