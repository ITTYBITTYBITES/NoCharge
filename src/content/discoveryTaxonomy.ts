import { compareForDisplay, foldAsciiCase } from '../lib/localePinning';

// Presentation aliases only: original registry values, keywords and old category
// paths remain valid. Do not merge adjacent-but-different topics such as
// Accessibility tools and Accessible design guides, or Puzzle and Logic puzzle.
const categoryAliases: Readonly<Record<string, string>> = {
  'spatial puzzles': 'Spatial puzzle',
  'word': 'Word puzzle',
  'pass & play': 'Pass & Play strategy',
};
const tagAliases: Readonly<Record<string, string>> = {
  'level-design': 'level design', 'math-practice': 'math practice',
  'mini-sudoku': 'mini sudoku', 'reading-log': 'reading log',
  'printables': 'printable', 'puzzles': 'puzzle', 'sudoku': 'sudoku',
  'spatial reasoning': 'spatial', 'memory game': 'memory',
  'card games': 'cards', 'word game': 'word puzzle', 'words': 'word puzzle',
};
export const categoryLabel = (value: string): string => categoryAliases[foldAsciiCase(value)] ?? value;
export const tagLabel = (value: string): string => tagAliases[foldAsciiCase(value)] ?? value;
export const categoryMatches = (actual: string, selected: string): boolean => selected === 'all' || categoryLabel(actual) === categoryLabel(selected);
export const tagMatches = (tags: readonly string[], selected: string): boolean => selected === 'all' || tags.some(tag => foldAsciiCase(tagLabel(tag)) === foldAsciiCase(tagLabel(selected)));
export function uniqueLabels(values: readonly string[], label: (value: string) => string): string[] {
  const labels = new Map<string, string>();
  for (const value of values) { const display = label(value); labels.set(foldAsciiCase(display), display); }
  return [...labels.values()].sort(compareForDisplay);
}
export function categorySlug(value: string): string {
  return foldAsciiCase(value.normalize('NFD').replace(/\p{Diacritic}/gu, '')).replace(/[^a-z0-9]+/gu, '-').replace(/^-|-$/gu, '');
}
export function resolveCategory(slug: string, categories: readonly string[]): string | undefined {
  return categories.find(value => categorySlug(value) === slug || categorySlug(categoryLabel(value)) === slug);
}
export function groupedTags(tags: readonly string[]): { label: string; tags: string[] }[] {
  const groups = [
    { label: 'Genres & topics', values: new Set<string>() },
    { label: 'Players & sharing', values: new Set(['single player', 'two player', 'pass and play', 'multiplayer', 'shared', 'teams', 'group activities']) },
    { label: 'Pacing', values: new Set(['timed', 'untimed', 'quick play', 'countdown', 'timer', 'brain break']) },
    { label: 'Progress & storage', values: new Set(['local records', 'single session', 'local browser save', 'browser saves', 'browser storage', 'localStorage', 'no history', 'no preference storage']) },
    { label: 'Format & controls', values: new Set(['touch controls', 'keyboard access', 'pointer input', 'Android', 'HTML5', 'printable', 'A4', 'US Letter', 'PDF', 'screen-free', 'video']) },
  ];
  const labels = uniqueLabels(tags, tagLabel);
  return groups.map((group, index) => ({ label: group.label, tags: labels.filter(tag => {
    const match = groups.findIndex(candidate => candidate.values.has(tag));
    return index === (match < 0 ? 0 : match);
  }) })).filter(group => group.tags.length);
}
