import records from './word-ladder-batch.json';
import type { PrintableItem } from './schemas';

/** Fixed clue-supported ladders; no dictionary service or runtime generation. */
export const wordLadderBatch: readonly PrintableItem[] = records.map(record => ({
  id: `printable-${record.slug}`, slug: record.slug, title: record.title,
  status: 'published', section: 'printables', kind: 'printable', category: 'Words & Language', leafId: 'W03',
  summary: record.summary, tags: ['printable', 'word ladders', 'word puzzle', 'language'], featured: false,
  publishedAt: '2026-12-09', updatedAt: '2026-12-09',
  seo: { title: `${record.title} printable | NoCharge`, description: record.summary },
  relatedSlugs: ['printing-browser-sheets-on-letter-and-a4', 'paper-puzzles-without-a-screen'],
  sheetType: 'worksheet', paperSizes: ['letter', 'a4'], orientation: 'portrait', answerKeyAvailable: true,
  instructions: `Follow the clues in order. Each answer is a ${record.chain[0].length}-letter English word. Change exactly one letter per rung without rearranging the others. ${record.slotId === 'W03-04' ? 'Change a vowel to a vowel at every step. ' : record.slotId === 'W03-05' ? 'Change a consonant to a consonant at every step. ' : record.slotId === 'W03-11' ? 'The first change is a vowel-to-vowel bridge. ' : record.slotId === 'W03-12' ? 'The first change is a consonant-to-consonant bridge. ' : ''}Write the changed position counting from the left, then check the separate answer key.`,
  sheetData: {
    prompts: record.clues,
    activity: { type: 'form', sections: [{ heading: 'One word per rung', columns: ['Rung', 'Word', 'Changed position'], rows: record.chain.length, labels: record.chain.map((_, i) => String(i + 1)) }] },
    answers: [record.chain.join(' → '), `Changed positions (count from the left): ${record.changedPositions.join(', ')}`],
  },
}));
