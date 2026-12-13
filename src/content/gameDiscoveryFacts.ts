import { getPublishedEntries } from './registry';
import type { PublishedCatalogEntry } from './schemas';
import { getContentPath } from './sections';
import { categoryLabel, groupedTags } from './discoveryTaxonomy';
import { arcadePlayMode } from './arcadeDiscovery';

export interface ToolGameFact {
  slug: string; title: string; summary: string; category: string; href: string;
  section: 'arcade' | 'experiences';
  genres: readonly string[];
  /** Actual countdown length, not a guessed completion estimate. */
  roundMinutes: number | null;
  players: 'solo' | 'pass-and-play';
  pressure: 'timed' | 'untimed';
  progress: 'single-session' | 'local-records' | 'local-save';
  inputs: readonly ('keyboard' | 'pointer' | 'touch')[];
  keyboardComplete: boolean;
}
export const progressLabels = {
  'single-session': 'Single session (no saved board)',
  'local-records': 'Local records only (no saved board)',
  'local-save': 'Local saved progress',
} as const;
// Verified in SumSprint.tsx and Phase4CGame.tsx/phase4c-engines.ts. Other
// durations remain unknown; never manufacture estimates for an untimed game.
const countdownMinutes: Readonly<Record<string, number>> = { 'sum-sprint': 1, 'word-tile-rush': 1.5 };
// Only locally interactive releases: exclude Android showcases and utilities.
// Foil's clock counts UP, with preferences but no resumable deal.
const experienceFacts = {
  'yearglass-sanctuary': { genres: ['creative play', 'terrarium'], progress: 'local-save' as const },
  'barn-road-chronicles': { genres: ['mystery', 'point-and-click'], progress: 'local-save' as const },
  'shattered-foil': { genres: ['cards', 'solitaire'], progress: 'single-session' as const },
};
export function getToolGameFacts(entries: readonly PublishedCatalogEntry[] = getPublishedEntries()): ToolGameFact[] {
  return entries.flatMap<ToolGameFact>(entry => {
    if (entry.kind !== 'arcade' && !(entry.kind === 'experience' && entry.slug in experienceFacts && entry.presentation === 'interactive-demo' && entry.moduleLoader)) return [];
    if (entry.kind === 'arcade') {
      const pressure = entry.tags.includes('timed') ? 'timed' : entry.tags.includes('untimed') ? 'untimed' : undefined;
      const progress = entry.tags.includes('local records') ? 'local-records' : entry.tags.includes('single session') ? 'single-session' : undefined;
      if (!pressure || !progress || (pressure === 'timed' && !countdownMinutes[entry.slug])) throw new Error(`Missing verified picker metadata: ${entry.slug}`);
      return [{
        slug: entry.slug, title: entry.title, summary: entry.summary, href: getContentPath(entry), section: 'arcade' as const,
        category: categoryLabel(entry.category), genres: groupedTags(entry.tags).find(group => group.label === 'Genres & topics')?.tags ?? [],
        roundMinutes: countdownMinutes[entry.slug] ?? null,
        players: arcadePlayMode(entry) === 'Single Player' ? 'solo' as const : 'pass-and-play' as const,
        pressure, progress, inputs: ['keyboard', 'pointer', 'touch'] as const, keyboardComplete: true,
      }];
    }
    const facts = experienceFacts[entry.slug as keyof typeof experienceFacts];
    return [{ slug: entry.slug, title: entry.title, summary: entry.summary, href: getContentPath(entry), section: 'experiences' as const,
      category: entry.category, genres: facts.genres, roundMinutes: null, players: 'solo' as const, pressure: 'untimed' as const,
      progress: facts.progress, inputs: ['pointer', 'touch'] as const, keyboardComplete: false }];
  });
}
export function durationLabel(game: ToolGameFact): string {
  return game.roundMinutes === null ? 'Open-ended; no finish-time estimate' : `${game.roundMinutes * 60}-second countdown (may end early)`;
}
export interface GameFilters { minutes?: string; players?: string; pace?: string; input?: string; genre?: string; progress?: string }
export function matchesGame(game: ToolGameFact, filters: GameFilters): boolean {
  if (filters.minutes && filters.minutes !== 'any' && (game.roundMinutes === null || game.roundMinutes > Number(filters.minutes))) return false;
  if (filters.players && filters.players !== 'any' && game.players !== filters.players) return false;
  if (filters.pace && filters.pace !== 'any' && game.pressure !== filters.pace) return false;
  if (filters.input && filters.input !== 'any' && !game.inputs.includes(filters.input as 'keyboard' | 'pointer' | 'touch')) return false;
  if (filters.genre && filters.genre !== 'any' && !game.genres.includes(filters.genre)) return false;
  if (filters.progress && filters.progress !== 'any' && game.progress !== filters.progress) return false;
  return true;
}
