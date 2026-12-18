import type { GuideArticle } from './schemas';

const PUBLISHED_ON = '2026-12-08';

export const printableGuides: readonly GuideArticle[] = [
  {
    id: 'guide-printing-browser-sheets',
    slug: 'printing-browser-sheets-on-letter-and-a4',
    status: 'published',
    title: 'Print browser worksheets on US Letter or A4',
    summary: 'A practical browser-to-paper workflow for printing Letter or A4 worksheets, pencil puzzles, pixel art, two-player game boards, and scorecards with readable scale and margins.',
    section: 'guides',
    kind: 'guide',
    category: 'Printable guides',
    tags: ['printables', 'US Letter', 'A4', 'browser printing', 'PDF'],
    featured: true,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
    seo: {
      title: 'Print browser worksheets on US Letter or A4 | NoCharge Guides',
      description: 'Choose Letter or A4, preview a browser worksheet, puzzle, pixel-art page, or game-night board, and save a clean PDF with readable margins.',
    },
    relatedSlugs: ['times-on-the-hour', 'half-hour-clock-reasoning', 'two-digit-addition-with-regrouping', 'the-missing-library-book-reading-questions', 'moonlit-6x6-sudoku', 'space-word-search', 'weekly-reading-log', 'pixel-sail-color-by-number', 'dots-and-boxes-pass-and-play', 'game-level-design-grid', 'classroom-workshop-timeboxing', 'snowflake-4x4-sudoku', 'gingerbread-4x4-sudoku', 'ornament-4x4-sudoku', 'candlelight-4x4-sudoku'],
    sections: [
      {
        heading: 'Prepare a math worksheet with its model and separate answer page',
        paragraphs: [
          'Start with the skill named in the activity description, then check its prerequisites. A suggested US grade range is an editorial starting point, not a curriculum match or a promise that every learner in that grade can complete the sheet. Ask a learner to explain a small familiar example before choosing a more complex task. Someone who can calculate a sum may still need support reading the instructions, while a confident reader may need concrete objects to understand regrouping.',
          'On a clock sheet, compare the analog model with the digital display before covering the example. Find the short hour hand first, then count the minute intervals using the longer hand. At half past, the hour hand belongs between two numbers; it should not point exactly at the next hour. The model illustrates a different time from the questions, allowing a learner to transfer the method rather than copy a displayed answer. For arithmetic, read the worked steps aloud and ask what each exchanged ten represents.',
          'Print the learner copy with the answer key hidden. For a checking copy, reveal the key and inspect the preview: the answer section begins on a new page. Keep that page separate when distributing worksheets. Test a model at normal scale before printing many copies, particularly if clock numbers or writing lines appear crowded. Letter and A4 have different proportions, so verify both the paper control and the printer destination. If more pages are needed to keep text readable, preserve those pages rather than shrinking vocabulary to an uncomfortable size.',
        ],
      },
      {
        heading: 'Keep reading support on the sheet without replacing the passage',
        paragraphs: [
          'Reading activities name the comprehension skill in their descriptions. The grade suggestions are not measured reading levels, Lexile scores or standardized assessments. Read a sentence together to judge whether independent reading, shared reading or an adult read-aloud is appropriate. If decoding is the barrier, an oral response after shared reading may reveal more about comprehension than a long written answer. Decide which skill you are observing rather than treating every difficulty as the same problem.',
          'Introduce the short vocabulary definitions, then use the strategy example. These models deliberately describe a different mini-text, so they show how to locate evidence or explain an inference without supplying the passage answers. Ask the learner to return to the actual passage after discussing the model. A useful explanation connects a claim to specific words, events or details. Quoting a complete paragraph without explaining the connection is less helpful than naming one relevant phrase and saying why it matters.',
          'Check the separate answer guide after an initial attempt. Some questions ask for a direct detail; others allow multiple interpretations supported by the passage. Treat the sample response as guidance rather than requiring identical wording. On the printed copy, keep the passage, vocabulary and model available for rereading. Do not remove a supporting example simply to fit an arbitrary single-page target. Use print preview to check that headings, paragraph breaks and response lines stay legible, and provide additional writing paper when a learner needs it.',
        ],
      },
      {
        heading: 'Choose the sheet and the paper before printing',
        paragraphs: [
          'A browser printable is a page of HTML and vector artwork that is composed in your browser, rather than a server-generated download. Open the sheet you want, read its directions, and choose US Letter or A4 from the on-page paper-size control. The selection is stored only in the current page. It does not create an account, transmit your choices, or save a file until you explicitly print or use the browser’s PDF destination.',
          'US Letter measures 8.5 by 11 inches and is common in the United States. A4 is 210 by 297 millimetres and is used in many other regions. Their portrait proportions are close but not identical, so selecting the paper that is actually loaded helps prevent a browser from scaling a worksheet unexpectedly. A sheet can offer both sizes while keeping the same puzzle, directions, and writing space.',
          'Check whether the worksheet is portrait and what kind of space it needs. A word grid should have legible letters, a number puzzle needs enough room for pencil marks, and a reading tracker needs writing lines that are not crowded. A pixel color-by-number page needs cells large enough for the chosen pencil, while a two-player board or scorecard needs room for turns and totals. A smaller sheet can fit the printer but still be uncomfortable to use. Choose a layout that suits the task rather than shrinking everything to fit one page at any cost.',
        ],
      },
      {
        heading: 'Use the browser print preview as a layout check',
        paragraphs: [
          'Choose Print or Save as PDF on the sheet, then inspect the preview before confirming. Verify that the entire puzzle appears, that no direction is cut off, and that the attribution remains unobtrusive at the page edge. If the preview shows a second mostly empty page, check the paper-size selection, scale, margin, header, and footer options before changing the browser zoom.',
          'For an ordinary one-page worksheet, begin with the browser’s default scale or 100 percent. Fit-to-page can be useful when a printer has a larger unprintable margin, but it may make small type hard to read. Avoid using a custom scale just to remove a thin boundary; first see whether a slightly narrower print margin or an explicitly matching paper size resolves the issue.',
          'Printer dialogs use different labels, but the relevant controls are usually paper size, orientation, margins, scale, and background graphics. A black-and-white or grayscale setting is often appropriate because these sheets use line work and text instead of full-page color fields. If a particular printer omits light gray rules, choose a readable draft-quality setting or increase the device’s contrast rather than applying a heavy background fill.',
        ],
      },
      {
        heading: 'Keep puzzle output readable and economical',
        paragraphs: [
          'A clean printable should make the task, clues, and writing spaces easy to find without filling the page with decoration. NoCharge sheets use HTML and inline vector shapes so grids and labels remain sharp when the browser scales them. Print styles remove the site header, navigation, page controls, advertisements, and unrelated article material; the sheet itself keeps its dark outlines and white working area.',
          'Answer keys are optional on supported puzzle pages. They stay out of the printed sheet unless you deliberately reveal the key before opening the print dialog. This lets a learner work from one copy without seeing the solution, while a teacher or independent solver can print a separate key when needed. For a shared activity, make the choice before handing out copies rather than relying on a student to avoid an exposed answer.',
          'Use a plain sheet of paper and ordinary pencil for most grids. Sudoku cells benefit from small, erasable candidate notes, while a nonogram needs a clear way to distinguish filled cells from empty X marks. For word searches, circle a complete path or use a light highlighter that does not obscure crossing letters. These are practical suggestions, not requirements of the worksheet.',
        ],
      },
      {
        heading: 'Save a PDF without sending the sheet to a service',
        paragraphs: [
          'A browser’s Save as PDF destination creates a local file through the print workflow on your device. Pick a location and filename you can recognize, then open the result once to verify paper dimensions and page count. NoCharge does not receive the PDF from the print action. The operating system, browser, printer driver, and any destination you choose have their own file-handling behavior.',
          'Keep private notes out of a shared printer queue or a public classroom folder unless that is appropriate for the activity. A blank worksheet normally contains no personal information, but a completed reading log or a student’s written answers can. Decide who should see the finished copy and how long it needs to be kept before saving or sharing it.',
          'If the PDF opens in another application, check its page properties and print scale there as well. A viewer can apply a second fit-to-page adjustment, which may produce a different result from the original browser preview. When copying a worksheet for a group, print one test page first and confirm that the smallest text and writing lines are still usable at normal reading distance.',
        ],
      },
      {
        heading: 'Make the activity usable for different readers',
        paragraphs: [
          'A printable can support a screen-free activity, but paper does not automatically make a task accessible to everyone. Ask whether the type size, contrast, clue format, language, and amount of handwriting suit the people who will use it. Provide a larger copy or a digital alternative when that better fits the reader, and do not make a timed finish the only way to participate.',
          'For a classroom, explain the goal and what counts as a completed response before distributing pages. A puzzle sheet is not a substitute for an accommodation, formal assessment, safety procedure, or curriculum decision. Keep answer keys separate when needed and make room for a learner to use a ruler, magnifier, assistive device, or another strategy that supports their work.',
          'If a printer cannot handle a borderless edge, do not assume the missing strip is a defect in the puzzle. Many devices reserve a hardware margin. A worksheet should leave enough space for that margin, and the browser preview provides an early check; a single trial copy gives a more reliable result for a device you have not used before.',
        ],
      },
      {
        heading: 'Print winter and holiday sheets the same way',
        paragraphs: [
          'The winter and holiday collection gathers existing published sheets for quiet evenings: mazes, four-by-four and six-by-six Sudoku, writing prompts, journals, and a game-night scorecard. These are ordinary paper activities, so the same steps apply: choose US Letter or A4, preview the page, and print or save a PDF. The printed sheet itself carries no seasonal decoration; the theme appears only on the collection page, which can be used at any time of year.',
        ],
        links: [
          { label: 'Browse the winter and holiday sheets', path: '/printables/holiday/' },
        ],
      },
      {
        heading: 'A repeatable print checklist',
        paragraphs: [
          'A short routine is usually enough to avoid the most common browser-print surprises. The page-size selector describes the sheet, while the browser dialog describes the printer or PDF destination. Matching those two settings and checking one preview is more dependable than changing random scale values after a clipped page appears.',
        ],
        steps: [
          'Choose US Letter or A4 on the printable page before opening the print dialog.',
          'Open Print or Save as PDF and confirm matching paper, portrait orientation, and a readable scale.',
          'Check that the full puzzle, directions, answer-key choice, and writing space appear on the intended page.',
          'Keep backgrounds economical, then use grayscale or black-and-white output when color is not needed.',
          'Print one test copy, review its legibility, and share or store a completed sheet with care.',
        ],
      },
    ],
  },
  {
    id: 'guide-paper-puzzles',
    slug: 'paper-puzzles-without-a-screen',
    status: 'published',
    title: 'A calm way to solve paper puzzles without a screen',
    summary: 'Use pencil marks, hidden answer keys, and flexible pacing for paper logic puzzles, beginner ciphers, pixel art, two-player games, and scorecards.',
    section: 'guides',
    kind: 'guide',
    category: 'Printable guides',
    tags: ['printables', 'puzzles', 'learning', 'accessibility', 'screen-free'],
    featured: false,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
    seo: {
      title: 'A calm way to solve paper puzzles without a screen | NoCharge Guides',
      description: 'Explore flexible pencil strategies for mini Sudoku, mazes, cryptograms, color-by-number art, two-player paper games, practice sheets, and scorecards.',
    },
    relatedSlugs: ['addition-within-ten', 'division-with-remainders', 'a-small-original-poem-reading-questions', 'checking-a-water-claim-reading-questions', 'moonlit-6x6-sudoku', 'flower-garden-nonogram', 'space-word-search', 'multiplication-mosaic', 'mini-4x4-sudoku', 'garden-path-maze', 'caesar-cipher-cryptogram', 'pixel-sail-color-by-number', 'dots-and-boxes-pass-and-play', 'fleet-grid-battleship', 'ultimate-tic-tac-toe-board', 'two-player-hangman', 'game-night-scorecard', 'snowflake-4x4-sudoku', 'gingerbread-4x4-sudoku', 'ornament-4x4-sudoku', 'candlelight-4x4-sudoku', 'mazes-sleigh-bell-route'],
    sections: [
      {
        heading: 'Choose between calculation practice and reading discussion',
        paragraphs: [
          'Math and reading need different kinds of support. For arithmetic, use the worked example to name a strategy, then let the learner apply it to new numbers. For reading, use the model to demonstrate a way of finding evidence, then return to the passage rather than treating the model as its answer. The topic browser separates Math from Reading and Language so an adult can choose a purpose before choosing a sheet. Existing printable addresses remain unchanged.',
          'For a division activity, arrange counters into equal groups and explain any leftovers before using the answer guide. For a reading claim, distinguish what the text reports from what a character believes. A visual is useful when it represents the relationship being learned: clock hands show time, while a purely decorative picture does not explain how the minute hand moves. Add manipulatives or sketches when needed; a printed worksheet is one tool in a discussion, not a complete lesson by itself.',
          'End by asking the learner to describe one step or one piece of evidence. Use that response to choose the next activity or decide to revisit a prerequisite. Do not use the suggested grade band to prevent an older learner from practicing an earlier skill, and do not treat a completed sheet as proof of mastery. Keep answer pages separate until checking time, allow different valid explanations, and stop when fatigue is making the activity less informative.',
        ],
      },
      {
        heading: 'Choose a puzzle that fits the moment',
        paragraphs: [
          'A small paper puzzle can be a short break, a warm-up, or a shared activity, but the right format depends on the people and the time available. A 6×6 or 4×4 Sudoku offers a smaller number grid; a 5×5 nonogram turns clues into a tiny picture; a maze tests route tracing; and a word search or beginner Caesar cipher asks the reader to notice letter patterns. A pixel color-by-number page gives another kind of quiet, visual task. A multiplication practice page is different again because its goal is recall and checking, not deduction.',
          'Read the directions before starting and choose a page whose vocabulary and visual density are comfortable. If the print is too small, adjust the browser’s print scale carefully or use a larger copy. A puzzle should not become a race unless a group deliberately agrees to that format, and a timed score should never be treated as a measure of someone’s ability or effort.',
          'For a group, say whether people should work alone, pair up, compare strategies, or ask for a hint. Clarifying the activity can prevent a worksheet from feeling like a test. A quiet reading log or a short reflection can also be a useful printable when a puzzle is not the best fit for the day.',
        ],
        links: [
          { label: 'Browse the winter and holiday sheets', path: '/printables/holiday/' },
          { label: 'Print the Sleigh Bell Route maze', path: '/printables/mazes-sleigh-bell-route/' },
        ],
      },
      {
        heading: 'Keep Sudoku notes reversible',
        paragraphs: [
          'Sudoku uses one copy of each symbol in every row, column, and region. In a compact 6×6 sheet, the symbols are 1 through 6 and each rectangular region contains two rows by three columns. Start with a row or column that already has several givens, then list only candidates that do not repeat in that unit or region.',
          'The winter and holiday collection includes four four-by-four Sudoku sheets: Snowflake, Gingerbread, Ornament, and Candlelight. Each has seven or eight starting digits in a smaller grid than the six-by-six example, so every row and box needs fewer candidate notes. Try one of them first, then compare how much pencil work a six-by-six grid adds before choosing a bigger puzzle for the same sitting.',
          'Use a light pencil for candidate notes, placing them small enough to distinguish from a final answer. When a digit is confirmed, erase candidates that conflict with it. If the puzzle seems stuck, pause and check one unit at a time rather than guessing into several cells; a wrong entry can create a chain of confusing notes even when the original clues are clear.',
          'An answer key can help verify the completed grid, but it does not explain every deduction. If an entry disagrees with the key, return to the affected row, column, and box and identify the first contradiction. Treat the key as a check, not proof that a particular solving route is the only reasonable one.',
        ],
      },
      {
        heading: 'Read a nonogram clue as a sequence',
        paragraphs: [
          'A nonogram clue describes runs of filled squares in order along one row or column. A clue of 2,1 means two filled cells, at least one empty space, and then one filled cell. The empty gap is required between separate runs, while additional empty cells may appear at either end or between the runs. The same rule applies to the column clues read from top to bottom.',
          'Begin with lines whose clues nearly fill their available length. A run of five in a five-cell line determines every cell, while a run of three in a five-cell line has only a few possible placements. Mark cells that are filled in every valid placement, then carry those facts across the crossing rows and columns. The puzzle is solved by combining constraints, not by guessing which picture the clues might form.',
          'Use a consistent pencil mark for a confirmed filled cell and a small X for a confirmed empty one. Keep uncertain candidates light or off the grid so they do not look like final information. A solution picture can provide a satisfying check, but the numerical clues are the actual rules and remain usable without relying on color or image recognition.',
        ],
      },
      {
        heading: 'Search words with a steady scan',
        paragraphs: [
          'A word-search page is easiest to scan with a repeatable direction. Choose the first word, identify a distinctive starting letter, and inspect each row or column for that letter before tracing its neighbors. The NoCharge Space Word Search uses horizontal, vertical, and diagonal words in either direction, so a forward-only left-to-right scan would miss valid paths.',
          'Circle or highlight the full sequence, not only its first character, and then cross that word off the printed list. This makes it easier to tell which crossings are already used and which target still needs attention. If letters are large and high-contrast, a pencil underline can be less visually heavy than a thick marker that obscures nearby cells.',
          'When using a word search for vocabulary practice, read each found word aloud or explain its meaning only if that suits the lesson. The puzzle itself does not test every definition, pronunciation, or subject fact. A facilitator can add a separate discussion or lookup activity without changing the printed grid or claiming that word recognition alone shows full understanding.',
        ],
      },
      {
        heading: 'Play and design on paper together',
        paragraphs: [
          'Dots & Boxes is easy to explain at a shared table: players take turns drawing one edge between neighboring dots, and the person who completes a box claims it and moves again. A small five-by-five board is long enough for a few meaningful chains without taking over the whole afternoon. Agree on how to mark initials before you begin so the boxes stay readable.',
          'A Battleship-style sheet needs two copies, one for each player. Each person places a fleet on a private grid and uses the second grid to record called coordinates. Decide which symbols mean hit and miss, keep each fleet out of view, and say coordinates consistently. The paper grid is a turn-taking aid; it does not save a match or transmit where anyone placed a ship.',
          'Ultimate Tic-Tac-Toe adds a rule to the familiar three-in-a-row game: the cell chosen in one small board directs the opponent to the corresponding board next. A status tracker helps players remember which small boards are won or drawn. A two-player Hangman sheet uses the same shared-paper idea for words: keep the chosen word private, track guesses, and agree on the miss limit before starting.',
          'For a larger group, a scorecard provides one column per player and one row per round. State whether high or low totals win before recording points, because games use different scoring rules. The pixel art and level-design pages are cooperative alternatives: one person can choose colors or symbols while another checks the route or tries the finished map.',
        ],
      },
      {
        heading: 'Use practice sheets as feedback, not a verdict',
        paragraphs: [
          'A multiplication practice sheet can make a small set of facts easy to revisit, but a completed page is only one snapshot. Encourage the learner to show a strategy, use an array or repeated addition, or check a product with the inverse division fact. The optional answer key is there for review after the work, not as a speed ranking or a substitute for teaching.',
          'For a reading log, record only the details that are useful to the reader. A date, book or text title, and minutes can help someone notice a weekly habit; a short reflection can capture a favorite idea or question. The page does not have to be signed or graded to be useful, and personal reading notes should be shared only with people the writer chooses.',
          'A fresh printed page starts blank. The browser does not save a completed paper sheet, and NoCharge does not receive what someone writes on it. Once a person chooses to photograph, scan, or upload their work elsewhere, that separate destination has its own data handling and sharing rules.',
        ],
      },
      {
        heading: 'Keep the pace flexible and the instructions clear',
        paragraphs: [
          'A practical activity gives people enough information to begin and permission to pause. Explain how to mark an answer, whether the sheet can be shared, and where to look for a hint. If a group uses an interval timer, announce that the end is a transition cue rather than a judgment about who solved the most. Let participants continue or finish later when that is the better option.',
          'If a clue or direction is confusing, read it with the learner and restate the rule in different words without solving the entire puzzle for them. A nonogram run length, a Sudoku region, or a backward word can all be named explicitly. Clear language makes the task more approachable while preserving the thinking that the puzzle is designed to invite.',
          'After finishing, ask what method worked and whether the page was comfortable to use. A short reflection can reveal that larger print, fewer items, a different puzzle type, or a separate answer copy would help next time. Use that feedback to choose a better activity rather than assuming every person prefers the same format.',
        ],
      },
    ],
  },
];
