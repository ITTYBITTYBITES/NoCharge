import type { PublishedPrintableItem } from './schemas';
import { foldAsciiCase } from '../lib/localePinning';

export function filterPrintableEntries(entries: readonly PublishedPrintableItem[], query: string): readonly PublishedPrintableItem[] {
  const normalize = (value: string) => foldAsciiCase(value.normalize('NFD').replace(/\p{Diacritic}/gu, ''));
  const words = normalize(query).trim().split(/\s+/u).filter(Boolean);
  if (!words.length) return entries;
  return entries.filter(entry => {
    const text = normalize([entry.title, entry.summary, entry.category, entry.sheetType, ...entry.tags].join(' '));
    return words.every(word => text.includes(word));
  });
}
