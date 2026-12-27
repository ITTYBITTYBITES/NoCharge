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
  A10: 'Plan a playable level on paper: a beat chart and one-page design document first, then top-down and isometric grids, encounter arenas, puzzle chains, and playtest logs. Work through the four phases in order.',
  E10: 'Plan lessons, stations, group tasks and reflections using practical writing spaces. Use group labels, avoid personal records, and adapt the prompts to your setting.',
};
export function getTeacherTopicDescription(id: string): string { return descriptions[id] ?? ''; }


export function getPrintableTopicDescription(topic: AvailablePrintableTopic): string {
  return descriptions[topic.id] ?? `Explore ${topic.name.toLowerCase()} on paper. Choose from ${topic.entries.length} ${topic.entries.length === 1 ? 'sheet' : 'sheets'}, including ${topic.entries[0].title}.`;
}
/**
 * The reader-facing summary the sheet page itself prints under the title.
 * Card previews derive from this exact string, so a listing can never quote copy
 * the sheet does not contain.
 */
export function printableSheetLead(entry: PublishedPrintableItem): string {
  return entry.summary;
}

/** Longest listing excerpt. Keep it in sync with the card's 180-character budget. */
export const PRINTABLE_PREVIEW_LIMIT = 180;

const sentenceCase = (value: string) => (/^[a-z]/u.test(value) ? value[0]!.toUpperCase() + value.slice(1) : value);

/**
 * Listing copy only: a word-boundary prefix of {@link printableSheetLead}.
 *
 * It used to swap title-prefixed summaries for `Try: <prompts>`, strip grade and
 * prerequisite clauses, and drop the reusable-surface sentence, which is why
 * category cards quoted sentences the sheet page never showed. Now the only
 * transforms are presentational: the sheet title is dropped from the copy that
 * sits directly under the card's own `<h3>`, the remaining sentence gets its
 * first letter capitalized, and the excerpt ends on a word boundary. Every
 * character that survives is a contiguous run of the sheet's own lead.
 */
export function printableActivityPreview(entry: PublishedPrintableItem): string {
  const lead = printableSheetLead(entry);
  const titlePrefix = `${entry.title}: `;
  const copy = lead.startsWith(titlePrefix) ? sentenceCase(lead.slice(titlePrefix.length)) : lead;
  if (copy.length <= PRINTABLE_PREVIEW_LIMIT) return copy;
  const clipped = copy.slice(0, PRINTABLE_PREVIEW_LIMIT - 1);
  const boundary = clipped.lastIndexOf(' ');
  return `${(boundary > 40 ? clipped.slice(0, boundary) : clipped).replace(/[,;:.\-–—]$/u, '')}…`;
}
