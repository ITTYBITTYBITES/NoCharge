import type { AvailablePrintableTopic } from './printableTopics';
import type { PublishedPrintableItem } from './schemas';
const descriptions: Record<string, string> = {
  E01: 'Explore quantities, place value, ordering, rounding and decimal comparisons. The sheets include concrete descriptions, worked examples where useful, and checking guides.',
  E02: 'Practice addition, subtraction, multiplication and division through focused problems, strategy comparisons and error analysis. Check your reasoning with the separate answer guides.',
  E03: 'Connect equal parts, fraction models, equivalence, operations and decimals. Work from the stated whole and use the guides to check each step.',
  E04: 'Reason about shape properties, coordinates, area, perimeter, volume and measurement units. Ruler-position tasks use stated values rather than uncalibrated printed scales.',
  E05: 'Read time descriptions, solve elapsed-time tasks, work with explicitly labeled US dollar amounts and interpret fictional datasets. Chart tasks include labels and scale reasoning.',
  E06: 'Explore English spelling patterns, word families, blends, digraphs and contextual word choices. Ask a helper to model unfamiliar words; pronunciations vary by accent.',
  E07: 'Read original short passages, notices, letters and a poem, then answer questions using text evidence. The guides distinguish direct answers from supported interpretations.',
  E08: 'Edit original sentences, check agreement and punctuation, and revise for clarity. The guides allow alternative grammatical wording where appropriate.',
  E09: 'Plan low-risk observations, record measurements and distinguish evidence from inference. Some sheets use fictional datasets; hands-on tasks include safety and limitation prompts.',
  E10: 'Plan lessons, stations, group tasks and reflections using practical writing spaces. Use group labels, avoid personal records, and adapt the prompts to your setting.',
};
export function getTeacherTopicDescription(id: string): string { return descriptions[id] ?? ''; }


export function getPrintableTopicDescription(topic: AvailablePrintableTopic): string {
  return descriptions[topic.id] ?? `Explore ${topic.name.toLowerCase()} on paper. Choose from ${topic.entries.length} ${topic.entries.length === 1 ? 'sheet' : 'sheets'}, including ${topic.entries[0].title}.`;
}
/** Listing copy only. Full readiness, safety and task directions remain on each sheet. */
export function printableActivityPreview(entry: PublishedPrintableItem): string {
  let text = entry.summary
    .replace(/^Suggested US grades .*?\(approximate\)\.\s*/u, '')
    .replace(/\s*Prerequisite:.*$/u, '')
    .replace(' A reusable local paper surface with no download registration or data collection.', '');
  if (text.startsWith(`${entry.title}:`) && entry.sheetData?.prompts.length) {
    text = `Try: ${entry.sheetData.prompts.slice(0, 2).join(' ')}`;
  }
  return text.length > 180 ? `${text.slice(0, 177).replace(/\s+\S*$/u, '')}…` : text;
}
