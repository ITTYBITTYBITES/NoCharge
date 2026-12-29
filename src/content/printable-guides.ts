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
  {
    id: 'guide-mazes-quiet-evening',
    slug: 'mazes-for-a-quiet-evening',
    status: 'published',
    title: 'Mazes for a quiet evening: route choice, pacing, and when to open the answer key',
    summary: 'A steady approach to paper mazes: choosing a route that fits the solver, tracing without a race, marking dead ends, and opening the answer key at the right moment.',
    section: 'guides',
    kind: 'guide',
    category: 'Printable guides',
    tags: ['printables', 'mazes', 'screen-free', 'pacing', 'answer keys'],
    featured: false,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
    seo: {
      title: 'Mazes for a quiet evening: route choice, pacing and answer keys | NoCharge Guides',
      description: 'How to choose a paper maze, pace the trace without a race, mark dead ends, and reveal the answer key only when it helps. Practical and year-round.',
    },
    relatedSlugs: ['mazes-sleigh-bell-route', 'mazes-candy-cane-lane-maze', 'garden-path-maze', 'paper-puzzles-without-a-screen', 'printing-browser-sheets-on-letter-and-a4'],
    sections: [
      {
        heading: 'Choose a route before you choose a maze',
        paragraphs: [
          'A maze is a route problem drawn as a picture. Before you hand a sheet to anyone, decide what the trace is meant to practice: patience with dead ends, careful counting of turns, or the calm pleasure of finding a way through a tight space. Those goals point to different sheets. A small garden layout with a short route suits a first attempt, while a longer lane with several branches gives a more demanding trace for someone who already enjoys following paths with a pencil.',
          'The NoCharge maze pages state a start and a finish, and their rules ask you to move one adjoining corridor cell at a time while staying inside the outer wall. Read those rules aloud before starting. Most frustration in a maze comes from a misunderstanding about where the route may go, not from the difficulty of the route itself. A solver who knows that the start is on one edge and the goal is on the opposite edge can plan a sweep instead of wandering.',
          'For a mixed group, offer two sheets of different length. Let the first finisher choose the second route, and avoid putting the longest maze in front of the person who is least certain about the task. Choice lowers pressure and makes the activity feel like an invitation rather than a test.',
        ],
      },
      {
        heading: 'Pace the trace, not the clock',
        paragraphs: [
          'A maze rewards steady, unhurried attention. Trace one corridor at a time with a pencil tip, and resist the urge to scan the whole page and jump straight to the goal. Jumping feels efficient, but it often skips the dead ends that would have taught the solver something about the shape of the layout. Slow tracing also makes it easier to notice when a corridor that looked open actually closes at a wall.',
          'Use short intervals if the group needs structure. Two or three minutes of tracing followed by a pause to compare progress keeps attention on the page without turning the puzzle into a race. Call the pause a checkpoint, not a finish line, so nobody feels that a slower trace has lost. If someone finishes early, ask them to explain one dead end they avoided rather than starting a new maze at once.',
          'Avoid scoring moves or announcing times unless everyone has agreed in advance that the activity is a timed challenge. Many mazes have a single valid route, and counting its corridor moves can be a worthwhile arithmetic task, but counting is not the same as racing. Keep the conversation on strategy: which turn surprised you, where the route first doubled back, and how a careful solver might recognize a closed branch earlier next time.',
        ],
      },
      {
        heading: 'Mark dead ends without erasing the lesson',
        paragraphs: [
          'Two kinds of marks keep a maze readable. A light tick at the mouth of a dead end tells you not to return there. A continuous pencil line shows the route you believe in. Keep the tick and the line in different strengths so a later reader can tell a discarded branch from the final path. Erasing a dead end completely removes the evidence of the thinking that found the correct corridor.',
          'When a solver backtracks, encourage them to stop at the junction, look once more, and choose a new branch on purpose. Backtracking is part of the skill, not a failure of it. A maze that has been traced several times can become hard to read, so consider a fresh copy for a second attempt rather than darkening the first one.',
          'Pencil is usually enough. Ink can suit a teacher’s checking copy, but a learner’s working sheet should stay erasable. Avoid thick highlighters on thin printed walls, because they can hide the corridor edges and make the route harder to follow.',
        ],
      },
      {
        heading: 'Open the answer key at the right moment',
        paragraphs: [
          'The answer key is a check, not the start of the lesson. Decide in advance when it will be revealed: after a complete attempt, after a fixed amount of time, or when a solver asks for help in writing. Keep the answer page separate from the learner copy so that a glance at the next page does not replace the trace. On NoCharge maze pages the key stays hidden unless you choose to show it, and it appears as its own section.',
          'A printed key usually shows one valid route. A maze can admit more than one solution when a layout has alternative corridors, so treat a different route as a discussion point rather than an automatic mistake. Ask the solver to walk their path, check each step against the walls, and find the first point where it stops being legal. That check teaches more than comparing two drawings by eye.',
          'If a solver is stuck, a useful hint names a region rather than a path. Suggest starting from the goal and working backward, or ask which side of the page has fewer open corridors. Reveal the key only if the hint did not help and the solver agrees that seeing the route would be useful.',
        ],
      },
      {
        heading: 'Adjust the sheet for younger and older solvers',
        paragraphs: [
          'Younger solvers benefit from larger mazes with fewer branches, a clear start marker, and a companion who can point out when a pencil line has crossed a wall. Older solvers can take on a longer lane and then explain their strategy. The same sheet can serve both, depending on how you frame the task and how much help you offer at the start.',
          'Maze tasks combine spatial reasoning, careful reading of rules, and steady hand control. If handwriting or fine motor control is hard, let the solver trace with a thicker pencil, a fingertip on a laminated copy, or a spoken route description. A digital alternative can also suit some learners, as long as the paper version remains available for people who prefer it.',
          'Discussion questions extend a maze beyond the trace. Ask which dead end looked most tempting, what made it appealing, and how the solver would explain the route to someone who has not seen the page. These prompts turn a short puzzle into a few minutes of structured talk without requiring a score.',
        ],
      },
      {
        heading: 'End a session on a good note',
        paragraphs: [
          'A maze session ends best when the solver can name one thing they did well, even if the route took longer than expected. Ask which corridor was the most useful dead end, or which mark on the page best shows their thinking. Those answers keep attention on the process and make the next sheet feel like a continuation rather than a second chance.',
          'If someone leaves a maze unfinished, that is a reasonable outcome. Put the sheet aside, note where the route stopped making sense, and offer a shorter layout next time. A gentle close, with no comparison to other solvers, leaves the activity open for a return visit on another quiet evening.',
        ],
      },
      {
        heading: 'Print the set and keep it organized',
        paragraphs: [
          'Use the browser print guide to choose US Letter or A4 and preview the page before printing. Mazes depend on thin walls and open corridors, so check that no wall is cut by the margin and that the start and finish labels are visible. One test copy catches most problems before you print a full set.',
          'Keep the answer pages in a separate folder or behind the learner copies. Label each sheet with its route name so the group can choose quickly. If a set will be reused, store completed copies carefully, and consider printing fresh blanks for each session rather than sharing a single marked copy.',
        ],
        links: [
          { label: 'Browse the winter and holiday sheets', path: '/printables/holiday/' },
          { label: 'Try the Sleigh Bell Route maze', path: '/printables/mazes-sleigh-bell-route/' },
          { label: 'Try the Candy Cane Lane maze', path: '/printables/mazes-candy-cane-lane-maze/' },
          { label: 'Try the Garden Path mini maze', path: '/printables/garden-path-maze/' },
          { label: 'Print browser sheets on Letter or A4', path: '/guides/printing-browser-sheets-on-letter-and-a4/' },
        ],
      },
    ],
  },
  {
    id: 'guide-mini-sudoku-kids-classrooms',
    slug: 'mini-4x4-sudoku-with-kids-and-classrooms',
    status: 'published',
    title: '4×4 mini Sudoku with kids or a classroom: running a set, clues, and checking',
    summary: 'How to run a set of four-by-four Sudoku sheets with children or a class: the purpose of the set, starting clues, erasable pencil notes, checking against the key, and when a helper tool fits.',
    section: 'guides',
    kind: 'guide',
    category: 'Printable guides',
    tags: ['printables', 'sudoku', 'classroom', 'pencil notes', 'answer keys'],
    featured: false,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
    seo: {
      title: '4×4 mini Sudoku with kids or a classroom | NoCharge Guides',
      description: 'Run a set of 4×4 Sudoku sheets with children or a class: rules, starting clues, erasable pencil notes, answer-key checks, and when a sudoku helper fits.',
    },
    relatedSlugs: ['snowflake-4x4-sudoku', 'gingerbread-4x4-sudoku', 'ornament-4x4-sudoku', 'candlelight-4x4-sudoku', 'mini-4x4-sudoku', 'sudoku-helper', 'paper-puzzles-without-a-screen'],
    sections: [
      {
        heading: 'Decide what the set is for',
        paragraphs: [
          'A set of four-by-four Sudoku sheets works well as a short warm-up, a practice station, or a first encounter with logic on paper. Before printing, decide which purpose you are serving. A warm-up needs one sheet and a few minutes. A station needs enough copies for rotation and a clear place to record finished work. A first encounter needs time to explain the rules slowly, with an adult or a confident classmate nearby.',
          'The four-by-four layout is a good starting size. Each row, column, and two-by-two box must contain the digits one through four exactly once. Because there are only four digits, a learner can check a unit quickly, which makes it easier to see when a mistake has been made. The smaller grid also means that a single wrong entry shows up sooner than it would on a larger board.',
        ],
      },
      {
        heading: 'Introduce the rules with an idea, not a finished grid',
        paragraphs: [
          'Begin by reading one row aloud and asking which digits are already present. Then point to a box and ask which digits it still needs. This pair of questions introduces the three rules at once without requiring anyone to solve a full sheet. Keep the explanation short and concrete, and let the learner touch or point to the cells while you talk.',
          'Avoid starting with a complete example that shows every answer. A finished grid can be useful at the end for checking, but in the first lesson it removes the reasoning the learner needs to practice. Describe a deduction in words instead: a row with three digits already filled leaves only one candidate for its last cell, and that single fact often unlocks a neighboring box.',
        ],
      },
      {
        heading: 'Starting clues and where to look first',
        paragraphs: [
          'The four-by-four sheets in this set give seven or eight starting digits. A learner should first scan for the unit with the most clues, because it has the fewest blank cells and the fewest possible entries. That region is often the least risky place to begin, since a deduction there depends on the most information on the page.',
          'Ask the learner to say which unit they chose and why. A good answer names the count of clues and the digits present, not only a preference. This habit prevents guessing and builds the vocabulary of row, column, and box that the rest of the set requires.',
          'When a sheet seems stuck, move to a different unit and return later. Sudoku often becomes easier after one cell is filled, because the new digit removes candidates from its row, column, and box at the same time. Encourage the learner to notice that effect rather than treating every blank cell as a separate problem.',
        ],
      },
      {
        heading: 'Use pencil notes that can be erased',
        paragraphs: [
          'Candidate notes are small pencil digits written in a blank cell to show what it could still hold. Keep them tiny, in one corner of the cell, so that a confirmed digit can be written in the centre without confusion. A learner who uses notes is recording reasoning rather than guessing, and the notes make it easier for a teacher to see where the thinking went wrong.',
          'When a digit is confirmed, erase the matching candidates from the other cells in the same row, column, and box. This step is the most common source of errors, so model it slowly at least once. Erasable pencil matters here, because a pen discourages the revisions that good solving depends on.',
          'Notes are optional, and some learners prefer to solve without them. Offer both approaches. A learner who solves cleanly in their head should not be forced to fill the margin, and a learner who needs notes should not be told that their method is a weakness.',
        ],
      },
      {
        heading: 'Check the answer key without losing the lesson',
        paragraphs: [
          'The answer key is designed for checking after an attempt. Decide in advance whether it is revealed at the end of the sheet, at a fixed time, or on request. Keep it on a separate page so the learner can compare their grid without seeing the whole solution while the sheet is still in progress.',
          'When a digit disagrees with the key, do not simply correct it. Return to its row, column, and box and look for the first contradiction. That contradiction marks the place where the reasoning went wrong. Asking for that point teaches more than a corrected grid, and it keeps the learner in charge of the solution.',
          'Treat the answer key as one valid completion. The four-by-four sheets have a unique solution, but a learner’s working may take a different order of deductions. Praise a clear route, even when the final digit appears in a different cell first.',
        ],
      },
      {
        heading: 'When a sudoku helper fits, and when it does not',
        paragraphs: [
          'The NoCharge Sudoku Pencil-Mark Helper accepts 6×6 and 9×9 grids, with two-by-three and three-by-three boxes. It does not take the four-by-four sheets in this guide, so do not enter a 4×4 grid into it. For six-by-six printable sheets, the helper can show the candidates excluded from one selected cell, which is useful when a learner wants to see what a note would rule out before committing to it.',
          'Use the helper as an explanation tool rather than an answer machine. Its status lists the digits excluded from a cell’s row, column, and box, and that list can prompt a conversation about why a candidate was ruled out. Its optional reveal is labeled as a spoiler, so keep it off during a learning session unless the goal is to inspect a completed grid.',
          'For the four-by-four sheets, the paper answer key, a pencil, and a short conversation are enough. Save the helper for larger grids, once a learner knows the rules and wants to check candidate notes more carefully.',
        ],
      },
      {
        heading: 'A short classroom routine',
        paragraphs: [
          'A repeatable routine keeps a set calm and predictable. Use the same five steps for every sheet, so the group spends its energy on the logic rather than on the procedure. The routine works equally well for two children at a kitchen table and for a classroom station with several rotations.',
        ],
        steps: [
          'Read the rules aloud and name one row, column, and box together.',
          'Choose a sheet and identify the unit with the most starting digits.',
          'Write small candidate notes only where they help.',
          'Erase matching candidates after each confirmed digit.',
          'Compare with the answer key, then discuss the first contradiction if one appears.',
        ],
        links: [
          { label: 'Print the Snowflake 4×4 Sudoku', path: '/printables/snowflake-4x4-sudoku/' },
          { label: 'Print the Gingerbread 4×4 Sudoku', path: '/printables/gingerbread-4x4-sudoku/' },
          { label: 'Print the Ornament 4×4 Sudoku', path: '/printables/ornament-4x4-sudoku/' },
          { label: 'Print the Candlelight 4×4 Sudoku', path: '/printables/candlelight-4x4-sudoku/' },
          { label: 'Print the Pocket 4×4 Mini Sudoku', path: '/printables/mini-4x4-sudoku/' },
          { label: 'Open the Sudoku Pencil-Mark Helper (6×6 and 9×9)', path: '/tools/sudoku-helper/' },
          { label: 'Browse the winter and holiday sheets', path: '/printables/holiday/' },
        ],
      },
    ],
  },
  {
    id: 'guide-winter-holiday-printable-activities',
    slug: 'winter-holiday-printable-activities',
    status: 'published',
    title: 'Winter and holiday printables for flexible, screen-free activity',
    summary: 'Choose seasonal mazes, mini Sudoku, and open-ended paper activities, then prepare readable Letter or A4 copies for a relaxed table or classroom.',
    section: 'guides',
    kind: 'guide',
    category: 'Printable guides',
    tags: ['printables', 'winter', 'holiday', 'screen-free', 'paper activities'],
    featured: false,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
    seo: {
      title: 'Winter and holiday printables for flexible, screen-free activity | NoCharge Guides',
      description: 'A practical, year-round guide to choosing seasonal mazes, four-by-four Sudoku, and open-ended paper activities, with accessible print and group ideas.',
    },
    relatedSlugs: [
      'snowflake-4x4-sudoku',
      'gingerbread-4x4-sudoku',
      'ornament-4x4-sudoku',
      'candlelight-4x4-sudoku',
      'mazes-sleigh-bell-route',
      'mini-4x4-sudoku',
      'sudoku-helper',
    ],
    sections: [
      {
        heading: 'Build a small menu of paper activities',
        paragraphs: [
          'A useful printable round-up is less about collecting every page and more about making a few clear choices. A quiet table might need one maze, one small number puzzle, and an open-ended page for drawing or writing. A classroom station may need several copies of one activity, with a second option ready for anyone who prefers a different kind of thinking. Keeping the menu compact makes the instructions easier to explain and the materials simpler to organize.',
          'The winter and holiday collection brings together published sheets rather than creating a temporary set of routes. It includes pencil mazes and four-by-four Sudoku alongside writing prompts, journals, and a scorecard. Those formats support different moods: a solver can follow a marked route, reason through a grid, leave an imaginative response, or record a shared game. Choose by the activity people want to do, not by a requirement to finish a bundle.',
        ],
      },
      {
        heading: 'Choose a maze or an open-ended page',
        paragraphs: [
          'A maze offers a definite path to trace, which can suit someone who likes visible progress and a clear goal. Read the start and finish directions first, then follow adjoining open corridors without crossing a wall. A light pencil line is easy to correct if a branch turns into a dead end. When several people share a table, invite them to describe a route choice instead of comparing how quickly they finish.',
          'Open-ended sheets provide another kind of structure. A journal or writing prompt leaves room for a personal answer, while a scorecard supports a game the group has already chosen. These pages do not have a single correct response, so explain that before handing them out. The collection can be used for independent work, a paired activity, or a quiet pause between other plans; none of the sheets needs to become a contest.',
        ],
        links: [
          { label: 'Browse the winter and holiday printable collection', path: '/printables/holiday/' },
          { label: 'Try the Sleigh Bell Route paper maze', path: '/printables/mazes-sleigh-bell-route/' },
        ],
      },
      {
        heading: 'Use mini Sudoku to practice one rule at a time',
        paragraphs: [
          'A four-by-four Sudoku keeps the symbol set small while preserving the familiar logic: each row, column, and outlined two-by-two box uses one of each digit from one through four. Start by looking for a unit with several givens, then say which digits are already present. A pencil candidate is only a possibility, not a commitment; write it lightly and erase it when another clue rules it out.',
          'The themed sheets share the same underlying grid rules, so a person can choose a visual style without needing to learn a new puzzle mechanic. The Pocket 4×4 Mini Sudoku is another option when a plain starter page is preferable. Keep any answer key hidden during the attempt and use it afterward to find the first conflicting entry, rather than copying a completed grid as the method.',
        ],
        links: [
          { label: 'Print the Snowflake 4×4 Sudoku', path: '/printables/snowflake-4x4-sudoku/' },
          { label: 'Print the Gingerbread 4×4 Sudoku', path: '/printables/gingerbread-4x4-sudoku/' },
          { label: 'Print the Ornament 4×4 Sudoku', path: '/printables/ornament-4x4-sudoku/' },
          { label: 'Print the Candlelight 4×4 Sudoku', path: '/printables/candlelight-4x4-sudoku/' },
          { label: 'Print the Pocket 4×4 Mini Sudoku', path: '/printables/mini-4x4-sudoku/' },
          { label: 'Open the Sudoku Helper for 6×6 or 9×9 notes', path: '/tools/sudoku-helper/' },
        ],
      },
      {
        heading: 'Make the table comfortable for different solvers',
        paragraphs: [
          'Offer choice in page size, print scale, writing tools, and the amount of help available. A person who finds dense grids tiring may prefer a maze with wider paths or an open-ended journal. Someone who enjoys deduction may want a Sudoku and a soft pencil for notes. Large print, stronger contrast, extra working paper, or a spoken explanation can make an activity easier to approach without changing its central idea.',
          'Keep the pace flexible. There is no need to set a deadline, announce a winner, or require everyone to finish the same sheet. A pause can be part of the activity, and leaving a puzzle unfinished is an acceptable stopping point. For a group, agree whether people will work alone, take turns reading instructions, or ask one another for hints. Clear expectations reduce pressure and make it easier to join in.',
        ],
      },
      {
        heading: 'Prepare a shared activity without turning it into a test',
        paragraphs: [
          'Before people begin, name the goal in plain language: trace one legal maze route, try a few Sudoku deductions, or add a response to a writing page. Explain what counts as a hint and where the answer key is kept. If the activity is for a class or family table, participants can compare strategies after working separately, or solve together by taking turns suggesting the next step.',
          'Focus discussion on choices rather than speed or ranking. Ask which clue helped, where a route closed, or what kind of support made the page easier to use. A person can pass on a question or choose another sheet. These simple options let the printable serve as an invitation instead of a measure of ability, and they work whether the group has a brief opening or a longer block of free time.',
        ],
      },
      {
        heading: 'Print copies that stay readable',
        paragraphs: [
          'Select the paper size that matches the paper loaded in the printer, then inspect the browser preview before printing a stack. US Letter and A4 have slightly different proportions; the matching setting helps preserve margins and the intended page layout. Check that maze walls, Sudoku boxes, directions, and answer-key boundaries remain visible. If a line is clipped or a grid feels cramped, adjust the print scale or margins and preview again.',
          'Most activities work well with ordinary paper and pencil. For a shared table, print learner copies first and keep any answer pages separate until they are requested. A spare copy can help someone who wants a fresh grid after making many marks. The sheets are composed in the browser, and the print workflow is also where a visitor chooses to save a PDF locally; completed paper notes are not sent back through the page.',
        ],
      },
      {
        heading: 'Keep the collection useful beyond one occasion',
        paragraphs: [
          'A winter or holiday motif can make a page feel familiar, but the activity itself can be reused in many settings. A maze still practices route tracing during a quiet break; a small Sudoku remains a number puzzle at a learning station; and an open-ended journal can support a reflection whenever a group has something to record. Keep the descriptions with the sheets so a later reader can choose a page without relying on a calendar or a one-time event.',
          'Store blank copies separately from completed examples and answer keys. If an activity is used with a group, note which formats were comfortable and which instructions needed clarification. The next choice can be based on that feedback: another maze, a different Sudoku grid, or a page that invites writing rather than a single solution. A small, adaptable collection is easier to maintain than a fixed program and remains useful as the people and setting change.',
        ],
      },
    ],
  },
  {
    id: "guide-how-to-solve-nonograms-on-paper",
    slug: "how-to-solve-nonograms-on-paper",
    status: "published",
    title: "How to solve a nonogram on paper",
    summary: "Read row and column clues, mark the certain squares first, and check a guess against every line before you commit. Pairs with the Nonogram Starter Kit.",
    section: "guides",
    kind: "guide",
    category: "Printable guides",
    tags: [
      "nonogram",
      "picture logic",
      "printable",
      "puzzle guide",
    ],
    featured: false,
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-25",
    seo: {
      title: "How to solve a nonogram on paper | NoCharge Guides",
      description: "Read nonogram clues, mark certain squares first, and check a guess on paper. A practical guide with starter printable sheets.",
    },
    sections: [
      {
        heading: "Read the clues before you fill anything",
        paragraphs: [
          "Each row clue lists runs of filled squares from left to right, and each column clue lists runs from top to bottom. A run is a block of consecutive filled squares, and runs are separated by at least one empty square. A single 0 means the line is empty, so every square in that row or column is confirmed empty from the start.",
          "Start with the longest clue on the sheet. A clue of 5 in a 5-square line fills the whole line. A clue of 4 in a 5-square line must cover the three middle squares, because whichever way the run sits, it crosses those cells. Mark those certain squares before you look at any other line.",
          "Add up the minimum room each clue needs: the filled squares plus one empty square between runs. When that total equals the line length, the solution is forced and you can fill the line at once. This quick sum is the fastest way to spot the lines that can be fixed first.",
        ],
        links: [
          {
            label: "5×5 starter: Dot in a Frame",
            path: "/printables/nonograms-5x5-full-line-starter/",
          },
          {
            label: "5×5 starter: Balloon",
            path: "/printables/nonograms-5x5-overlap-starter/",
          },
        ],
      },
      {
        heading: "Mark certain empty squares with a cross",
        paragraphs: [
          "Mark a square with a light X once a clue proves it stays empty. Crosses stop you from re-checking the same square, and they keep the picture readable in pencil, because a filled square and a crossed square look different even on a photocopy.",
          "Work across rows and columns in turn. A square fixed by its row can settle a column clue, and that new fact can unlock a row that looked stuck. Cycle through all the rows, then all the columns, and stop when a full pass changes nothing.",
          "Keep the first pass light. A faint pencil mark is easier to change than a hard inked one. When the grid is nearly complete, check each row and column against its clue from start to finish; the clue list is the final authority, not the picture you expect to see.",
        ],
        links: [
          {
            label: "5×5 Tree (separated runs)",
            path: "/printables/nonograms-5x5-separated-runs/",
          },
          {
            label: "5×5 Window Panes (edge-led)",
            path: "/printables/nonograms-5x5-edge-led-deductions/",
          },
        ],
      },
      {
        heading: "Check a guess before you commit",
        paragraphs: [
          "When no line is fully fixed, pick one unknown square and test it in pencil. Follow the clues for that row and column, and then the lines that cross them. If any clue fails, erase the guess and try the other choice. Keep the guess only when every line still matches its clue after the check.",
          "Some sheets are solvable by lines alone; others need one checked guess. Each sheet says which kind it is in its instructions, and the answer key confirms the finished grid. Use the guess method only after a full pass with the simple rules, so a guess is the last resort rather than the first move.",
          "A checked guess is sound because each sheet in this kit has exactly one solution. If a guess leads to a contradiction, the opposite choice must be correct, so you never need to guess blindly. Note the square you tested and the line that broke; that note shows why the answer is what it is.",
        ],
        links: [
          {
            label: "5×5 Cross-Check Path (one checked guess)",
            path: "/printables/nonograms-5x5-cross-checking-practice/",
          },
          {
            label: "8×8 Stepping Stones (one checked guess)",
            path: "/printables/nonograms-8x8-empty-cell-reasoning/",
          },
        ],
      },
      {
        heading: "Work through the sheets in order",
        paragraphs: [
          "Begin with the 5×5 starters, which have short clue lists and simple runs. Each one drills the habit of reading a clue from both ends of a line. Move to the 6×6 and 8×8 sheets when you can finish a starter without the answer key, since the larger grids add more overlaps and more empty lines to reason about.",
          "Print the sheet at Letter or A4 size with the answer key kept hidden. Solve it with a pencil and an eraser, then reveal the key on screen or print it on its own page to compare. A wrong grid usually comes from one misread clue, so check the clues for the row and column where your grid first disagrees with the key.",
        ],
        links: [
          {
            label: "Flower Garden 5×5 (the first sheet in the kit)",
            path: "/printables/flower-garden-nonogram/",
          },
        ],
      },
      {
        heading: "Common mistakes and how to correct them",
        paragraphs: [
          "The most frequent error is reading a column clue as if it ran left to right. Column clues run from the top of the grid downward, so the first number is the topmost run. Before you fill a column, trace one finger down the clue and confirm which run sits closest to the top edge. Swapping the order of two numbers produces a grid that looks plausible but fails every column that uses those runs.",
          "A second common slip is forgetting the gap between runs. Two runs of 2 in a 5-square line need at least five squares together: two filled, one empty, two filled. Solvers who skip the gap often place the runs flush against each other and then find that the row cannot hold the second run. Write the minimum length beside each clue to make the gap visible.",
          "Erasing too early causes trouble too. When a fill turns out wrong, erase only the squares that depend on it, then rerun the lines that touched them. Clearing a whole row because one square is wrong throws away confirmed information, and the next pass has to rebuild it. Keep the crosses where they are unless the clue that produced them has changed.",
          "Finally, do not trust a finished picture until every clue has been checked. A grid can look like a flower, a tree or a star while one column still reads 2 2 instead of 1 3. Run down each clue once more after the last fill. The check takes a minute and catches the errors that the eye misses.",
        ],
        links: [
          { label: "Nonogram Starter Kit sheets", path: "/printables/nonograms-5x5-full-line-starter/" },
        ],
      },
    ],
    relatedSlugs: [
      "nonogram-clue-calculator",
      "paper-puzzles-without-a-screen",
      "flower-garden-nonogram",
      "nonograms-5x5-full-line-starter",
      "nonograms-5x5-overlap-starter",
      "nonograms-5x5-separated-runs",
      "nonograms-5x5-edge-led-deductions",
      "nonograms-5x5-cross-checking-practice",
      "nonograms-8x8-empty-cell-reasoning",
    ],
    faq: [
      {
        question: "Does every sheet have one answer?",
        answer: "Yes. Each sheet was generated from a picture, and a separate solver confirmed that exactly one grid matches all of its clues.",
      },
      {
        question: "What do I do when I get stuck?",
        answer: "Look for the longest clue and any empty lines first. If nothing is certain, use the checked-guess method above instead of filling squares at random.",
      },
      {
        question: "When should I open the answer key?",
        answer: "After you have tried. The answer key sits in its own section that stays hidden until you show it on screen or print it.",
      },
      {
        question: "Can I print these on A4?",
        answer: "Yes. Each nonogram sheet offers Letter and A4 paper sizes in the paper-size control before you print.",
      },
    ],
  },
  {
    id: "guide-word-search-classroom-and-travel",
    slug: "word-search-classroom-and-travel-guide",
    status: "published",
    title: "Word searches for classrooms and travel: choosing a grid",
    summary: "Choose a word search by grid size and allowed directions, use the word list as a quick vocabulary check, and keep the answer key separate. Pairs with the Word Search Classroom & Travel Kit.",
    section: "guides",
    kind: "guide",
    category: "Printable guides",
    tags: [
      "word search",
      "vocabulary",
      "classroom",
      "printable",
    ],
    featured: false,
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-25",
    seo: {
      title: "Word searches for classrooms and travel | NoCharge Guides",
      description: "Pick a word search by grid size and direction, use the word list as a vocabulary check, and print a separate answer key. Practical guidance with starter sheets.",
    },
    sections: [
      {
        heading: "Match the grid to the solver",
        paragraphs: [
          "Starter sheets are 10×10, and their words run only forward: left to right, top to bottom, or diagonally down and to the right. A learner who is new to word searches needs only one scanning direction, so the grid stays readable and the search does not turn into a guessing exercise.",
          "Standard sheets are 12×12, and words read across or down, forwards or backwards. That adds a second reading direction on each row and column, which suits a group that has already finished a starter and can scan a grid in a steady pattern.",
          "Challenge sheets allow all eight directions. The space search is 12×12; the ocean, sky, shape, bird, theater, river and desert sheets use 14×14 grids. Each sheet states its directions in its instructions, so a learner always knows which lines to check.",
        ],
        links: [
          {
            label: "Garden Tools (starter, 10×10)",
            path: "/printables/word-searches-garden-tool-vocabulary/",
          },
          {
            label: "Woodland Animals (standard, 12×12)",
            path: "/printables/word-searches-woodland-animal-names/",
          },
          {
            label: "Space Word Search (challenge, 12×12)",
            path: "/printables/space-word-search/",
          },
        ],
      },
      {
        heading: "Use the word list as a quick vocabulary check",
        paragraphs: [
          "Before the search, read the list aloud and ask what each word means. Learners who know the words find them faster, and the reading turns into a short vocabulary warm-up rather than a silent scan. In a classroom, pair each word with a quick definition on the board.",
          "After the search, ask learners to use two of the words in sentences, or to sort the list into groups. The Library Words sheet works well as a glossary check, and the Everyday Transport sheet suits a sorting task that groups vehicles by how they move.",
          "Each listed word appears exactly once in its grid, so finding it means the match is real rather than a chance fill. If a learner finds a plausible match somewhere else, check it letter by letter against the list; the answer key gives the one correct placement.",
        ],
        links: [
          {
            label: "Library Words (standard, 12×12)",
            path: "/printables/word-searches-library-vocabulary/",
          },
          {
            label: "Everyday Transport (starter, 10×10)",
            path: "/printables/word-searches-everyday-transport-words/",
          },
        ],
      },
      {
        heading: "Keep the answer key separate",
        paragraphs: [
          "The answer key lists each word with its starting row, column and direction. Coordinates count from the upper-left corner, so a learner can check one word without rescanning the whole grid, and a teacher can point to a single placement during feedback.",
          "Print the answer key on its own sheet so the puzzle copy stays clean for the next group. Keep one copy of each key with the lesson plan, and reuse the puzzle sheet, since the grid prints the same way every time.",
          "On screen, the word list has a checkbox for each word, and the page reports how many words are marked found. Those marks live only on the page and are not saved, so use paper copies when a record of progress matters.",
        ],
        links: [
          {
            label: "Camping Gear (standard, 12×12)",
            path: "/printables/word-searches-camping-equipment-words/",
          },
        ],
      },
      {
        heading: "Choose a sheet for travel",
        paragraphs: [
          "A travel copy should be short and quiet. A 10×10 starter with a short word list fits on one side of a folded page and is easy to finish during a journey. When space is tight, pick the sheet with fewer words and bring a pencil rather than a pen, so corrections stay simple.",
          "Camping and transport themes suit a trip because the words connect to the journey itself. Before you leave, read the list together and ask which items are already packed. Afterwards, the same list becomes a quick checklist for the next outing.",
          "Pack a spare copy of the answer key separately from the puzzle, so a missed word on the road never spoils the game for the other passengers. Clip the two sheets together in a folder, label each one, and keep the pencil in the same pocket, so nothing is lost at the first rest stop.",
        ],
        links: [
          {
            label: "Camping Gear word search",
            path: "/printables/word-searches-camping-equipment-words/",
          },
          {
            label: "Everyday Transport word search",
            path: "/printables/word-searches-everyday-transport-words/",
          },
        ],
      },
      {
        heading: "Set up a word search for a group",
        paragraphs: [
          "Before printing for a group, decide what the search is for. A warm-up that introduces a topic works best with a starter grid and a short list of familiar words. A review that checks recall suits a standard grid with a longer list, and a challenge that rewards careful scanning suits the eight-direction sheets with unfamiliar vocabulary.",
          "Count the words on the list before you print. A list of six to eight words fits comfortably on a 10×10 or 12×12 grid, and a list of ten or more words usually needs the larger 14×14 layout. If a group finishes too quickly, switch to a sheet with more directions rather than adding words by hand, because a hand-added word is easy to misplace and hard to verify.",
          "Give each learner a pencil with a clear eraser, and ask them to draw a line through each word once it is found rather than circling every letter. Lines are quicker to read back and make it obvious which words remain. Pair learners who finish early with someone still searching, and ask the early finisher to explain how they found the first word, not to hand over the answers.",
          "Use the answer key at the end, not during the search. Reveal the key in small groups so the discussion covers why the words were hard to spot, such as a word hidden across a row boundary or a word read backwards. A short debrief often teaches more than the search itself.",
        ],
        links: [
          { label: "Garden Tools starter sheet", path: "/printables/word-searches-garden-tool-vocabulary/" },
        ],
      },
    ],
    relatedSlugs: [
      "word-scoring",
      "paper-puzzles-without-a-screen",
      "space-word-search",
      "word-searches-garden-tool-vocabulary",
      "word-searches-woodland-animal-names",
      "word-searches-library-vocabulary",
      "word-searches-everyday-transport-words",
      "word-searches-camping-equipment-words",
    ],
    faq: [
      {
        question: "Which grid should I start with?",
        answer: "Start with a 10×10 starter sheet for younger solvers or first-time searchers. Move to a 12×12 standard sheet when a word list feels easy.",
      },
      {
        question: "Do starter sheets hide words backwards?",
        answer: "Starter sheets declare forward-only directions, so a solver who scans backwards finds no extra matches. Each sheet lists its directions in the instructions.",
      },
      {
        question: "Are the words checked?",
        answer: "Yes. Each word was placed by a generator, and the random letters were checked so every listed word appears exactly once in its grid. A basic screen also blocks offensive letter sequences in the random letters.",
      },
      {
        question: "Can I skip the on-screen checklist?",
        answer: "Yes. On paper, circle each word and cross it off the list; the on-screen checkboxes are optional.",
      },
    ],
  },
  {
    id: "guide-dots-and-boxes-paper-game",
    slug: "dots-and-boxes-paper-game-guide",
    status: "published",
    title: "Dots & Boxes on paper: board sizes, scoring, and house rules",
    summary: "Choose a board size, keep score by round, and pick a house rule: classic, chain bonus, or team play. Pairs with the Dots & Boxes Kit.",
    section: "guides",
    kind: "guide",
    category: "Printable guides",
    tags: ["dots and boxes", "two player", "score sheet", "printable"],
    featured: false,
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-25",
    seo: {
      title: "Dots & Boxes on paper: sizes, scoring and house rules | NoCharge Guides",
      description: "Pick a Dots & Boxes board size, keep score by round, and choose classic, chain-bonus or team rules. Practical guidance with printable sheets.",
    },
    sections: [
      {
        heading: "Start with the board size",
        paragraphs: [
          "A Dots & Boxes board is a grid of dots. Each box is a square with a dot at every corner, and every line joins two neighbouring dots. A 3×3-box board has nine boxes and 24 lines; a 5×5-box board has 25 boxes and 60 lines. Small boards finish in minutes, so they suit a first game or a travel evening. Large boards hold longer chains and reward patient planning.",
          "Shaped boards change the game. An L-shape, a cross, or a ring makes some lines dead ends and others long corridors, so the same counting rules lead to different strategies. The kit covers square boards, narrow corridors, notched outlines, and a blocked centre, so you can match the board to the time you have.",
          "Choose the paper size before you print: US Letter or A4, as offered in the paper-size control on the sheet. Keep the scale at 100 percent and turn off any fit-to-page option, because scaling changes the spacing between dots and makes lines harder to judge. After printing, measure one box with a ruler. If the box is not square, the page has been stretched, and a fresh print is better than playing on a distorted board.",
          "Black-and-white printing is enough. The dots and lines are dark, the score tables use thin rules, and the answer key sits in its own section that stays hidden until you show it. When you print a practice position, keep a clean copy of the same board as well, so you can try the position again after you have checked the key.",
        ],
        table: {
          caption: "Board sizes in this kit",
          headers: ["Board", "Boxes", "Sheet to print"],
          rows: [
            ["3×3 travel", "9", "Dots & Boxes: 3×3-Box First Game"],
            ["4×4", "16", "Dots & Boxes: 4×4-Box Short Game"],
            ["5×5 standard", "25", "Dots & Boxes Pass-and-Play"],
            ["2×7 corridor", "14", "Dots & Boxes: Long Narrow Corridor Board"],
            ["Cross", "13", "Dots & Boxes: Cross-Shaped Board"],
            ["Symmetric notched 6×6", "32", "Dots & Boxes: Symmetric Notched Board"],
          ],
        },
        links: [
          { label: "Dots & Boxes: 3×3-Box First Game", path: "/printables/dots-and-boxes-3x3-box-first-game/" },
          { label: "Dots & Boxes: Symmetric Notched Board", path: "/printables/dots-and-boxes-symmetric-notched-board/" },
        ],
      },
      {
        heading: "Keep score by round",
        paragraphs: [
          "Use the score table on each sheet. Write the boxes each player claims in one row per round, then add the rounds in the total column. A round is one full board, so redraw the board or use a fresh printed copy for every round. Two or three rounds take about as long as one long game, and they even out the luck of who starts.",
          "The match-of-three sheet uses a different tracker. Each column is one complete game with its own winner, so it suits a best-of-three match between two players. Count wins rather than boxes, and stop as soon as one player has two game wins.",
          "Record chain bonuses on their own line. When the boxes and the bonuses are separate, a score that looks wrong is quick to check, and nobody has to re-count the whole board.",
        ],
      },
      {
        heading: "Choose a house rule",
        paragraphs: [
          "Classic rules: a player who completes a box writes an initial inside it and draws again. The game ends when every box is claimed, and the larger total wins. Classic play is the reference for every other variant in the kit.",
          "Chain bonus: the same turn rules, with one addition. Each run of two or more boxes claimed in a single turn adds one bonus point. Chains reward planning, because a player who gives away the right box at the right moment can set up a long run for the opponent to take.",
          "Team play: two teams of two take turns, one line at a time. Partners may discuss each move, but the line is drawn by whichever partner's turn it is. Each team totals its own boxes, and par is half the boxes on the board, so a team above par has won more than its share.",
        ],
        steps: [
          "Agree on the house rule before the first line is drawn.",
          "Choose the first player by coin or dice, and note who starts each round.",
          "Write each player's initial on the score table before play begins.",
        ],
      },
      {
        heading: "Practice the decisions",
        paragraphs: [
          "Two practice sheets give the decisions a name. The chain recognition position has lines already drawn. List every box with three sides, then count the safe lines, which are the lines that hand no box to the opponent. The safe move comparison shows four lettered candidate lines and asks which ones are safe.",
          "The endgame practice has no safe line left. Count the remaining lines, then choose the sacrifice that gives away the fewest boxes, because the opponent will take whatever you open. Answer keys stay hidden until you open them, so you can try each position on paper first.",
        ],
        links: [
          { label: "Chain recognition practice position", path: "/printables/dots-and-boxes-chain-recognition-practice-position/" },
          { label: "Safe move comparison position", path: "/printables/dots-and-boxes-safe-move-comparison-position/" },
          { label: "Endgame chain practice position", path: "/printables/dots-and-boxes-endgame-chain-practice-position/" },
        ],
      },
      {
        heading: "Teach the first game",
        paragraphs: [
          "Start with the 3×3 travel board and the classic rules. Play the first turn together, and point out which line closes a box and why the same player draws again. Then let each player take a turn alone while the other checks the count. Once the classic rules feel automatic, add the chain bonus on a 4×4 board.",
          "Explain the chain bonus with a concrete example. A chain is only a run of boxes claimed in one turn, so a player who claims one box and then stops earns no bonus. Teach the safe-move idea last, because it is the hardest to see at first. Ask each player to name one line that gives no box away before they draw it, and the idea will come quickly.",
          "Keep the first game short. Two rounds on a small board make a complete evening, and the score table shows who improved between rounds. Longer boards and team play can follow once everyone is comfortable with turns, claims, and the difference between a safe line and a line that gives a box away.",
        ],
      },
    ],
    relatedSlugs: [
      "dots-and-boxes-pass-and-play",
      "dots-and-boxes-3x3-box-first-game",
      "dots-and-boxes-4x4-box-short-game",
      "dots-and-boxes-5x5-box-standard-game",
      "dots-and-boxes-chain-recognition-practice-position",
      "dots-and-boxes-safe-move-comparison-position",
      "printing-browser-sheets-on-letter-and-a4",
      "tournament-bracket",
    ],
    faq: [
      {
        question: "How many lines does a board need?",
        answer: "Every pair of neighbouring dots that borders a box is one line. A 3×3-box board has 24 lines, and a 5×5-box board has 60, so the count grows quickly with size.",
      },
      {
        question: "What is a safe move?",
        answer: "A safe move is a line that does not give any box a third side. When no safe line remains, the player to move has to give a box away.",
      },
      {
        question: "Who should go first in round two?",
        answer: "Switch the first player each round, as the sheets say, so neither player always opens the game.",
      },
      {
        question: "Do I need an account or an internet connection to play?",
        answer: "No. A printed sheet and a pencil are enough. The answer keys are on the page and can be shown or hidden in the browser before you print.",
      },
    ],
  },
  {
    id: "guide-tic-tac-toe-alignment-games",
    slug: "tic-tac-toe-alignment-games-guide",
    status: "published",
    title: "Tic-tac-toe and alignment games on paper: tallies, puzzles, and variants",
    summary: "Run a multi-game tic-tac-toe match with win margins, solve position sheets, and choose a 4×4 or 5×5 alignment board, misère rule, or Ultimate layout. Pairs with the Tic-Tac-Toe & Alignment Kit.",
    section: "guides",
    kind: "guide",
    category: "Printable guides",
    tags: ["tic tac toe", "alignment game", "misere", "ultimate", "printable"],
    featured: false,
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-25",
    seo: {
      title: "Tic-tac-toe and alignment games on paper | NoCharge Guides",
      description: "Run a tic-tac-toe match with win margins, solve position sheets, and pick a 4×4 or 5×5 alignment, misère or Ultimate board. Practical guidance with printable sheets.",
    },
    sections: [
      {
        heading: "Run a match with a running margin",
        paragraphs: [
          "A match sheet has one board for each game, so the boards are the games. Record each result as X, O, or draw, then write the running totals and the margin. The margin is X wins minus O wins. A margin of zero is a tie, and a positive or negative margin shows who leads and by how much at any point in the session.",
          "The starting player alternates. On the three-game sheet, X starts games one and three and O starts game two. Keep the order the sheet shows, so each player gets the same number of first moves across the match.",
        ],
        table: {
          caption: "Match sheets in this kit",
          headers: ["Sheet", "Boards", "What to keep"],
          rows: [
            ["Classic three-game", "3", "Result, running totals and margin for each game"],
            ["Classic five-game", "5", "First to three wins takes the match"],
            ["Classic nine-game", "9", "Wins, draws and the final margin"],
          ],
        },
        links: [
          { label: "Classic Three-Game Match Sheet", path: "/printables/tic-tac-toe-classic-three-game-match-sheet/" },
          { label: "Classic Nine-Game Match Sheet", path: "/printables/tic-tac-toe-classic-nine-game-match-sheet/" },
        ],
      },
      {
        heading: "Solve before you guess",
        paragraphs: [
          "Position sheets name one skill each. A win position asks for the cell that completes three in a row now. A block position asks for the cell that stops an opponent's line. A fork position asks for the move that creates two threats at once, so the opponent can block only one. A defend position asks you to stop a fork that is coming next turn.",
          "Some positions are about the result rather than one move. A draw position asks which moves keep the game level, and a forced-result position asks for the moves that win by force and why. Write one sentence for each answer, then check the key. Several positions have more than one correct cell, so the key lists every correct cell.",
          "Openings are worth comparing directly. After a centre opening, O holds the draw with any corner. After a corner opening, only the centre holds the draw, so the centre-and-corner sheet shows how much the first move narrows the reply.",
        ],
        links: [
          { label: "Find an Immediate Win", path: "/printables/tic-tac-toe-find-an-immediate-win/" },
          { label: "Recognize a Fork", path: "/printables/tic-tac-toe-recognize-a-fork/" },
          { label: "Defend Against a Fork", path: "/printables/tic-tac-toe-defend-against-a-fork/" },
        ],
      },
      {
        heading: "Choose an alignment board",
        paragraphs: [
          "Alignment games keep the same idea and change the board or the win length. A 4×4 board with three in a row is quick and friendly for children. A 4×4 board with four in a row is harder, because every line must cross most of the grid. A 5×5 board with four in a row opens the middle and gives many more lines to threaten.",
          "A misère board flips the goal: the player who completes three in a row loses. Read the rule aloud before the first move, and write the winner as the player who did not complete the line. The Ultimate layout uses nine small boards, and the cell you play chooses the board your opponent must use next.",
        ],
        table: {
          caption: "Alignment boards in this kit",
          headers: ["Board", "Win with", "Sheet"],
          rows: [
            ["3×3", "Three in a row", "Classic three-, five- and nine-game sheets"],
            ["4×4", "Three in a row", "4×4 Connect-Three Board"],
            ["4×4", "Four in a row", "4×4 Connect-Four Board"],
            ["5×5", "Four in a row", "5×5 Connect-Four Board"],
            ["4×4 misère", "Completing three loses", "Misère Alignment Board"],
            ["Nine small boards", "Three small boards in a row", "Ultimate Tic-Tac-Toe Board"],
          ],
        },
      },
      {
        heading: "Play the Ultimate layout and the blitz challenge",
        paragraphs: [
          "On the routing sheet, write the board number that each move sends your opponent to. If that board is already finished, the opponent may choose any unfinished board. Check the chart before each turn, so a forced move is never missed.",
          "The cooperative blitz challenge gives each move a ten-second limit. Both players try to draw all three boards, and a late move is marked in the log. The pair succeeds only with three draws and no late moves, so the clock matters as much as the position.",
        ],
        steps: [
          "Print the nine-board sheet and the macro tracker at Letter or A4.",
          "Agree who plays X and who plays O, then choose the first player.",
          "Play the first move in any cell, and note the board it sends your opponent to.",
          "Mark each finished mini-board in the macro tracker before the next move.",
        ],
        links: [
          { label: "Ultimate Tic-Tac-Toe Board", path: "/printables/ultimate-tic-tac-toe-board/" },
          { label: "Ultimate Board with Routing Reminder", path: "/printables/tic-tac-toe-ultimate-board-with-routing-reminder/" },
        ],
      },
      {
        heading: "Teach the rules in two minutes",
        paragraphs: [
          "Start with the three-game sheet and state the win rule once: three marks in a row, across, down, or diagonally, ends the game. Show a full board with no line to make the draw rule concrete. Then play game one together, narrating each move, so everyone sees how a threat appears and gets blocked.",
          "Keep the starting player visible. Write the starter's initial next to each game number before the game begins. When the starter is clear, nobody argues about whose turn it is, and the match moves faster.",
        ],
      },
      {
        heading: "Keep the margin honest",
        paragraphs: [
          "The margin is simple arithmetic, but it is easy to write in the wrong column. Put X wins in the X column and O wins in the O column, then subtract. A draw leaves both totals unchanged and the margin unchanged too. Check the margin after every game rather than only at the end, because one error carries forward through every later row.",
          "For a misère match, record the winner as the player who did not complete the line. The tally columns stay the same, so the margin still reads as X wins minus O wins, and the rule note on the sheet reminds players which result counts.",
        ],
      },
      {
        heading: "Use the blitz clock fairly",
        paragraphs: [
          "A blitz sheet works best with one shared timer. Set ten seconds per move and say the count aloud, or use a phone timer that both players can see. Mark a late move in the log without arguing about it, then continue the game. The clock is a rule of the game, not a judgement about either player.",
          "The cooperative draw challenge asks both players to aim for the same result. Plan a few lines before the timer starts, then trust the plan under pressure. The team succeeds only when all three boards finish as draws and the log has no late moves.",
        ],
      },
    ],
    relatedSlugs: [
      "ultimate-tic-tac-toe-board",
      "tic-tac-toe-classic-three-game-match-sheet",
      "tic-tac-toe-find-an-immediate-win",
      "tic-tac-toe-misere-alignment-board-with-explicit-rules",
      "tic-tac-toe-cooperative-draw-challenge",
      "printing-browser-sheets-on-letter-and-a4",
      "tournament-bracket",
    ],
    faq: [
      {
        question: "Why does the tally keep a margin as well as totals?",
        answer: "The margin shows the lead after every game. A session can stop at any point and still have a clear leader, and a tie shows as a margin of zero.",
      },
      {
        question: "Does every position have one correct answer?",
        answer: "Not always. Several positions have more than one correct cell. The answer key lists every correct cell, so you can compare your reasoning with all of them.",
      },
      {
        question: "What does misère change?",
        answer: "In misère play, completing a line loses. Strategy shifts, because a player who can see a winning cell may need to avoid it. Read the misère rule aloud before the first move.",
      },
      {
        question: "Can I print the Ultimate sheet on A4?",
        answer: "Yes. Choose A4 in the paper-size control before you print. The nine boards and the macro tracker are laid out to fit one page in either size.",
      },
    ],
  },
  {
    id: "guide-sketchbook-warm-up-kit",
    slug: "sketchbook-warm-up-kit-guide",
    status: "published",
    title: "Sketchbook warm-ups on paper: sheets, pacing and a review checklist",
    summary: "Run a short daily drawing warm-up with six printable sheets. Choose the sheet for the job, time a ten-minute session, and review drawings with a checklist. Pairs with the Sketchbook Warm-Up Kit.",
    section: "guides",
    kind: "guide",
    category: "Printable guides",
    tags: ["drawing", "sketchbook", "warm-up", "printable"],
    featured: false,
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-25",
    seo: {
      title: "Sketchbook warm-ups on paper: sheets, pacing and review | NoCharge Guides",
      description: "Set up a short sketchbook warm-up with printable drawing sheets. Choose a sheet, pace a ten-minute session and review drawings with a checklist.",
    },
    sections: [
      {
        heading: "Why short warm-ups work",
        paragraphs: [
          "A warm-up is a short drawing session with one job. It is not a finished picture and it does not need a subject you care about. Its purpose is to get the hand, the eye and the paper working together before a longer piece. Twelve minutes of observation, repeated on most days, usually builds more skill than one long session each month, because the eye learns to check proportion, edge and value again and again.",
          "The Sketchbook Warm-Up Kit gives you six sheets, and each one targets a different habit. One sheet asks you to observe an object from three angles. Another asks you to build a form from simple shapes. A third compares silhouettes, a fourth studies four pencil values, a fifth explores texture without outlining every detail, and the last shows movement across three poses. Together they cover the first things most drawing courses teach, and each one fits on a single US Letter or A4 page.",
          "Warm-ups work best when the goal is narrow. Pick one sheet, do it once, and stop when the time is up. Resist the urge to fix everything on the page. A rough drawing that shows one clear idea is more useful to the next session than a neat drawing that took an hour.",
        ],
      },
      {
        heading: "Choose the sheet for the job",
        paragraphs: [
          "Match the sheet to the thing you want to improve. The table lists the habit each sheet trains and the space it gives you. Each title links to its printable page, where the prompts and the sketch areas are shown in full.",
          "If you only have five minutes, the square grid and the silhouette sheets are the quickest. If you have fifteen, the three-angle sheet and the movement sheet give you more to review afterward.",
        ],
        table: {
          caption: "Kit sheets and what each one trains",
          headers: ["Sheet", "What it trains", "Space on the page"],
          rows: [
            ["Observe one object from three angles", "Seeing one form from several viewpoints", "Three framed boxes"],
            ["Draw an object using basic shapes", "Building a form before adding detail", "Square warm-up grid"],
            ["Compare two object silhouettes", "Reading outlines and overall shape", "Two solid silhouettes and two edge checks"],
            ["Explore four pencil values", "Controlling pressure and value steps", "Four value patches and a sphere"],
            ["Draw texture without outlining every detail", "Suggesting a surface with marks rather than lines", "Dot, dash and hatch patches"],
            ["Show movement in three sketches", "Gesture, pose and a sense of time", "Three framed poses"],
          ],
        },
        links: [
          { label: "Drawing & Observation Prompts: Observe one object from three angles", path: "/printables/drawing-prompts-observe-one-object-from-three-angles/" },
          { label: "Drawing & Observation Prompts: Draw an object using basic shapes", path: "/printables/drawing-prompts-draw-an-object-using-basic-shapes/" },
          { label: "Drawing & Observation Prompts: Compare two object silhouettes", path: "/printables/drawing-prompts-compare-two-object-silhouettes/" },
          { label: "Drawing & Observation Prompts: Explore four pencil values", path: "/printables/drawing-prompts-explore-four-pencil-values/" },
          { label: "Drawing & Observation Prompts: Draw texture without outlining every detail", path: "/printables/drawing-prompts-draw-texture-without-outlining-every-detail/" },
          { label: "Drawing & Observation Prompts: Show movement in three sketches", path: "/printables/drawing-prompts-show-movement-in-three-sketches/" },
        ],
      },
      {
        heading: "Run a ten-minute session",
        steps: [
          "Set a timer for ten minutes and clear the table of anything you do not need.",
          "Pick one sheet from the kit and read its prompts once, without starting to draw.",
          "Spend the first three minutes on rough shapes, using light pencil marks.",
          "Spend the next four minutes adding only the details that matter for that sheet's job.",
          "Use the last minute to write one thing you learned in the notes line or the margin.",
        ],
        paragraphs: [
          "Keep the pencil light until the shapes agree with each other. Darken lines only after you have checked the proportion. If the timer ends before a sheet is finished, stop anyway. The unfinished part is the warm-up's record of where your attention went, and that record is useful.",
        ],
      },
      {
        heading: "Review drawings without judging them",
        paragraphs: [
          "Review a warm-up with a short checklist instead of a verdict. Ask whether the largest shape came first, whether the edges line up with the horizon or the base, whether the value steps read in order, and whether the marks describe the surface. Each question has a yes or no answer that you can check against the object in front of you.",
          "Date each sheet and keep the kit's pages in one folder. After a week, compare the first and last sheet of the same type. The change is usually visible even when both drawings still look unfinished. Note one habit to keep and one to drop, then write them on the next sheet before you start drawing.",
          "Print in black and white at 100 percent scale on the paper size you use. The sheets are designed to keep their borders and boxes on one page at either US Letter or A4. If a sheet looks cropped, the browser probably scaled it to fit, so turn off fit-to-page and print again.",
        ],
      },
      {
        heading: "Keep the habit going",
        paragraphs: [
          "A warm-up habit usually fails for ordinary reasons: the sketchbook is in another room, the sheets look too long, or the session starts with a blank page and no clear task. Keep the kit's pages next to the pencil, and choose tomorrow's sheet the evening before. Open the sheet at the start of the session so the prompts are already in view when you sit down.",
          "Vary the sequence rather than repeating one sheet all week. A sensible rhythm is observation on the first day, shapes on the second, silhouettes on the third, values on the fourth, texture on the fifth and movement on the sixth. The seventh day can be a free drawing that uses whichever habit felt weakest. The order matters less than the rhythm, so skip a day without guilt and return to the sequence.",
          "Share one drawing a week with someone who will look at it for a minute and name one thing that works. A short, specific comment is more useful to a beginner than general praise, and it gives the next warm-up a clear target to aim for.",
        ],
      },
    ],
    relatedSlugs: [
      "drawing-prompts-observe-one-object-from-three-angles",
      "drawing-prompts-draw-an-object-using-basic-shapes",
      "drawing-prompts-compare-two-object-silhouettes",
      "drawing-prompts-explore-four-pencil-values",
      "drawing-prompts-draw-texture-without-outlining-every-detail",
      "drawing-prompts-show-movement-in-three-sketches",
      "four-tone-landscape",
      "printing-browser-sheets-on-letter-and-a4",
    ],
    faq: [
      {
        question: "How long should a warm-up take?",
        answer: "Ten to fifteen minutes is enough for most sheets. The timer matters more than the length, because a fixed limit keeps the session from turning into a finished drawing.",
      },
      {
        question: "Do I need special paper or pencils?",
        answer: "No. Any sketchbook paper and an HB or 2B pencil work. A kneaded eraser helps with the light construction lines that the square grid sheet asks for.",
      },
      {
        question: "Can I use the sheets to teach someone?",
        answer: "Yes. Each sheet has prompts that can be read aloud, so a teacher or parent can run the session while the learner draws. The silhouette and three-angle sheets work well for pairs.",
      },
      {
        question: "Is there an answer key?",
        answer: "No. Drawing sheets are open-ended, so the review checklist takes the place of an answer key. Check a drawing against the object itself rather than against a model drawing.",
      },
    ],
  },
  {
    id: "guide-fleet-grid-games",
    slug: "fleet-grid-games-guide",
    status: "published",
    title: "Fleet Grid Games on paper: board sizes, fleets and shot tracking",
    summary: "Choose a board size, build a fair fleet, track every shot and try a variant. Practical rules for the Fleet Night Kit, with sheets from a 5x5 first game to a two-player mirrored pack.",
    section: "guides",
    kind: "guide",
    category: "Printable guides",
    tags: ["battleship", "coordinate grid", "two player", "printable"],
    featured: false,
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-25",
    seo: {
      title: "Fleet Grid Games on paper: sizes, fleets and shot tracking | NoCharge Guides",
      description: "Pick a Fleet Grid board size, build a fair fleet, track each shot and try a variant. Practical guidance for printable Battleship-style sheets.",
    },
    sections: [
      {
        heading: "Pick a board size",
        paragraphs: [
          "A fleet game is a search problem. The larger the grid and the more ships it holds, the longer the search, so board size is the first decision. A 5x5 board with two ships gives a quick first game, while a 10x10 board with six ships asks for patience and a longer shot tracker. Both are fair when the fleet covers no more than about half of the squares.",
          "Coordinates work the same way on every size. Letters name the columns from left to right, numbers name the rows from top to bottom, and a call such as D5 names exactly one square. Practise calls on a small board before you move to a larger one, because a misread row costs a turn. Board size also changes how long a match lasts. A quick 5x5 game usually finishes in a few minutes, a full 8x8 match often takes about twice as many calls, and a 10x10 match with six ships can run long enough to need a break.",
        ],
        table: {
          caption: "Board sizes in the Fleet Night Kit",
          headers: ["Board", "Squares", "Fleet in the example", "Sheet"],
          rows: [
            ["5x5", "25", "5 squares: two ships", "Fleet Grid Games: 5x5 first fleet game"],
            ["6x6", "36", "8 squares: three ships", "Fleet Grid Games: 6x6 three-ship game"],
            ["8x8", "64", "17 squares: five ships", "Fleet Grid Games: 8x8 standard coordinate game"],
            ["8x8, two boards", "64 per board", "Your fleet and shots fired", "Fleet Grid Games: Two-player mirrored board pack"],
          ],
        },
      },
      {
        heading: "Build a fair fleet",
        paragraphs: [
          "Place the largest ship first, in a straight line, and keep the other ships separated from it and from each other. A fleet that hugs the edge is easier to find, because the outer squares are fewer and the search narrows quickly. Spread the ships across the board when you can, and vary their directions so the fleet does not form an obvious pattern.",
          "Check every placement against the roster before the game starts. Count each ship's squares, confirm that no two ships share a square, and confirm that the total stays within the limit on the sheet. The sheets with a checking task ask you to find errors in a finished layout, which is a useful way to learn the rules before you play for score.",
          "Fleet rosters differ between sheets, so read the roster on each one before you place a single ship. The equal-size sheet uses four three-square ships, and the single long ship hunt uses one six-square ship. Matching the roster to the grid is the simplest way to keep a match balanced.",
        ],
        links: [
          { label: "Fleet Grid Games: Design a legal fleet layout", path: "/printables/fleet-games-design-a-legal-fleet-layout/" },
          { label: "Fleet Grid Games: Check an illegal fleet layout", path: "/printables/fleet-games-check-an-illegal-fleet-layout/" },
        ],
      },
      {
        heading: "Track shots and sunk ships",
        steps: [
          "Call one square at a time, column first and then row, and wait for the answer before calling again.",
          "Answer hit, miss or sunk honestly. A ship is sunk only when every one of its squares has been hit.",
          "Write each call in the shot tracker with its result, so either player can review the match later.",
          "When a ship sinks, write its name in the roster and cross out its line.",
          "After every ten shots, count the squares that still hold unhit ships and plan the next calls from that count.",
        ],
        paragraphs: [
          "The shot tracker is the record that keeps a match fair. Without it, players lose track of which squares were already called, and a repeated call wastes a turn. The tracker also shows patterns, such as one row that has been searched heavily while the fleet sat in another part of the grid.",
          "Agree before the match how the sunk message is said. Some groups say the ship name with the word sunk, and others say only sunk. Either style works, as long as both players use the same words and the roster shows which ship was lost.",
        ],
      },
      {
        heading: "Variants and house rules",
        paragraphs: [
          "Variants change one rule at a time. The no-touching variant forbids ships from sharing an edge or a corner, which opens up the layout. The touching-allowed variant relaxes that rule and makes neighbouring hits more common. The hidden-obstacle variant marks some squares as blocked before placement, so the search also has to account for shapes that cannot hold a ship.",
          "Change only one rule when you test a variant, and play at least two rounds before you judge it. A variant is fair when neither player gains an advantage from the rule itself. The fair-variant sheet asks you to design your own rule set and test it against a partner.",
          "Two-board sheets keep a record of your own fleet beside the record of shots you fire. Keep both boards in the same match, and do not copy your own layout onto the attack board until the game has ended.",
        ],
      },
      {
        heading: "Teach the game to a new player",
        paragraphs: [
          "Start a new player on the smallest board in the kit. The 5x5 first game uses two ships, so the rules fit comfortably in one pass. Explain the coordinates by pointing to a square and saying its name aloud, then ask the player to name the square you point to. Once the calls feel natural, add the shot tracker and explain that it records what has been tried, not what is likely to come next.",
          "Play the first game without variants. Let the new player win a round if they can, because the rules matter more than the score at this stage. Afterward, review the tracker together. Ask which call gave the most information and which one repeated an earlier square. A short review makes the next match faster and fairer for both players.",
          "Move up one size at a time. Once a player can call an 8x8 grid without a mistake and keep the tracker accurate, the variants become interesting rather than confusing. The mirrored-board pack and the hidden-obstacle sheet are good choices for a player who has finished the standard game.",
        ],
      },
    ],
    relatedSlugs: [
      "fleet-grid-battleship",
      "fleet-games-5x5-first-fleet-game",
      "fleet-games-8x8-standard-coordinate-game",
      "fleet-games-no-touching-fleet-variant",
      "fleet-games-two-player-mirrored-board-pack",
      "fleet-games-hidden-obstacle-fleet-variant",
      "tournament-bracket",
      "printing-browser-sheets-on-letter-and-a4",
    ],
    faq: [
      {
        question: "How many ships should a board hold?",
        answer: "Keep the fleet to about half of the squares or fewer. A 5x5 board with two ships is a good start, and an 8x8 board with five ships is the standard size.",
      },
      {
        question: "What does sunk mean?",
        answer: "A ship is sunk when every square it covers has been hit. Only then should the answer be sunk, so the other player knows to cross that ship off the roster.",
      },
      {
        question: "Can I play without a shot tracker?",
        answer: "You can, but the match becomes harder to review and easier to dispute. The tracker takes a minute to fill in, and most of the sheets include one for that reason.",
      },
      {
        question: "Do I need an account or an internet connection?",
        answer: "No. Print the sheet, use a pencil, and play with another person at the same table.",
      },
    ],
  },
  {
    id: "guide-sudoku-and-binary-kit",
    slug: "sudoku-and-binary-kit-guide",
    status: "published",
    title: "Sudoku and binary puzzles on paper: grid sizes, regions and checking",
    summary: "Pick a grid size, solve sudoku by elimination, read irregular regions and apply the three binary rules. Practical guidance for the Sudoku & Binary Kit.",
    section: "guides",
    kind: "guide",
    category: "Printable guides",
    tags: ["sudoku", "binary puzzles", "takuzu", "logic", "printable"],
    featured: false,
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-25",
    seo: {
      title: "Sudoku and binary puzzles on paper: sizes, regions and checks | NoCharge Guides",
      description: "Choose a sudoku grid size, solve by elimination, read irregular regions and apply the three binary puzzle rules. Practical printable guidance.",
    },
    sections: [
      {
        heading: "Choose a grid size",
        paragraphs: [
          "Grid size sets the length of the search. A 4x4 sudoku has sixteen cells and four digits, so most of it can be solved by scanning. A 9x9 sudoku has eighty-one cells and nine digits, and it rewards a steady routine rather than quick guesses. Start with the size that matches the time you have, then move up one size when the smaller grids feel easy.",
          "Every sudoku size uses the same question: which digit can go in this cell? The size changes the box shape, which changes how many cells each digit must fit into. The box is the part of the grid that the heavy lines outline. In a 4x4 grid the boxes are two cells by two cells. In a 6x6 grid they are two rows by three columns. In a 9x9 grid they are three by three.",
          "Binary puzzles use an even grid, so each row and column can hold the same number of zeros and ones. Four, six, eight and ten cells per side are the sizes in this kit. A larger binary grid does not add a new rule. It adds more rows and columns to check, so the rule checks take longer.",
        ],
        table: {
          caption: "Sizes in the Sudoku & Binary Kit",
          headers: ["Puzzle", "Grid", "Box or rule", "Sheet type"],
          rows: [
            ["Sudoku", "4x4", "2x2 boxes", "Starter with a 4x4 region map"],
            ["Sudoku", "6x6", "2x3 boxes", "Introduction and hidden singles"],
            ["Sudoku", "9x9", "3x3 boxes", "Classic, easy to hard"],
            ["Binary", "4x4", "Equal zeros and ones", "Introduction sheet"],
            ["Binary", "6x6 to 10x10", "Three rules per line", "Paired symbols and longer lines"],
          ],
        },
      },
      {
        heading: "Solve a sudoku by elimination",
        steps: [
          "List the digits that each row, column and box already contains. Write small candidate digits in the corner of each empty cell.",
          "Look for a row, column or box that is missing only one digit. Place it, then cross that digit out of the other cells in the same line and box.",
          "Look for a cell with only one candidate left. A cell can hold just one digit, so this is a forced placement.",
          "Look for a digit that fits in only one cell of a row, column or box. That is a hidden single, and it can be placed even when the cell has other candidates.",
          "When the sheet stalls, stop and check the candidates in one row at a time before you try a guess. A guess is safe only when you can erase it cleanly.",
        ],
        paragraphs: [
          "The steps above work on every sudoku sheet in the kit, from the smallest starter to the classic 9x9. The difference between grid sizes is how many candidates each cell starts with. A 4x4 cell may start with four candidates, while a 9x9 cell may start with nine. Narrowing candidates is the same skill at every size, and it is the skill this guide asks you to practise.",
          "Work from the most complete line. A row with five givens has only one blank left, so it solves quickly and gives you a digit for its column and box at the same time. Finishing one line often unlocks the next, and that chain is the main reason a sudoku feels like a sequence rather than a pile of blanks.",
        ],
        links: [
          { label: "Sudoku: 6x6 introduction to two-by-three boxes", path: "/printables/sudoku-6x6-two-by-three-introduction/" },
          { label: "Sudoku: 9x9 classic, easy to hard", path: "/printables/sudoku-9x9-classic-easy-to-hard/" },
        ],
      },
      {
        heading: "Read irregular regions",
        paragraphs: [
          "Some sudoku sheets replace the square boxes with irregular regions. The heavy lines show the regions, and each region must hold every digit once, just as a box does. Regions are not always the same shape, so read the outlines before you begin. A region can wrap around a corner or run along a single row for part of its length.",
          "The rule is the same for the rows and columns. A region shape changes which cells share a constraint, so the first step on a jigsaw sheet is to mark the regions in pencil. Trace each region with a finger or a pencil, count its cells, and confirm that each region has as many cells as the grid is wide. A region with the wrong count means the sheet was misread, not that the puzzle is broken.",
          "Once the regions are clear, use them exactly as you would use boxes. A digit that is missing from a region can be placed only in a cell that also sits in an empty row and column for that digit. The region test often produces the first placement on a jigsaw sheet, so look there before you test the rows.",
        ],
      },
      {
        heading: "Apply the three binary rules",
        paragraphs: [
          "A binary puzzle asks you to fill every blank with a zero or a one. Three rules hold at once. Each row and each column must contain the same number of zeros and ones. No three cells in a line may be the same digit in a row. And no two rows may match, and no two columns may match. The first two rules are checked one line at a time, and the third rule is checked across the whole grid.",
          "Start with the lines that already hold half of one digit. If a row already has its full set of zeros, every remaining cell in that row must be a one. The same logic applies to columns. This is the fastest first step, because it turns several blanks into placements with no guessing.",
          "The no-three rule catches many mistakes. When two equal digits sit side by side, the cell next to them must be the other digit. Test each blank by asking whether it would create three equal digits in a row or column. If the answer is yes, the cell must take the other value.",
          "The duplicate rule is the last check. Once most of the grid is filled, compare the finished rows and then the finished columns. Two identical rows break the puzzle, so a near-complete grid with two matching lines usually has a single wrong cell somewhere above or beside them.",
        ],
      },
      {
        heading: "Check your work and use the answer key",
        steps: [
          "Read each row and each column once after you finish. Confirm that every digit appears the right number of times.",
          "For sudoku, check each box or region against the digits 1 to the grid size.",
          "For binary, confirm the no-three rule and the no-duplicate rule before you open the answer key.",
          "Open the answer key only after you have finished, or when you are stuck on one specific line.",
        ],
        paragraphs: [
          "The answer key is printed on the same sheet, so it is easy to peek. Use it as a checker rather than a shortcut. Read one row of the key, find the cell where your answer differs, and then reason about why the digit must change. If you can explain the difference, you have learned the rule that the puzzle was testing.",
          "A sheet that you solved with one wrong digit is not a failure. Erase the digit that caused the trouble, then return to the last line that you filled correctly. Most wrong entries show up within two or three placements of the mistake, so the search for the error is short.",
        ],
      },
    ],
    faq: [
      {
        question: "Do I need to guess on a sudoku sheet?",
        answer: "Most sheets in the kit solve without guessing. When a sheet stalls, look for a hidden single first. Use a guess only when you can erase it cleanly and when you have written the digit in pencil.",
      },
      {
        question: "What makes a binary puzzle different from sudoku?",
        answer: "Binary puzzles use only zeros and ones, and each line must hold equal counts of each digit. The no-three rule and the no-duplicate rule add structure that sudoku does not use, so the reasoning looks different even though the goal is the same.",
      },
      {
        question: "Can I print the sheets on A4 paper?",
        answer: "Yes. Every sudoku and binary sheet fits one US Letter page and one A4 page. Choose the paper size in the print dialog and keep the scale at one hundred percent.",
      },
    ],
    relatedSlugs: ["paper-puzzles-without-a-screen", "printing-browser-sheets-on-letter-and-a4"],
  },
  {
    id: "guide-kakuro-and-futoshiki-kit",
    slug: "kakuro-and-futoshiki-kit-guide",
    status: "published",
    title: "Kakuro and futoshiki on paper: sums, signs and checking a grid",
    summary: "Read kakuro cross-sums, follow futoshiki inequality signs and check a finished grid. Practical guidance for the Kakuro & Futoshiki Kit.",
    section: "guides",
    kind: "guide",
    category: "Printable guides",
    tags: ["kakuro", "futoshiki", "cross sums", "logic", "printable"],
    featured: false,
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-25",
    seo: {
      title: "Kakuro and futoshiki on paper: sums, signs and checks | NoCharge Guides",
      description: "Read kakuro cross-sums, follow futoshiki inequality signs and check a finished grid. Practical printable guidance with answer-key steps.",
    },
    sections: [
      {
        heading: "Read a kakuro clue",
        paragraphs: [
          "A kakuro grid looks like a crossword made of numbers. Black cells hold the clues, and white cells hold the digits you write. Each clue cell is split by a diagonal line. The sum in the top right corner is the total of the white run to its right, and the sum in the bottom left is the total of the white run below it. A run is any unbroken line of white cells that starts beside or under a clue.",
          "Every run must total the clue, and no digit may repeat inside one run. The digits are 1 to 9, so a run of two cells can total anything from three to seventeen, and a run of three cells totals at least six. Short runs are easier to decode, because a small sum allows only a few combinations of digits.",
          "Begin with the clues that have the fewest cells. A two-cell clue with a sum of four can hold only one and three, or three and one. A two-cell clue with a sum of seventeen must hold eight and nine. Work outward from the short runs, because the digits you place there limit the longer runs that cross them.",
        ],
        table: {
          caption: "Kakuro sums for short runs",
          headers: ["Run length", "Smallest total", "Largest total", "Example"],
          rows: [
            ["2 cells", "3 (1+2)", "17 (8+9)", "A total of 4 means 1 and 3"],
            ["3 cells", "6 (1+2+3)", "24 (7+8+9)", "A total of 6 means 1, 2 and 3"],
            ["4 cells", "10 (1+2+3+4)", "30 (6+7+8+9)", "A total of 10 means 1, 2, 3 and 4"],
          ],
        },
      },
      {
        heading: "Solve crossing runs in order",
        steps: [
          "List every run with its sum and its length. Write the list in the margin before you write any digits.",
          "Solve the two-cell runs first. Each one has a small set of digit pairs, so the candidates are easy to narrow.",
          "Where two runs cross, a digit that works for one run must also work for the other. Use that crossing to rule out pairs.",
          "Fill the longest runs last. By then most of their cells are fixed, and the remaining sum shows which digits are left.",
          "Check each run for repeated digits before you move on. A run with two identical digits is invalid, even when the sum is correct.",
        ],
        paragraphs: [
          "Kakuro rewards a patient record. Keep a small list of the digit pairs and triples that total each sum, and cross them out as the grid fills. The list is the same for every grid, so it becomes a fast reference after the first few sheets.",
          "The sheets in this kit use grids from three cells to eight cells per side. A larger grid has more runs, but each run is still checked the same way. Scale your method with the grid rather than trying to solve a larger sheet in a single pass.",
        ],
        links: [
          { label: "Kakuro: 5x5 crossing starter", path: "/printables/kakuro-5x5-crossing-starter/" },
          { label: "Kakuro: 8x8 long-run introduction", path: "/printables/kakuro-8x8-long-run-introduction/" },
        ],
      },
      {
        heading: "Follow futoshiki inequality signs",
        paragraphs: [
          "A futoshiki is a Latin square: each digit from 1 to the grid size appears once in every row and once in every column. The extra clues are signs between neighbouring cells. A less-than sign means the cell on the left, or the cell above, is the smaller digit. A greater-than sign means it is the larger digit. The sign always points at the smaller value, so a glance at the sign tells you which way the inequality runs.",
          "Signs between two cells in a row are written across the gap, and signs between two cells in a column are written in the gap below the upper cell. A vertical sign is turned a quarter turn so that it still points toward the smaller cell. Check the direction of each sign before you use it, because a reversed reading is the most common cause of a wrong answer.",
          "Start with the cells that have the most signs. A cell that must be smaller than a neighbour cannot hold the largest digit, and a cell that must be larger than a neighbour cannot hold the smallest. Those two facts alone can rule out several candidates. Combine the signs with the Latin-square rule, which says that a digit cannot repeat in a row or column.",
        ],
      },
      {
        heading: "Check a finished grid",
        steps: [
          "Read each row and each column. Confirm that every digit from 1 to the grid size appears exactly once.",
          "For each futoshiki sign, confirm that the smaller digit sits on the side the sign points to.",
          "For each kakuro clue, add the digits in the run and confirm that the total matches the clue.",
          "Confirm that no kakuro run repeats a digit, even when its total is correct.",
        ],
        paragraphs: [
          "The answer key lists each solved row, so you can compare a line at a time. If one row differs, look at the signs and runs that cross it before you change anything else. The mistake usually sits in a cell that two constraints share.",
          "When you finish a kakuro or futoshiki sheet, write the total or the sign beside each solved cell in a light pencil mark. Those marks make a second check quick, and they show where a mistake would have crept in if you were solving a larger grid next time.",
        ],
      },
      {
        heading: "Use the answer key and print the sheets",
        paragraphs: [
          "The answer key is printed on the same page, below the grid, so it is easy to read after you finish. Use the key to check a single line, not as a shortcut for the whole sheet. Solving the puzzle is the skill the sheet is training, and the key is there to confirm your reasoning.",
          "Every kakuro and futoshiki sheet in the kit is designed for one US Letter page and one A4 page. Print in black and white, keep the scale at one hundred percent, and use a sharp pencil so that the diagonal lines in the clue cells stay clear. A printed sum is easier to read when the paper is flat and the margins are not cut off.",
        ],
      },
    ],
    faq: [
      {
        question: "Which sum does the kakuro clue give?",
        answer: "The top right sum is the run to the right of the clue, and the bottom left sum is the run below it. A clue with only one sum points only one way.",
      },
      {
        question: "Can a kakuro run repeat a digit?",
        answer: "No. Every white cell in one run holds a different digit from 1 to 9. A run can total the clue and still be wrong if it repeats a digit.",
      },
      {
        question: "What does a futoshiki sign point to?",
        answer: "A sign always points to the smaller digit. A less-than sign means the cell it touches on the left, or above, is smaller than its partner on the right, or below.",
      },
    ],
    relatedSlugs: ["paper-puzzles-without-a-screen", "how-to-solve-nonograms-on-paper"],
  },
  {
    id: "guide-bridges-and-loops-kit",
    slug: "bridges-and-loops-paper-guide",
    status: "published",
    title: "Bridges and loops on paper: islands, crossings and single rings",
    summary: "Join numbered islands without crossings, then draw one closed loop that obeys every cell clue. Practical guidance for the Bridges & Loops Kit.",
    section: "guides",
    kind: "guide",
    category: "Printable guides",
    tags: ["bridges", "hashiwokakero", "loop puzzle", "slitherlink", "printable"],
    featured: false,
    publishedAt: "2026-12-29",
    updatedAt: "2026-12-29",
    seo: {
      title: "Bridges and loop puzzles on paper: islands, crossings and rings | NoCharge Guides",
      description: "Solve bridges by joining islands under the no-crossing rule, and loop puzzles by letting numbered cells force single segments. Kit guidance with checking steps.",
    },
    sections: [
      {
        heading: "Read a bridges island",
        paragraphs: [
          "A bridges puzzle scatters numbered islands on a grid. Each number is exact: it tells how many bridge ends touch that island in the finished network. Bridges run in straight horizontal or vertical lines between islands that can see each other — no island sits between the two ends — and at most two bridges may join the same pair of islands. Bridges never run diagonally, never pass through a third island, and never cross one another.",
          "Because a bridge can only join nearest visible neighbors in a row or column, every island has at most four possible partners: the closest island above, below, left, and right. That small menu is what makes the puzzle solvable by reasoning. An island numbered 8 is already telling a story — with at most four neighbors, reaching 8 means double bridges to all four. An island numbered 1 will have exactly one single bridge and nothing else.",
          "Printed sheets in this kit grow from small grids to island fields of twenty. The rules never change with size; only the length of the deduction chains grows. If you can read one island completely, you can read the largest sheet here.",
        ],
      },
      {
        heading: "Start with forced bridges",
        steps: [
          "Find islands whose number equals twice their visible neighbor count. Every one of those connections must be a double bridge — draw those first, in pencil.",
          "Find islands numbered 1. Exactly one of their four directions carries a single bridge; mark the other three as ruled out.",
          "Work the corners and edges next. An island on the border has fewer than four directions available, so its number constrains it sooner than a central island's does.",
          "After each forced bridge, recount the affected islands. A bridge you add to one island spends part of its neighbor's budget too.",
        ],
        paragraphs: [
          "Forced bridges are the engine of the whole puzzle. Newly forced connections often leave a neighboring island with no legal budget left, which rules out whole directions at once. Mark ruled-out directions lightly — a faint dot or cross — rather than relying on memory, because the later stages of a large puzzle ask you to reason about connections you decided against several minutes earlier.",
        ],
      },
      {
        heading: "Keep crossings out of the network",
        paragraphs: [
          "Some pairs of possible bridges would cross: a horizontal connection and a vertical connection whose lines intersect between their islands. At most one of the pair can appear, and choosing either often settles the other immediately. Look for crossings early, while both options are still open, and note which islands each crossing serves.",
          "A useful habit is to list crossing pairs before drawing anything. When two crossings share a bridge, the arithmetic tightens quickly: if the shared bridge is needed twice for its endpoints, both rivals die together. Conversely, an island that needs many bridges may force you to refuse a tempting connection elsewhere. Crossings are not decoration — on the larger sheets they are the main reason a first guess unravels.",
          "Draw crossings decisions in the same pencil pass as forced bridges. If you later find a contradiction, the crossing notes are usually where the wrong turn hides, and they make backtracking a matter of erasing one decision instead of restarting the sheet.",
        ],
      },
      {
        heading: "Check the network is one piece",
        paragraphs: [
          "A finished bridges network must connect every island into a single component. Degree counts alone do not guarantee this: two separate clusters can each satisfy their own numbers while the sheet remains two puzzles pretending to be one. Treat connectivity as a rule equal to the numbers, not as a final courtesy check.",
          "While solving, keep a mental map of which islands are already linked into the main network. When only a few bridges remain undecided, choose the options that join clusters together rather than adding a redundant second bridge inside a cluster that is already complete. On sheets built around narrow connectors, one specific bridge may be the only link between two halves of the grid — finding it is often the intended moment of the puzzle.",
          "When every island's number is met, trace the network with your finger from any island. If the trace covers the grid without lifting, the bridges half of this guide is done with you.",
        ],
      },
      {
        heading: "Read a loop clue",
        paragraphs: [
          "A loop puzzle shows a field of dots with numbers inside some of the cells. Your task is to draw one closed loop along the dot-to-dot edges so that every number matches the count of loop edges around its cell. A blank cell imposes nothing. The loop may weave anywhere on the grid, but it is always a single ring: it never branches, never crosses itself, and never stops short of closing.",
          "Every dot ends the puzzle with either zero loop edges or exactly two. That quiet fact does most of the work. Whenever two edges of a dot are already drawn, its other edges are forbidden; whenever a dot can only reach two drawn edges one way, that way is forced. Much of loop solving is watching dots rather than cells.",
          "Numbers also talk to their neighbors. A 0 forbids all four sides of its cell, fencing the loop away from it. A 3 uses three of four sides, which forces two of its corners to turn. Small numbers near the border interact with the grid edge itself, because boundary edges belong to only one cell.",
        ],
      },
      {
        heading: "Corners, threes and zeroes",
        steps: [
          "Begin with every 0: rule out its four sides completely, and mark the corners of the cell as dots the loop cannot turn through in certain ways.",
          "Take each 3 next. Three of its four sides are in, which forces the two outer corners of the cell to continue along the edges adjacent to its included sides.",
          "Look for pairs of 3s that share a side. The shared side and the two outer parallel sides behave predictably; solvers learn this pattern once and use it on every sheet.",
          "A 1 in a corner of the grid is nearly as strong: only two directions can supply its single edge, and one of them usually dies against a neighbor.",
        ],
        paragraphs: [
          "These patterns cover many openings, but they are not the whole game. Midway through a sheet, the interesting deductions involve blank cells: a dot with two edges drawn forbids the rest, which can strand a numbered neighbor into forcing its remaining sides. Let the drawn segments argue with the clues, cell by cell, rather than trying to see the whole ring at once.",
          "Resist closing small rings. A premature loop that satisfies every clue it touches still fails the one-ring rule, and finding the mistake later costs more than patience now. Keep segments as open chains until the clues themselves join them.",
        ],
      },
      {
        heading: "Join segments without closing early",
        paragraphs: [
          "Think of the partial drawing as a set of open paths whose ends wait at dots. Each step either extends a path, joins two paths, or correctly leaves a dot unused. The finished sheet joins everything into one ring, so any move that closes a sub-loop before all clues are satisfied is wrong even when it looks tidy.",
          "Ends of paths carry information. A path ending at a dot beside a 1 must be that cell's single edge, which fixes the direction the path travels next. Two path-ends facing each other across one cell often belong together if the cell is numbered 2. Reading the ends, rather than the middles, is how experienced solvers keep a single loop honest.",
        ],
      },
      {
        heading: "Use the answer key well",
        paragraphs: [
          "Each sheet prints its key as a list — bridge connections by island position, or loop segments dot by dot — on a separate printed page. Used after a genuine attempt, the key turns a stuck puzzle into a lesson: find the first decision where your sheet and the key disagree, and ask which clue or crossing you underweighted. Used before attempting, it only borrows the satisfaction.",
          "When checking a loop, compare segment by segment against the key rather than glancing at the overall shape. Two loops can look similar while differing in one cell, and that cell is exactly the clue your eye skipped. For bridges, verify counts island by island first, then crossings, then connectivity last.",
        ],
      },
    ],
    faq: [
      {
        question: "Can two bridges cross each other?",
        answer: "No. Bridges in a finished network never cross. If a horizontal pair and a vertical pair would intersect, at most one of them can be drawn, and deciding which one is often the key deduction.",
      },
      {
        question: "May a loop touch itself at a dot?",
        answer: "No. Every dot on the loop has exactly two loop edges, which makes one closed ring. A crossing or a four-way dot would create branches or separate rings, both forbidden.",
      },
      {
        question: "What does a blank cell mean in a loop puzzle?",
        answer: "Nothing is required of it. Blank cells may end up with zero, one, two, three, or four loop edges around them; only numbered cells constrain the ring.",
      },
      {
        question: "Can a bridges island have more than four bridges to one neighbor?",
        answer: "No. At most two parallel bridges may join the same pair of islands, and bridges only run between nearest visible neighbors in a row or column.",
      },
      {
        question: "Why does my finished bridges network satisfy every number but still fail?",
        answer: "Usually connectivity. Two separate clusters can meet every island's count while remaining unjoined. Trace the whole network from one island; it must reach every other island without lifting your pencil.",
      },
    ],
    relatedSlugs: ["paper-puzzles-without-a-screen", "printing-browser-sheets-on-letter-and-a4"],
  },
  {
    id: "guide-number-path-kit",
    slug: "number-path-paper-guide",
    status: "published",
    title: "Number paths on paper: consecutive steps, anchors and dead ends",
    summary: "Place every number exactly once so consecutive values touch, work outward from printed anchors, and respect blocked cells. Practical guidance for the Number Path Kit.",
    section: "guides",
    kind: "guide",
    category: "Printable guides",
    tags: ["number path", "numbrix", "hidato", "consecutive numbers", "printable"],
    featured: false,
    publishedAt: "2026-12-29",
    updatedAt: "2026-12-29",
    seo: {
      title: "Number path puzzles on paper: anchors, steps and checking | NoCharge Guides",
      description: "Solve number paths by chaining outward from printed anchors, respecting side or corner steps as the sheet directs, and checking the finished 1 to N path.",
    },
    sections: [
      {
        heading: "Read the givens first",
        paragraphs: [
          "A number path puzzle gives you a grid, a few printed numbers, and one rule: write every number from 1 up to the size of the grid exactly once, so that consecutive numbers sit next to each other. The printed numbers are anchors. They never move, and every solution must pass through all of them in order.",
          "Before writing anything, read the anchors as a story. Note where 1 sits, where the largest number sits, and how the middle anchors are scattered between them. The distance between two anchors along the path is fixed by their values: if 7 and 11 are both printed, exactly three numbers lie between them, and the cells they occupy must form a short chain of the right length. Much of the puzzle is those chains, solved locally, meeting in the middle.",
          "Sheets in this kit vary the anchor count deliberately. A generous scattering makes a gentle introduction; a sparse one asks you to hold several chains in mind at once. The method below is the same either way: trust the anchors, extend them, and let the gaps close.",
        ],
      },
      {
        heading: "Follow the chain from both ends",
        steps: [
          "Find printed numbers that differ by one. They are already consecutive; the cells between them in value are neighbors in the grid, and the step between them is settled.",
          "Extend outward from each anchor. The number after a placed value must touch it, so list the empty neighbors of the current end of the chain before choosing.",
          "Work backward as well as forward. The number before an anchor is just as constrained as the number after it, and the two directions meet sooner than you expect.",
          "When two chains approach each other, count the gap. If exactly one empty cell separates number 14 from number 16, that cell is 15 whether it sits beside either end or not.",
        ],
        paragraphs: [
          "Bidirectional work matters because anchors split the puzzle into independent stretches. A stretch between two printed numbers has a fixed length, so its cells must make a path of exactly that many steps between two known endpoints. Short stretches often have only one possible route once the surrounding cells are accounted for, and solving them first removes whole regions from speculation.",
        ],
      },
      {
        heading: "Side steps versus corner steps",
        paragraphs: [
          "Two step rules appear in this family. In the side-step version — often called Numbrix-style — consecutive numbers must share a side. Diagonal touching does not count, which makes corners and edges powerful: a number in a corner has only two possible neighbors, and a chain squeezed along the border has few places to hide.",
          "In the corner-step version — Hidato-style — consecutive numbers may touch at a corner as well as along a side. Every sheet states which rule it uses, in its directions and in the guide prompts printed with the grid. Read that line before solving, because a path that is legal under one rule can be impossible under the other, and the givens are chosen for exactly one of them.",
          "When the rule allows corners, the puzzle breathes differently. Chains can slip diagonally past placed numbers, so dead-end reasoning must count diagonal neighbors as exits. The middle of a large grid becomes freer, while the corners keep their tight logic under either rule.",
        ],
      },
      {
        heading: "Respect dead ends",
        paragraphs: [
          "Every cell the path visits uses two of its connections — in and out — except the first and last cells, which use one. Run that logic in reverse and it becomes a solving tool: an empty cell with only one available neighbor can only be the final cell of the whole path, or the immediate next step of the chain currently touching it. If it is neither, a mistake has been made upstream.",
          "Corners deserve the same respect. A corner cell has two neighbors under the side rule and three under the corner rule. Filling a corner with a middle number of the chain commits both of its exits, which is legal but expensive; check the chain can afford it before writing. Printed anchors in corners are gifts for the same reason — they settle expensive cells for free.",
          "Blocked cells, where a sheet includes them, act as permanent walls. They hold no number, the chain never enters them, and cells beyond them may only be reached around. Treat them as outside the grid when counting neighbors, and remember that a blocked corner simply removes that corner from play.",
        ],
      },
      {
        heading: "Fill stretches, not guesses",
        paragraphs: [
          "The temptation on a sparse sheet is to speculate in the middle of nowhere. Resist it by filling stretches, the runs between anchors, in order of tightness. A stretch of length two between printed neighbors is nearly forced. A stretch that must cross the whole grid is a routing problem: sketch its likely corridor lightly, checking where it passes between anchors, then commit only where cells run out.",
          "Marking is cheap and erasing is cheaper. Small pencil candidates in empty cells — the two or three numbers a cell could still hold — turn vague suspicion into accountable reasoning. When a candidate in one cell contradicts a candidate in another, the contradiction itself usually names the correct placement in a third cell.",
          "Keep the chain's head and tail visible in your mind. At any moment there are exactly two open ends to extend (more, once you count backward from later anchors), and every empty cell must eventually join one of those ends without stranding the rest. If a region of empty cells touches no chain end, the path can never enter it — back up one step.",
        ],
      },
      {
        heading: "Check the finished path",
        steps: [
          "Confirm every number from 1 to the grid size appears exactly once, and that no printed anchor was overwritten or moved.",
          "Walk the path in order: 1 beside 2, 2 beside 3, and so on, obeying the sheet's step rule at every joint. Say each adjacency aloud where the chain turns a corner.",
          "Check the turns under the corner rule with suspicion. A diagonal step that almost touches its predecessor is the most common silent error on corner-step sheets.",
          "Confirm blocked cells, where present, stayed empty and that the chain never needed to pass through them.",
        ],
        paragraphs: [
          "The printed answer key shows the completed grid row by row. Compare against it number by number rather than row shapes: find the first value where your grid and the key disagree, then walk backward from that value to the last anchor you both share. The disagreement is almost always a single swapped step inside one stretch, and seeing it isolated teaches more than re-solving the whole sheet.",
        ],
      },
      {
        heading: "Choose a sheet and pace yourself",
        paragraphs: [
          "Small grids make good first sittings: the chain is short enough to hold in view, and the anchor logic shows itself without bookkeeping. Larger sheets reward the stretch-by-stretch method and punish improvisation less visibly — a wrong turn on a big grid can hide for many steps before a dead end exposes it.",
          "If a sheet stalls, put the pencil down at the last anchor pair you fully trust and re-read the step rule on the page. A surprising number of stuck sessions are rule slips — solving a corner-step sheet as if corners were forbidden, or the reverse. The directions travel with every sheet for exactly this reason.",
        ],
      },
    ],
    faq: [
      {
        question: "Can a number appear more than once in a number path?",
        answer: "No. Every number from 1 up to the number of playable cells appears exactly once, so the finished grid is a permutation in a single chain.",
      },
      {
        question: "Do consecutive numbers have to touch side by side?",
        answer: "It depends on the sheet. Side-step sheets require a shared side; corner-step sheets also allow diagonal touching. Each sheet states its rule in its directions — follow the one printed on yours.",
      },
      {
        question: "What are blocked cells?",
        answer: "Blocked cells are marked on some sheets and stay empty. The path never enters them, they hold no number, and the numbering runs from 1 to the count of unblocked cells.",
      },
      {
        question: "May the path branch or revisit a cell?",
        answer: "No. The numbers form one chain from 1 to the largest value. Each cell is used once, entered once, and left once, except the first and last cells which have a single path-neighbor.",
      },
      {
        question: "Why is there always a printed 1?",
        answer: "The start of the chain anchors the whole puzzle. Without a fixed 1, the same finished grid reversed would also solve the sheet, so the first cell is given to keep a single intended path.",
      },
    ],
    relatedSlugs: ["paper-puzzles-without-a-screen", "printing-browser-sheets-on-letter-and-a4"],
  },
];
