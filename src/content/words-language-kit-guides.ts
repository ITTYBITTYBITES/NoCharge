import type { GuideArticle } from './schemas';

const PUBLISHED_ON = '2026-12-30';

/**
 * Prompt 7 companion guides for the two Words & Language kits added with the
 * W03-W05-W09 completion batch. Each guide is the published companion for one
 * kit in `printableKits.ts`; the kit definitions name these slugs so a missing
 * or unpublished guide fails the content registry test.
 */
export const wordLadderNightGuide: GuideArticle = {
  id: 'guide-word-ladder-night-kit',
  slug: 'word-ladder-night-kit-guide',
  status: 'published',
  title: 'Word ladders and scrambles on paper: climbing, checking and letter discipline',
  summary: 'Run a word-ladder night with printed chains from three letters to five, missing-middle climbs, clue-supported rungs and repair sheets, then keep everyone honest with the anagram letter check.',
  section: 'guides',
  kind: 'guide',
  category: 'Words & Language',
  tags: ['word ladder', 'word scramble', 'anagram', 'printable', 'word games'],
  featured: false,
  publishedAt: PUBLISHED_ON,
  updatedAt: PUBLISHED_ON,
  seo: {
    title: 'Word Ladder Night Kit Guide: Ladders, Scrambles & Letter Checks | NoCharge',
    description: 'Print word ladders from three to five letters, climb missing-middle and clue-supported chains, repair broken ladders and letter-count errors, and verify every scramble with a letter check.',
  },
  relatedSlugs: [
    'word-ladders-three-letter-two-step-chain',
    'word-ladders-four-letter-missing-middle-chain',
    'word-ladders-five-letter-four-step-chain',
    'word-ladders-compare-two-valid-ladders',
    'anagrams-weather-word-scrambles',
    'anagrams-repair-a-letter-count-error',
    'cryptogram-night-kit-guide',
    'paper-puzzles-without-a-screen',
  ],
  sections: [
    {
      heading: 'Climb a word ladder one letter at a time',
      paragraphs: [
        'A word ladder is a chain of ordinary English words where each rung differs from the rung above by exactly one letter, with every other letter unchanged and kept in the same position. The printed start word sits at the top and the finish word at the bottom, and the solver fills the rungs between them, one careful change at a time. Because only a single letter may move at each step, most of the answer is already sitting on the page: if the rung above reads COLD and the clue below describes a thick rope, the solver is really choosing which one letter can change to make CORD while the other three letters stand still.',
        'Recording the changed position is what turns a lucky guess into a checkable climb. Count positions from the left, so in CORD to WORD the changed letter is position one, in WORD to WARD it is position two, and in WARD to COLD it is position three. A finished ladder whose positions column reads 3, 1, 2 can be verified at a glance by anyone holding the sheet, and a step that secretly changed two letters shows up immediately because only one position can be written down. Encourage players to write the position before they commit to the word, since choosing the position first narrows the search to words that fit the fixed letters around it.',
        'Start and finish words set the difficulty before anyone writes a letter. Two words that differ in four positions cannot be joined in fewer than four steps, because each step can repair only one position, and many four-step ladders need exactly that minimum with every single change aimed at the target. Shorter jumps such as CRANE to IRATE work in two steps because the words differ in only two positions. Reading the start and finish side by side and counting the differing positions tells an experienced solver the true length of the climb before the first rung is attempted, which is a fine habit to teach on the first sheet of the evening.',
      ],
      links: [
        { label: 'Print the four-letter missing-middle ladder', path: '/printables/word-ladders-four-letter-missing-middle-chain/' },
        { label: 'Print the five-letter four-step ladder', path: '/printables/word-ladders-five-letter-four-step-chain/' },
        { label: 'Print the three-letter two-step starter', path: '/printables/word-ladders-three-letter-two-step-chain/' },
      ],
    },
    {
      heading: 'Choose the right ladder for the player in front of you',
      paragraphs: [
        'Word length is the gentlest difficulty dial you own. Three-letter ladders suit younger solvers and nervous beginners because the whole word fits in working memory and every neighbour is easy to picture, while four-letter chains add a missing-middle rung or two and reward solvers who can picture the word before writing it. Five-letter ladders are a different game entirely: the solver must hold a longer fixed skeleton in mind and search a much larger neighbourhood of possible words, and a four-step five-letter climb is a genuine evening’s entertainment rather than a warm-up.',
        'Clues change the flavour without changing the rules. A missing-middle sheet hides two rungs behind meaning clues, so the solver works forwards from the start and backwards from the finish until the two halves of the chain meet. A clue-supported sheet prints a clue for every rung, which makes it ideal for mixed groups, because a stronger player can ignore the clues and climb by letters alone while a younger player leans on the meanings and still completes the same chain. Both styles end at the same discipline: every step one letter, every rung a real word.',
        'Two sheets on this page deliberately break the single-answer habit. The compare-two-ladders sheet climbs from WARM to COLD twice, once through WARD and once through WORM, proving that a ladder can have more than one honest route when the middle rungs differ. The repair sheet prints a ladder with one illegal step hidden inside it, where two letters change at once, and asks the solver to catch the fault and rebuild the finish. Players who have only ever completed tidy ladders find the repair sheet bracing, because checking each step carefully matters more than reaching the bottom quickly.',
      ],
      links: [
        { label: 'Print the five-letter clue-supported ladder', path: '/printables/word-ladders-five-letter-clue-supported-chain/' },
        { label: 'Print the compare-two-valid-ladders sheet', path: '/printables/word-ladders-compare-two-valid-ladders/' },
        { label: 'Print the repair-an-invalid-ladder sheet', path: '/printables/word-ladders-repair-an-invalid-ladder/' },
      ],
    },
    {
      heading: 'Run the evening: pacing, hints and fair scoring',
      paragraphs: [
        'A ladder night works best in ascending order. Open with a short three-letter climb while everyone settles, move through the four-letter missing-middle chain, and only then offer the five-letter sheets, saving the build-your-own page for whoever finishes early and wants a harder problem. Players who finish a sheet quickly can be handed the repair or compare sheet rather than a second copy of the same climb, which keeps the table busy without anyone feeling rushed. Print one sheet per player per round, because a ladder solved by committee teaches nobody’s eye to catch a two-letter change.',
        'Hints need a price, or the strong players will spend them carelessly and the quiet players will never ask. A fair house rule is one point off the round score per hint, with a hint defined as being told one rung word outright. A softer option suits younger groups: the first hint is free, extra hints cost a minute of waiting while the rest of the table catches up. Announce the rule before the first sheet is handed out, because a hint policy invented mid-round always seems to favour whoever asked loudest.',
        'Scoring by rungs keeps finished sheets comparable. Award points for each correct rung written in, deduct for any step that changes more than one letter, and require the changed-position column to be filled for credit, since a word reached by accident is not really reached. The printout answer keys use exactly this discipline, listing the chain and the changed positions together, so a host checking sheets at the table can mark a ladder in under a minute. Keep the keys face down until every player in the round has finished or asked for a hint.',
      ],
      links: [
        { label: 'Print the build-and-verify-your-own ladder sheet', path: '/printables/word-ladders-build-and-verify-a-word-ladder/' },
        { label: 'Print the five-letter two-step ladder', path: '/printables/word-ladders-five-letter-two-step-chain/' },
        { label: 'Print the five-letter three-step ladder', path: '/printables/word-ladders-five-letter-three-step-chain/' },
      ],
    },
    {
      heading: 'From ladders to scrambles: the letter check habit',
      paragraphs: [
        'Scrambles look like ladders’ cousins and reward the same patience. The whole game is rearranging a fixed set of letters into a word that uses every letter exactly once, so the professional habit is the letter check: cross off each letter on the scramble as you place it into your answer, and never trust a word until the crossings-out match. The themed scramble sheets on this site carry a letter-check column for exactly this reason, and the habit matters most on the long words, where a repeated letter can slip in unnoticed while the answer still looks plausible.',
        'Two repair sheets turn the letter check into the puzzle itself. In the extra-letter sheet every printed word carries one letter too many, and removing the right letter leaves a common word, so the solver hunts for the single deletion that works. In the letter-count repair sheet, two of the eight scrambles contain a letter that does not belong to the clue word at all, and the solver must catch the substitution, name the wrong letter, and write a corrected scramble. These sheets are the fastest way to teach a group that an anagram is a multiset equation, not a vibe.',
        'The evening can end with players on the other side of the puzzle. The make-your-own scramble sheet asks each player to choose a word, scramble it fairly so the result is not accidentally the word itself, and write a clue a partner can solve from. Pairs then swap sheets, solve each other’s scrambles, and check the letters against the original word. A player who has built a fair scramble once never again accuses a printed scramble of being unfair, because they have felt how easily a careless shuffle repeats a letter or quietly drops one.',
      ],
      steps: [
        'Warm up with a three-letter ladder, then climb four-letter and five-letter chains in ascending order.',
        'Record the changed position for every ladder step, counting from the left, before checking the answer key.',
        'Use the letter check on every scramble: cross off each printed letter exactly once as the answer is written.',
        'Finish with a repair sheet or a make-your-own scramble swapped with a partner.',
      ],
      links: [
        { label: 'Print the weather word scrambles', path: '/printables/anagrams-weather-word-scrambles/' },
        { label: 'Print the repair-a-letter-count-error sheet', path: '/printables/anagrams-repair-a-letter-count-error/' },
        { label: 'Print the make-your-own scramble sheet', path: '/printables/anagrams-make-your-own-clue-supported-scramble/' },
      ],
    },
  ],
  faq: [
    {
      question: 'What is the shortest possible word ladder between two words?',
      answer: 'The minimum number of steps equals the number of positions where the start and finish words differ, because each step can change only one position. COLD to WARD differs in three positions and takes three steps; CRANE to IRATE differs in two and takes two. Many real ladders need more than the minimum when no common word fills the direct route.',
    },
    {
      question: 'Can a word ladder have two different correct answers?',
      answer: 'Yes. From WARM to COLD, one valid route passes through WARD and another through WORM, and both share WORD and CORD afterwards. Any chain where every rung is a common word and every step changes exactly one letter is correct, which is why the compare sheet asks which middle word helped more rather than which route is right.',
    },
    {
      question: 'How do I check that a scramble answer uses the right letters?',
      answer: 'Use the letter check: write your answer, then cross off each letter of the printed scramble exactly once as it appears in your word. If a letter remains uncrossed, or you needed a letter the scramble does not contain, the answer is wrong even if it looks similar. The repair sheets train exactly this check by hiding wrong letters inside plausible scrambles.',
    },
    {
      question: 'Which sheets suit a mixed-age group best?',
      answer: 'Start with a three-letter ladder and the four-letter clue-supported scrambles, then let stronger players move to five-letter ladders and seven-letter scrambles while younger players stay on themed scrambles with clues. The clue-supported ladders work for everyone because the clues can be ignored by confident climbers and leaned on by beginners.',
    },
  ],
};

export const cryptogramNightGuide: GuideArticle = {
  id: 'guide-cryptogram-night-kit',
  slug: 'cryptogram-night-kit-guide',
  status: 'published',
  title: 'Cryptograms and conversation games on paper: shifts, symbols and talking games',
  summary: 'Decode Caesar shifts with wraparound, mirror ciphers, number codes and symbol substitution with full and partial keys, then close the night with conversation games that need no answer key at all.',
  section: 'guides',
  kind: 'guide',
  category: 'Words & Language',
  tags: ['cryptogram', 'cipher', 'caesar cipher', 'conversation game', 'printable'],
  featured: false,
  publishedAt: PUBLISHED_ON,
  updatedAt: PUBLISHED_ON,
  seo: {
    title: 'Cryptogram Night Kit Guide: Caesar, Substitution Ciphers & Talking Games | NoCharge',
    description: 'Print Caesar ciphers from shift one to a wraparound exercise, reverse-alphabet and number-to-letter codes, symbol substitution with full and partial keys, plus paper conversation games.',
  },
  relatedSlugs: [
    'caesar-cipher-cryptogram',
    'cryptograms-caesar-shift-one-introduction',
    'cryptograms-caesar-wraparound-letters',
    'cryptograms-symbol-substitution-with-full-key',
    'cryptograms-symbol-substitution-with-partial-key',
    'language-games-tell-a-story-one-line-each',
    'language-games-summarize-in-ten-words',
    'word-ladder-night-kit-guide',
  ],
  sections: [
    {
      heading: 'Caesar ciphers: one shift rule, four depths',
      paragraphs: [
        'A Caesar cipher slides every letter of a plain message a fixed number of places along the alphabet, wrapping from Z back to A when the slide runs off the end. Decoding is the same slide in reverse, so the entire skill is knowing the size of the step and applying it patiently, letter by letter, without skipping. The sheets in this kit climb the step size gradually: a one-place shift for a first taste, then two, then four, and finally five places, where even a short message starts to look properly foreign.',
        'The most common beginner mistake is inconsistent shifting, where early letters slide correctly and tired eyes start guessing whole words instead of finishing the arithmetic. Decoding one word fully before touching the next prevents that drift, and the small decoding table printed on each sheet exists so the solver writes the plain word only after every letter has been slid. If a decoded word is almost English but not quite, the likeliest cause is a single miscounted letter, so recheck the slide count on the first letter rather than rewriting the whole word from hope.',
        'Wraparound deserves its own sheet because it surprises everyone the first time. In a three-place Caesar code the plain letter X becomes A, Y becomes B and Z becomes C, so the coded alphabet appears to start over mid-message and letters near the beginning of the code secretly belong to the end of the alphabet. Solvers who forget the wrap stall on exactly the words containing X, Y or Z. The wraparound sheet prints the rule in its hint, and after one successful crossing most players start checking for wrapped letters before they decode anything else.',
      ],
      links: [
        { label: 'Print the Caesar shift-one introduction', path: '/printables/cryptograms-caesar-shift-one-introduction/' },
        { label: 'Print the Caesar wraparound exercise', path: '/printables/cryptograms-caesar-wraparound-letters/' },
        { label: 'Print the original Caesar cryptogram', path: '/printables/caesar-cipher-cryptogram/' },
      ],
    },
    {
      heading: 'Reverse alphabets and number codes',
      paragraphs: [
        'The reverse-alphabet cipher, often called Atbash, replaces each letter with its mirror at the opposite end of the alphabet: A swaps with Z, B with Y, C with X, and the two middle letters M and N swap with each other. There is no step size to discover, because encoding and decoding are the identical operation, which makes it a satisfying second cipher after Caesar. A helpful physical picture is folding the alphabet strip in half so the matching letters touch, and solvers who visualise the fold decode long proverbs without losing their place.',
        'Number-to-letter codes replace the alphabet strip with a counting strip: A is 1, B is 2, and so on up to Z at 26. Hyphens group the numbers into words and spaces separate them, so the decoder reads each group separately, converting number by number. The gentle version codes a short meeting plan, while the harder sheet uses two-digit numbers in the twenties, where careful solvers slow down because 18 and 81 instincts collide. Writing the full strip A=1 to Z=26 in the margin first is not cheating; it is what the hint line is for, and it prevents the classic error of reading 21 as U when the message needed it to be part of a different group.',
        'Both of these ciphers reward a frequency instinct. English text uses E more than any other letter, then T, A, O and I, so a single-letter word in a number code is almost certainly A or I, and a two-letter word is likely AT, TO, IN or ON. The sheets keep messages short enough that pattern spotting is a bonus rather than a necessity, but players who notice the patterns finish noticeably faster, and the follow-up sheets with longer grouped messages are designed to reward exactly that growth.',
      ],
      links: [
        { label: 'Print the reverse-alphabet introduction', path: '/printables/cryptograms-reverse-alphabet-introduction/' },
        { label: 'Print the number-to-letter grouped message', path: '/printables/cryptograms-number-to-letter-grouped-message/' },
        { label: 'Print the number-to-letter introduction', path: '/printables/cryptograms-number-to-letter-code-introduction/' },
      ],
    },
    {
      heading: 'Symbol substitution: full keys, partial keys and deduction',
      paragraphs: [
        'In a symbol substitution cipher each letter of the alphabet owns a private symbol, and the same symbol always stands for the same letter everywhere it appears. The full-key sheet prints the complete mapping for every symbol the message uses, turning decoding into careful matching: find the symbol in the key, read across to its letter, and build the word letter by letter in the table. It looks mechanical, and that is the point on a first encounter, because the player is learning to trust the key instead of guessing from the shapes of words.',
        'The partial-key sheet removes the training wheels. Only the first word’s letters are keyed, and the remaining symbols must be deduced from repeating patterns inside the message itself. A symbol that appears twice in one word suggests a doubled letter. A three-letter word with a known middle letter narrows to a handful of English possibilities. Every deduction is certain once made, because the substitution is bijective: two different symbols can never stand for the same letter, and one symbol can never stand for two letters, so the solver can eliminate letters from the alphabet pool as confidently as a sudoku player eliminating digits from a house.',
        'Hosts can extend a substitution night without printing anything new. Ask players to write their own short message, invent a symbol key, and swap messages with a partner who receives only a partial key of the host’s choosing. The receiving player then decodes from patterns, and both players check the result against the full key at the end. Making a fair partial key is itself a gentle puzzle, because giving away too many fixed letters makes the message trivial while giving away too few can leave a genuinely ambiguous symbol, and discovering that boundary is the real lesson of the game.',
      ],
      links: [
        { label: 'Print the symbol substitution sheet with a full key', path: '/printables/cryptograms-symbol-substitution-with-full-key/' },
        { label: 'Print the symbol substitution sheet with a partial key', path: '/printables/cryptograms-symbol-substitution-with-partial-key/' },
        { label: 'Print the reverse-alphabet proverb', path: '/printables/cryptograms-reverse-alphabet-short-proverb-original/' },
      ],
    },
    {
      heading: 'Conversation games to close the night',
      paragraphs: [
        'After an hour of decoding, the best closer is a game with no single right answer. The conversation sheets in this batch are structured writing games for two or more players: a story chain where each sentence must begin with the last word of the sentence before, a category circle where repeats end the round, and a listen-and-sketch game where one player describes a picture and the other draws from words alone. Each sheet prints the rules, the turn order and a writing grid, so the host can hand them out without teaching anything at length.',
        'These sheets intentionally carry no answer key, and that is a feature rather than a gap in the printing. A story chain, a ten-word summary of a fable, or three alternative endings to an opening paragraph can each be done well or badly, but not right or wrong in the way a cipher can. The host instead asks for evidence: count the words aloud in the ten-word summary, read the chain back and listen for the word hand-offs, and compare the sketch with the original picture to see which described details survived the telling. Judgement replaces the key, and the whole table becomes the marker.',
        'Mixing the two halves of the night produces the friendliest format of all. Pairs can alternate cipher sheets and conversation sheets, racing a Caesar decode against the clock while the story chain passes quietly between rounds. A group that starts shy with the talking games usually relaxes once the first absurd linked sentence lands, and the writing grids mean nobody needs to perform from memory. Print enough copies for pairs, keep the cipher answer keys face down until the table agrees the message is read, and let the conversation sheets run long while the decoders catch their breath.',
      ],
      steps: [
        'Warm up with the one-place Caesar shift, then climb to shifts of two, four and five before the wraparound sheet.',
        'Decode word by word in the printed table, rechecking the first letter whenever a word almost reads as English.',
        'Move to the reverse-alphabet mirror and the number strip, writing A=1 to Z=26 in the margin before starting.',
        'Finish with a partial-key substitution, then close the night with a story chain or ten-word summary game.',
      ],
      links: [
        { label: 'Print the one-line story chain game', path: '/printables/language-games-tell-a-story-one-line-each/' },
        { label: 'Print the ten-word summary game', path: '/printables/language-games-summarize-in-ten-words/' },
        { label: 'Print the category naming circle', path: '/printables/language-games-category-naming-circle/' },
      ],
    },
  ],
  faq: [
    {
      question: 'How can I find a Caesar shift without being told it?',
      answer: 'Try the most common letter first. In English, E is the most frequent letter, followed by T, A, O and I, so decode a frequent cipher letter as E and test that shift across one word. If the word becomes English, the shift is right; if not, test the next most likely letter. The printed sheets state their shifts because the exercise is decoding practice, not shift hunting.',
    },
    {
      question: 'Why do some letters wrap around in a Caesar cipher?',
      answer: 'The alphabet is treated as a loop. Shifting X forward three places passes Z and continues at A, so X codes to A, Y to B and Z to C. Decoding reverses this: cipher letters near the start of the alphabet came from the end, which is why the wraparound sheet warns about A, B and C before the solver reaches them.',
    },
    {
      question: 'Why do the conversation game sheets have no answer key?',
      answer: 'Because they have no single correct answer. A story chain, a set of invented compound words, or three alternative endings can be done well or badly but not right or wrong like a cipher. The grids instead prompt evidence checks, such as counting the ten words aloud or comparing a sketch with the original picture.',
    },
    {
      question: 'Which cipher should a complete beginner try first?',
      answer: 'Start with the one-place Caesar shift, where the decoding rule can be held in mind effortlessly, then the reverse-alphabet mirror, which needs no number at all. Number codes suit players who enjoy counting strips, and symbol substitution with a full key is the gentlest possible introduction to substitution before the partial-key deduction sheet.',
    },
  ],
};
