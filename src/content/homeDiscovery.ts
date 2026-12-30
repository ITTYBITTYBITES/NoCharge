import { getPublishedManifestEntries } from './manifest';
import { STUDIO_WEBREADY_COUNT } from '../studio/data/studioHubIndex';

/**
 * Editorial order only. Targets, titles and descriptions come from the live manifest.
 *
 * The homepage spotlight features Color Studio (`/studio/`) — the browser
 * stained-glass coloring studio — in place of the former Shattered Foil
 * card. Shattered Foil itself is untouched: it keeps its published
 * `/experiences/shattered-foil/` page and its card on the homepage
 * Experiences shelf below. Yearglass Sanctuary and Barn Road Chronicles:
 * Act 1 likewise keep their published pages; only their homepage cards
 * are withdrawn (see HOME_EXPERIENCE_CARD_EXCLUSIONS).
 */
export const HOME_FEATURED_STUDIO = {
  slug: 'color-studio',
  title: 'Color Studio',
  summary: `Fill ${STUDIO_WEBREADY_COUNT} original stained-glass sheets in your browser with Classic, Wax Crayon, or Colored Pencil mediums. Saves stay on this device, finished art exports to PNG or prints cleanly on US Letter and A4, and there are no ads.`,
  href: '/studio/',
} as const;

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
