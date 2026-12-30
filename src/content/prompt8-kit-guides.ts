import type { GuideArticle } from './schemas';

const PUBLISHED_ON = '2026-12-30';

/**
 * Prompt 8 companion guides for the two Words & Language kits added with the
 * W02/W06/W07/W10 completion batch. Each guide is the published companion for
 * one kit in `printableKits.ts`; the kit definitions name these slugs so a
 * missing or unpublished guide fails the content registry test.
 */
export const crosswordNightGuide: GuideArticle = {
  id: 'guide-crossword-night-kit',
  slug: 'crossword-night-kit-guide',
  status: 'published',
  title: 'Mini crosswords on paper: numbering, crossings and the checking habit',
  summary: 'Run a crossword night with twenty themed mini grids: read the numbering before solving, start where you are sure, let crossing letters check every word, and keep the solution key closed until the grid earns it.',
  section: 'guides',
  kind: 'guide',
  category: 'Words & Language',
  tags: ['crossword', 'mini crossword', 'printable', 'word games', 'pencil activity'],
  featured: false,
  publishedAt: PUBLISHED_ON,
  updatedAt: PUBLISHED_ON,
  seo: {
    title: 'Crossword Night Kit Guide: Mini Grids, Numbering & Crossing Checks | NoCharge',
    description: 'Print themed mini crosswords, learn the numbering rule, start with sure clues, cross-check every answer against its crossings, and run a pairs-solving evening that ends with the compound-word finale.',
  },
  relatedSlugs: [
    'crosswords-everyday-objects-mini',
    'crosswords-garden-mini',
    'crosswords-weather-mini',
    'crosswords-transport-mini',
    'crosswords-compound-word-crossword',
    'word-workshop-night-kit-guide',
    'paper-puzzles-without-a-screen',
  ],
  sections: [
    {
      heading: 'How a mini crossword is put together',
      paragraphs: [
        'A mini crossword is a small rectangle of black and white cells, and the whole game lives in that pattern. Black cells are walls: they are never written in, and they split the white cells into runs. A run of at least two white cells, read left to right, is an Across answer; a run of at least two, read top to bottom, is a Down answer. Every white cell belongs to at least one run, which is why a solved grid has no orphans: each letter you write is doing double duty, completing one word across and confirming another word down.',
        'The small numbers are the grid\'s filing system, and they follow one strict rule worth memorising before the first clue. Reading the cells left to right and top to bottom, a cell earns the next number only when it starts an Across word (black cell or edge on its left, white on its right), a Down word (black or edge above, white below), or both. That single rule explains everything a solver sees: numbers skip black cells, the same number can open one Across and one Down clue because they share a start cell, and the number printed in parentheses after each clue tells you exactly how many letters will fit before the next wall.',
        'Length notes are kindness, not decoration. When a clue reads "Water falling from clouds (4)", the parenthetical count promises that the answer occupies four cells and no more, so a five-letter guess is wrong before it is even written. Beginners often skip the counts and then force letters into crossings that cannot agree; experienced solvers read the count as a promise the grid must keep, and use it to reject near-miss words instantly. Teach the whole group to glance at the number in parentheses before celebrating any answer.',
      ],
      links: [
        { label: 'Print the everyday-objects starter mini', path: '/printables/crosswords-everyday-objects-mini/' },
        { label: 'Print the garden mini', path: '/printables/crosswords-garden-mini/' },
        { label: 'Print the weather mini', path: '/printables/crosswords-weather-mini/' },
      ],
    },
    {
      heading: 'A solving method that survives a hard corner',
      paragraphs: [
        'Start by reading both clue lists completely, pencil resting, before writing a single letter. Reading first does two jobs: it shows you which clues you already know cold, and it warns you which corner of the grid will fight back. Most mini grids have one confident corner and one stubborn corner, and the confident corner is where solving should begin, because every sure word you place donates free letters to the stubborn corner through its crossings. Solvers who start at the top left out of politeness often waste their best thinking on the hardest clue.',
        'Write answers in capital letters, one per cell, and only where you are reasonably sure. Capitals matter more than they look: a lowercase letter squeezed later is hard to read back, and in a shared cell a smudged letter becomes a false witness against two words at once. If a clue gives you a word but a crossing disagrees, believe the crossing pattern, not your confidence. A four-letter answer whose third letter must be both I and U is simply a wrong word, however certain it felt, and the grid has just saved you from carrying that error into two answers instead of one.',
        'When a corner resists, borrow letters instead of guessing words. Look at the crossings already placed: a Down word with two letters showing and a length of four is no longer a vocabulary question but a pattern question, and saying the pattern aloud ("blank, A, blank, blank") often summons the word. Equally powerful is the reverse move nobody teaches beginners: solve the crossing word from its own clue first, even if yours is the clue you wanted, because whichever word arrives first makes the second one almost free. Two solvers working the same grid naturally do this for each other, each feeding letters the other needs.',
      ],
      links: [
        { label: 'Print the transport mini', path: '/printables/crosswords-transport-mini/' },
        { label: 'Print the animal-habitats mini', path: '/printables/crosswords-animal-habitats-mini/' },
        { label: 'Print the bookish-words mini', path: '/printables/crosswords-bookish-words-mini/' },
      ],
    },
    {
      heading: 'Checking without spoiling the rest of the evening',
      paragraphs: [
        'A mini crossword checks itself while you solve, and that is its great elegance. Every shared cell must satisfy two clues at once, so a finished grid where all crossings agree is almost certainly correct, and a grid with one disagreement has exactly one wrong word to hunt. Resist the urge to peek at the solution after the first disagreement; the disagreement itself is the hint, and it points at the pair of words sharing the offending cell. Finding the wrong word by that pointing process teaches more than any answer key, because the skill being trained is precisely the habit of cross-verification.',
        'When the grid is finished or thoroughly stuck, the answer key on the sheet page settles matters in seconds. Print a second copy of the sheet or keep the key on a separate screen if one player finished early and the group value lies in everyone reaching the same finish. Honest groups treat a peeked answer as a forfeit for that grid only, not a disgrace: the key is a teaching tool, and using it to understand a missed word — why the clue pointed there, why your word could not fit — converts a failed grid into the evening\'s best lesson. What spoils an evening is not checking; it is checking secretly and pretending otherwise.',
        'The compound-word mini deserves its own checking note, because its two long Across answers cross four short Down words, and the clues themselves teach the solving move: each long answer is named as its two parts joined, so the solver who reads the clue literally already hears the answer taking shape. Check those grids by parts rather than letters. If the top word is built from a weather part and a bow part, and the crossing Downs refuse it, the error is almost always a misread part boundary, not a wrong letter, and re-splitting the compound aloud usually fixes the grid in one breath.',
      ],
      links: [
        { label: 'Print the compound-word crossword', path: '/printables/crosswords-compound-word-crossword/' },
        { label: 'Print the kitchen mini', path: '/printables/crosswords-kitchen-mini/' },
      ],
    },
    {
      heading: 'Running a crossword night that ends well',
      paragraphs: [
        'Order is hospitality. Open with the everyday-objects mini while latecomers settle, because its kitchen-drawer vocabulary gives every player an early win and teaches the numbering rule on friendly ground. Follow with the garden mini, which has the same gentle architecture, then move through weather, kitchen and transport as confidence builds. Save the habitats mini for the middle of the evening, when solvers are warmed up enough to enjoy slightly trickier crossings, and close with the compound-word crossword, whose two long answers make a satisfying finale that the whole table can watch assembling.',
        'Pairs solving beats solo racing for groups, and the roles split naturally. One partner reads clues aloud and holds the length counts; the other writes and calls crossings. Swap roles each grid so nobody becomes the permanent pencil. This division quietly solves the classic crossword-night problem: the strongest player finishes alone while everyone else watches. Racing against a clock is optional and rarely wise; these minis reward the second look, and a table-level cheer when the last crossing agrees is worth more than a stopwatch record nobody remembers next week.',
        'Mixed ages need no separate sheets. Younger solvers take the reader\'s chair and shine at clue reading and crossing patrol, objecting loudly when a proposed letter breaks a shared cell — the grids are built so that scepticism is literally the correct move. Adults who fear they are "bad at crosswords" discover that mini grids are mostly pattern work once the first two or three words are down. End the evening with the compound finale played as a whole-table effort, one voice calling parts, everyone checking crossings, and the last letter landing to genuine applause. That shared finish is the point of printing twenty of these in the first place.',
      ],
      links: [
        { label: 'Print the mixed-vocabulary mini', path: '/printables/crosswords-mixed-general-vocabulary-crossword/' },
        { label: 'Print the opposites crossword', path: '/printables/crosswords-opposites-crossword/' },
        { label: 'Print the synonym-clue crossword', path: '/printables/crosswords-synonym-clue-crossword/' },
      ],
    },
  ],
  faq: [
    {
      question: 'Should solvers use pencil or pen for these minis?',
      answer: 'Pencil, every time. Mini grids invite second thoughts, and a crossed-out letter in pencil still allows the cell to be read correctly by the next crossing. Pen turns one wrong guess into a permanent disagreement between two words, and most players then force the second word to match the error instead of fixing the first.',
    },
    {
      question: 'What if my answer will not fit the crossings?',
      answer: 'Trust the grid. If two crossings refuse your word, the word is wrong even when the clue seems to fit it perfectly — another meaning of the clue usually produces a word that agrees with every crossing. Read the clue again after looking at the letters the crossings demand; the intended meaning almost always becomes obvious once the pattern is visible.',
    },
    {
      question: 'How do I check a grid without spoiling it for everyone else?',
      answer: 'Print the sheet twice, or open the answer key on one phone held by the group\'s designated checker. Agree before solving starts that a peek costs that grid for that player, and afterwards explain the missed word aloud so the peek becomes a lesson instead of an advantage.',
    },
    {
      question: 'Does paper size change the crossword?',
      answer: 'No. Every sheet offers both US Letter and A4, and the grid itself is identical; only the margins around it change. Choose whichever your printer handles most reliably, and print the compound-word finale on the larger, clearer copy if your group includes anyone who finds small print tiring.',
    },
  ],
};

export const wordWorkshopNightGuide: GuideArticle = {
  id: 'guide-word-workshop-night-kit',
  slug: 'word-workshop-night-kit-guide',
  status: 'published',
  title: 'A word workshop evening: sorting words, stretching scenes and answering a text',
  summary: 'Spend an evening inside single words: sort them into categories and defend the exceptions, weigh synonyms on a strength scale, stretch a kindness and an action opening into scenes, then answer a text of your choosing with evidence.',
  section: 'guides',
  kind: 'guide',
  category: 'Words & Language',
  tags: ['vocabulary', 'creative writing', 'reading response', 'printable', 'word games'],
  featured: false,
  publishedAt: PUBLISHED_ON,
  updatedAt: PUBLISHED_ON,
  seo: {
    title: 'Word Workshop Night Kit Guide: Word Sorting, Scenes & Reading Responses | NoCharge',
    description: 'Sort words and defend exceptions, weigh synonym strength, map multiple meanings, draft a kindness scene and an action opening, then answer a chosen text with page-level evidence.',
  },
  relatedSlugs: [
    'vocabulary-builders-synonym-strength-scale',
    'vocabulary-builders-antonym-pairs-in-context',
    'vocabulary-builders-category-and-exception-sort',
    'vocabulary-builders-multiple-meaning-word-map',
    'creative-writing-a-small-kindness-changes-a-day',
    'creative-writing-open-a-story-with-an-action',
    'reading-response-character-choice-and-consequence',
    'reading-response-compare-two-texts',
  ],
  sections: [
    {
      heading: 'Sorting words is arguing with reasons',
      paragraphs: [
        'The evening opens with a deceptively simple act: putting words into groups. The category-and-exception sheet hands out nine everyday words and asks for three groups of three, each with a rule written in plain language. Fruit and tools emerge quickly, but the sheet is really training the sentence that follows the sort — "these belong together because..." A group without a because is just a pile, and the workshop habit is to prize the because over the grouping. When a player proposes fasteners instead of tools as one category, the room learns that both answers can be right when the rule is stated cleanly, which is the single most useful idea vocabulary study owns.',
        'Exceptions do the heavy lifting next. Add a tomato to the fruit pile and the room must confront the fact that botanical categories and kitchen categories are different human agreements, both defensible, neither absolute. That small argument is the whole subject in miniature: words are sorted by people for purposes, and a good sorter can say which purpose a sort serves. Players who reach this sheet confident that every word has one true home leave it with a better, more honest instinct — ask what the grouping is for before defending where a word sits.',
        'The synonym strength scale that opens the kit trains the companion instinct. Order quiet, loud and deafening from mildest to strongest and everyone agrees; then order annoyed, angry and furious, and the room discovers that strength is contextual, because an annoyed delay and a furious betrayal live in different sentences. The sheet insists on a situation for each step, and that insistence is the teaching: a stronger word is not a better word, it is a more committed one, and committing beyond the facts makes writing sound dishonest. Players who internalise the scale start hearing exaggeration in their own drafts before anyone else can point at it.',
      ],
      links: [
        { label: 'Print the synonym strength scale', path: '/printables/vocabulary-builders-synonym-strength-scale/' },
        { label: 'Print the category and exception sort', path: '/printables/vocabulary-builders-category-and-exception-sort/' },
        { label: 'Print antonym pairs in context', path: '/printables/vocabulary-builders-antonym-pairs-in-context/' },
      ],
    },
    {
      heading: 'One spelling, several meanings',
      paragraphs: [
        'After sorting, the workshop turns a single word over in its hands. The multiple-meaning word map takes hard-working words like bank, bat and light and asks the precise question that unlocks them: in this sentence, which meaning is awake, and what clue woke it? Players learn to underline the surrounding words — cheque and lunch for the money bank, river for the sloping one — because context is not decoration around a word but evidence about it. The habit transfers immediately to every book the group will ever open: mystery words stop being walls and become small puzzles with the solution printed nearby.',
        'Antonyms play a supporting role here that deserves deliberate attention. Replacing empty with full, or wide with narrow, seems trivial until the sheet asks for the sentence to still make sense after the swap, which forces attention to which shade of a word is in use. Wide has more than one opposite depending on whether it describes a path, a smile or a margin, and choosing the fitting opposite is the same skill as choosing the fitting meaning, practised from the other direction. The guide answers model this openly, naming acceptable alternatives, because in real reading both directions of the swap are everyday work.',
        'A useful workshop ritual grows out of these two sheets: the one-word relay. Someone names a word with at least two lives — run, charge, wave, spring — and the next player must use the other meaning in a sentence before the evening moves on. Ten minutes of relay after the formal sheets quietly builds the map the formal sheet taught, and nobody experiences it as study. Keep a running list on the margin of the multiple-meaning map; by the end of the evening most groups have a dozen mapped words and a shared joke about the riverbank that will never again be mistaken for a savings account.',
      ],
      links: [
        { label: 'Print the multiple-meaning word map', path: '/printables/vocabulary-builders-multiple-meaning-word-map/' },
        { label: 'Print the personal unfamiliar-word journal sheet', path: '/printables/vocabulary-builders-personal-unfamiliar-word-journal/' },
      ],
    },
    {
      heading: 'From word play to a written scene',
      paragraphs: [
        'Vocabulary work earns its keep when it changes what a player can write, so the workshop\'s middle act turns sorted, weighed and mapped words loose in two short scenes. The kindness sheet asks for something small and believable — a held gate, a shared umbrella, a remembered name — and then tracks how that one act bends the rest of a character\'s day. Precision matters here in the way the synonym scale taught: a kindness described with the right-sized verb lands, while a grandiose rescue in a scene about Tuesdays feels false. The plan boxes force the before-and-after to be named before drafting, so the scene\'s ripple is designed rather than hoped for.',
        'The action-opening sheet makes the opposite demand: no preamble at all. Open in the middle of the doing, verb first, names withheld for three lines, and let one sharp unanswered question pull the reader forward. Players who have just spent an hour weighing words discover that opening with action is also a vocabulary decision — the first verb chosen sets the story\'s temperature, and "she hurried" promises a different book from "she fled". Drafting the opening twice and keeping the sharper question teaches revision as selection rather than correction, which is a kinder and more accurate picture of how writing actually improves.',
        'Pair the two scenes deliberately. Read the kindness scene aloud, then the action opening, and ask the room which player\'s word choices did the most work in each. The answers vary so entertainingly that the discussion usually outlasts the exercise, and that is the point: the kit\'s vocabulary sheets were never really about sorting tests. They were rehearsals for attention, and attention is what a writer spends. Groups that finish here often borrow the remark that recurs all evening — say which meaning, which strength, which scale — and start applying it to each other\'s sentences without being asked.',
      ],
      links: [
        { label: 'Print a small kindness changes a day', path: '/printables/creative-writing-a-small-kindness-changes-a-day/' },
        { label: 'Print open a story with an action', path: '/printables/creative-writing-open-a-story-with-an-action/' },
        { label: 'Print dialogue without naming feelings', path: '/printables/creative-writing-dialogue-without-naming-feelings/' },
      ],
    },
    {
      heading: 'Answering a text you chose yourself',
      paragraphs: [
        'The evening closes by turning the workshop\'s habits outward onto a real text each player brings or borrows: a novel chapter, a short story, an article, a poem. The character choice and consequence organizer asks for one decision that changes things, the evidence for it by page or chapter, and the ripples that follow — exactly the because-sentences the sorting sheets practised, now paid for with quotations. Requiring the page number is not pedantry; it is what separates an opinion about a book from a response to it, and players feel the difference in their own writing within minutes.',
        'The compare-two-texts organizer stretches the same discipline across two pieces of writing on one topic, asking where they agree, where their tones diverge, and which single piece of evidence decides which text earns more trust. Groups are usually startled by how much of the evening\'s vocabulary work was secretly training for this: register, precision, collocation and strength of claim are the very tools that tell a careful article from a pushy one. A headline overselling a cautious text becomes visible to eyes that have spent the night weighing words, and reading the news the next morning is never quite the same again.',
        'End the workshop by returning to the journal habit the wider vocabulary family teaches: one unfamiliar word, honestly logged, guess first and dictionary second. It costs four minutes and converts the evening from an event into a practice. The kit\'s eight sheets were chosen to leave each player holding three things — a sorted handful of words with reasons attached, a scene drafted from a small kindness or a cold open, and one page of evidence about a text they chose themselves. Print the kit again next week and the habits, rather than the answers, are what everyone comes back for.',
      ],
      links: [
        { label: 'Print character choice and consequence', path: '/printables/reading-response-character-choice-and-consequence/' },
        { label: 'Print compare two texts', path: '/printables/reading-response-compare-two-texts/' },
        { label: 'Print the crossword night guide', path: '/guides/crossword-night-kit-guide/' },
      ],
    },
  ],
  faq: [
    {
      question: 'Can mixed ages share one workshop evening?',
      answer: 'Yes, and it usually works well. The vocabulary sheets reward reasoning over speed, the writing scenes accept any length that carries the idea, and the reading organizers ask only for evidence a player actually found. Younger players often lead on synonym scales and category arguments, while older players contribute the longer evidence trails.',
    },
    {
      question: 'Do the vocabulary sheets have answer keys?',
      answer: 'They carry review guides rather than single-answer keys. Each guide gives a defensible answer with its reasoning and names the alternatives that also earn credit when justified — a tomato sorted by cooking logic, for instance. The guides are meant to be read after trying, and argued with where a group can defend its own answer.',
    },
    {
      question: 'How long does the full kit take?',
      answer: 'Plan ninety minutes to two hours with talk breaks, or split it across two evenings: vocabulary sorting and meaning maps first, writing scenes and reading organizers second. Every sheet also works alone, so a single sheet makes a complete half-hour session when time is short.',
    },
    {
      question: 'What if nobody is in the middle of a book right now?',
      answer: 'Any short text works: a magazine article, a poem, a chapter read aloud together, or the opening pages of something new. The organizers only ask for a choice, a consequence and page-level evidence, all of which a single short piece can supply. Print the compare-two-texts sheet and bring two brief pieces instead.',
    },
  ],
};
