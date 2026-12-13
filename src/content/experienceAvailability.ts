import type { ExperienceItem } from './schemas';
export const EXPERIENCE_AVAILABILITY = [
  { id: 'play', label: 'Play Here' },
  { id: 'android', label: 'Android App' },
  { id: 'overview', label: 'Product Overview' },
] as const;
export function experienceAvailability(entry: ExperienceItem): 'play' | 'android' | 'overview' {
  return entry.presentation === 'interactive-demo' ? 'play' : entry.googlePlayUrl ? 'android' : 'overview';
}
export function availabilityLabel(entry: ExperienceItem): string {
  return EXPERIENCE_AVAILABILITY.find(option => option.id === experienceAvailability(entry))!.label;
}
