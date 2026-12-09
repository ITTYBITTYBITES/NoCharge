import { getPublishedBySection } from './registry';
import { compareForDisplay, foldAsciiCase } from '../lib/localePinning';

const descriptions: Record<string, string> = {
  Writing: 'Count and review text for articles, assignments, and drafts.',
  'Developer utilities': 'Inspect and format structured data in the browser.',
  Accessibility: 'Explore contrast, focus, motion, zoom, and touch targets in interfaces.',
  'Game discovery': 'Find games and plan a break or play session.',
  Discovery: 'Choose an activity when you need a fresh idea.',
  Audio: 'Make ambient sound and explore browser audio.',
  'Privacy & storage': 'Inspect browser storage and understand local data.',
  'Puzzle math': 'Work through the numbers behind puzzles and word games.',
  'Rules reference': 'Compare rules and choices before playing.',
  'Puzzle helper': 'Explore puzzle clues and practice solving.',
  Learning: 'Use interactive helpers to explore concepts and practice.'
};

export function toolCategoryId(category: string): string {
  return `tools-category-${foldAsciiCase(category).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}

export function getToolGroups() {
  const tools = getPublishedBySection('tools');
  return [...new Set(tools.map((tool) => tool.category))].sort(compareForDisplay).map((category) => {
    const entries = tools.filter((tool) => tool.category === category).sort((a, b) => compareForDisplay(a.title, b.title));
    return { category, id: toolCategoryId(category), description: descriptions[category] ?? `Explore ${foldAsciiCase(category)} with interactive browser tools.`, entries };
  });
}

export const toolHubFaq = [
  { question: 'Where can I find free ad-free interactive tools to embed on a blog or classroom site?', answer: 'Browse the NoCharge tools directory by category, open a tool, and copy the iframe code from its Embed this tool section. The embedded view is free and ad-free.' },
  { question: 'Do embedded NoCharge tools show ads or track visitors?', answer: 'Embedded tool views show no ads. Tool inputs are processed in the browser, but NoCharge analytics may run if the visitor has previously consented; the host site may also use its own analytics. See the privacy policy for details.' },
  { question: 'How do I embed a NoCharge tool in WordPress or Google Sites?', answer: 'Copy the iframe snippet on the tool page. Paste it into a WordPress Custom HTML block, or in Google Sites choose Insert, Embed, and paste the code. Preview and adjust the height before publishing.' },
];
