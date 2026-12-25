export const EXPERIENCE_AVAILABILITY = [
  { id: 'play', label: 'Play Here' },
  { id: 'android', label: 'Android App' },
  { id: 'overview', label: 'Product Overview' },
] as const;
export function experienceAvailability(entry: { presentation?: string | null; googlePlayUrl?: string | null }): 'play' | 'android' | 'overview' {
  return entry.presentation === 'interactive-demo' ? 'play' : entry.googlePlayUrl ? 'android' : 'overview';
}
export function availabilityLabel(entry: { presentation?: string | null; googlePlayUrl?: string | null }): string {
  return EXPERIENCE_AVAILABILITY.find(option => option.id === experienceAvailability(entry))!.label;
}
