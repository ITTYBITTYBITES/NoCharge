import type { ArcadeItem } from '../schemas';
import { arcadeBatchEntries } from '../arcade-batch';
import { spatialArcadeEntries } from '../arcade-spatial';
import { batchOneArcadeEntries } from '../arcade-batch-one';
import { phase4cArcadeEntries } from '../arcade-phase4c';

const PUBLISHED_ON = '2026-11-16';

const inlineArcadeEntries: ArcadeItem[] = [
  {
    id: 'arcade-pattern-pairs',
    slug: 'pattern-pairs',
    status: 'published',
    title: 'Pattern Pairs',
    summary: 'Two compact memory games in one shell: Pattern Pairs with a timed board, and Memory Match as a calm seeded variant. Turn over two tiles, remember the symbols, and clear the board with as few moves as you can.',
    section: 'arcade',
    kind: 'arcade',
    category: 'Puzzle',
    tags: ['memory', 'puzzle', 'focus', 'quick play', 'single player', 'untimed', 'single session'],
    featured: true,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
    seo: {
      title: 'Pattern Pairs — a free browser memory game | NoCharge Arcade',
      description: 'Play Pattern Pairs and Memory Match in one free browser memory shell. Match eight symbol pairs, track moves and time, switch modes, and start another round instantly.',
    },
    moduleId: 'memory',
    moduleLoader: () => import('../../modules/arcade/Memory'),
    runtimeContract: 'nocharge-arcade-v1',
    h5Breakpoints: ['game-over'],
    relatedSlugs: ['focus-order-demo', 'reduced-motion-tester', 'a-local-first-workflow-for-browser-tools'],
    instructions: 'Choose Pattern Pairs or Memory Match at the top of the game, then choose two covered tiles at a time. A matching pair stays visible; a mismatch turns back over. Clear all eight pairs while keeping your move count low.',
    controls: ['Tap, click, or focus a tile and press Enter or Space.', 'Use New round to shuffle and restart.', 'Switch between Pattern Pairs and Memory Match with the mode buttons at the top; switching starts a fresh board in the other mode.', 'Your move count and elapsed time update as you play.'],
    documentation: {
      howToPlay: [
        'Pattern Pairs begins with sixteen covered tiles arranged in a square. Each of eight symbols appears twice. The Memory Match mode uses the same eight-pair board with a fixed seeded shuffle, a readable mismatch pause, and no clock. Reveal one tile, study its mark and position, then reveal a different tile to make one attempt. You do not need to finish an attempt quickly; the clock measures elapsed play rather than counting down.',
        'A matching pair remains visible and is removed from later choices. When the marks differ, both tiles stay open briefly before turning face down again. Use that short reveal to store two locations in memory. The next attempt can use a remembered tile even if the other choice is new.',
        'Continue until the eight pairs have been found. The board reports completed pairs, attempts, and elapsed time so the result is visible without interpreting color or animation. A new round replaces the current arrangement, clears its move and time totals, and shuffles the symbols again.',
      ],
      controls: [
        'Every tile is a labeled button. Tap or click a covered tile, or move keyboard focus to it and activate it with Enter or Space. The accessible name reports its position and whether its symbol is currently visible.',
        'Choose two different unmatched tiles for an attempt. While a mismatch is being shown, other tile buttons are temporarily unavailable; wait for the board to return before starting the next attempt.',
        'Choose New round to abandon the current arrangement and reset its counters. The elapsed clock begins with the first accepted tile, not when the page opens.',
      ],
      rulesAndScoring: [
        'An attempt consists of two distinct tile selections and adds one to the move count. The two symbols either match or do not; there is no partial credit for remembering one of them. A tile that already belongs to a found pair cannot be selected again, and choosing the same face-up tile twice does not create an attempt.',
        'The round ends when all eight symbol pairs are matched. The game displays the number of attempts and the time spent, but it does not rank a player, deduct points for a mistake, or impose a speed target. A completed board is the only natural game-over state; an unfinished board remains playable until New round is chosen.',
        'A mismatch reveal delay is there to make both symbols readable. It is not a penalty and does not change the score. If the browser tab becomes hidden or loses focus, the module pauses its clock and input; returning to the page resumes the same board rather than consuming a move.',
      ],
      tips: [
        'Use a consistent location vocabulary, such as row then column, instead of describing a card only by a nearby symbol. A repeatable scan makes it easier to connect a newly revealed mark with an earlier one.',
        'When a mismatch appears, give yourself a moment to encode both locations before choosing again. If one symbol is already known, pair it with the new tile as soon as the other location becomes available.',
        'The minimum possible result is eight attempts because there are eight pairs. That is a mathematical floor, not a speed challenge. A careful extra move is ordinary play, and there is no benefit to rushing through an uncertain choice.',
      ],
      relatedIntro: 'For more on predictable keyboard movement, reduced-motion preferences, and local browser behavior, explore these independently authored NoCharge resources.',
    },
  },
  {
    id: 'arcade-sum-sprint',
    slug: 'sum-sprint',
    status: 'published',
    title: 'Sum Sprint',
    summary: 'A one-minute mental-math challenge with four answer choices, a visible streak, and a fresh set of sums each round.',
    section: 'arcade',
    kind: 'arcade',
    category: 'Quick play',
    tags: ['math', 'arithmetic', 'quick play', 'brain break', 'single player', 'timed', 'single session'],
    featured: false,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
    seo: {
      title: 'Sum Sprint — a one-minute mental math game | NoCharge Arcade',
      description: 'Try Sum Sprint, a free one-minute browser game with generated addition and subtraction questions, a score, a streak, and touch-friendly controls.',
    },
    moduleId: 'sum-sprint',
    moduleLoader: () => import('../../modules/arcade/SumSprint'),
    runtimeContract: 'nocharge-arcade-v1',
    h5Breakpoints: ['game-over'],
    relatedSlugs: ['word-scoring', 'session-planner', 'a-local-first-workflow-for-browser-tools'],
    instructions: 'Start the round, solve each sum, and choose one of four answers before the minute ends. Correct answers add a point and extend your streak; a miss resets the streak.',
    controls: ['Tap or activate an answer button with Enter or Space.', 'Start a new 60-second round at any time.', 'Your score, streak, and remaining time are always visible.'],
    documentation: {
      howToPlay: [
        'A round lasts sixty seconds. Start it when you are ready, read the addition or subtraction prompt, and select the matching value from four choices. A new prompt appears after every accepted answer, so the task is to keep solving accurately while the same round clock continues.',
        'Correct answers increase the score and the current streak. An incorrect choice reveals the value of that problem and resets only the streak; it does not subtract points or end the session. Once the next prompt appears, continue with a clean choice rather than trying to repair the previous response.',
        'The display keeps score, streak, and seconds remaining together. When the timer reaches zero, the round stops and a result message appears. Starting again resets the round counters and creates a new question set; it does not continue the previous minute.',
      ],
      controls: [
        'Use Start 60-second round to begin. The four answer choices are standard buttons and work with touch, mouse, Enter, or Space when focused.',
        'Choose one answer for the current expression. Inputs are ignored until a round is active and while a page-visibility or browser-focus pause is in effect.',
        'Use Restart 60-second round to reset an active attempt, or Play again after time expires. The scoreboard remains visible while you answer.',
      ],
      rulesAndScoring: [
        'Each correct answer is worth one point. The streak counts consecutive correct responses and returns to zero after a wrong answer. The game has no negative score, lives, or per-question countdown; the only deadline is the visible one-minute round clock.',
        'Questions use addition and subtraction with non-negative results. Four distinct answer choices are generated for each prompt, including its correct result. The arithmetic is intentionally short enough to read at a glance, but the module does not claim to measure general mathematical ability or provide a curriculum score.',
        'The round ends when sixty seconds have elapsed or when the player deliberately restarts it. A natural H5 game-over callback is associated only with the elapsed-time result; choosing an answer, missing a question, or restarting is not an ad break. While the page is hidden or blurred, the timer is paused and resumes from the displayed remaining time.',
      ],
      tips: [
        'Read the operator and both values before scanning the choices. For subtraction, estimate whether the result should be close to zero or closer to the first value; for addition, use a quick tens adjustment to catch a choice that is clearly too large.',
        'Treat the streak as a separate signal from the score. One mistake resets consecutive accuracy but does not erase correct answers already earned, so the next question is a fresh opportunity rather than a reason to rush.',
        'If you need to stop, use Restart or leave the page; there is no saved round to recover. Compare your own results only under similar conditions, since generated questions vary and the module does not normalize a score by question difficulty.',
      ],
      relatedIntro: 'These NoCharge tools and guides cover a separate scoring formula, planning a short play session, and browser-local processing; they do not change this game’s answers or score.',
    },
  },
  {
    id: 'arcade-simon',
    slug: 'simon',
    status: 'published',
    title: 'Simon',
    summary: 'Watch a four-pad sequence, then repeat every cue in order. The sequence grows to twelve steps, with optional sound, readable pad names, and time to think between inputs.',
    section: 'arcade',
    kind: 'arcade',
    category: 'Sequence',
    tags: ['sequence', 'audio', 'recall', 'focus', 'quick play', 'single player', 'untimed', 'single session'],
    featured: false,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
    seo: {
      title: 'Simon — a calm pattern-memory game | NoCharge Arcade',
      description: 'Play a four-pad sequence memory game with optional Web Audio, clear labels, a slower cue setting, and a defined twelve-step finish in your browser.',
    },
    relatedSlugs: ['focus-order-demo', 'reduced-motion-tester', 'a-practical-guide-to-interface-contrast'],
    moduleId: 'simon',
    moduleLoader: () => import('../../modules/arcade/SimonSequence'),
    runtimeContract: 'nocharge-arcade-v1',
    h5Breakpoints: ['round-end', 'game-over'],
    instructions: 'Start a run, watch the pads cue one at a time, then repeat the complete sequence from its first cue. Each successful round adds one pad. A wrong pad ends the run; completing round twelve wins. Sound is optional and never starts before you enable it.',
    controls: [
      'Activate Begin run, then watch the labelled pads in sequence. A cue can be followed by silence; wait for the status to invite your response.',
      'Tap or click a pad, or move keyboard focus to one and press Enter or Space. Repeat the full sequence in order, not only its newest pad.',
      'Use Calm cues to lengthen the gaps and Sound to opt into local tones. The visibility and focus lifecycle pauses playback and input without changing the current sequence.',
      'Choose Next sequence after a correct round, Restart run at any time, or Play again after a win or mistake.',
    ],
    documentation: {
      howToPlay: [
        'A run begins with one cue on a four-pad panel. Watch which labelled pad becomes active, then wait until the game announces that input is ready. Select the same pad to answer the first cue. When the answer is correct, the round is complete and a new cue is added for the next sequence.',
        'Each new round starts its playback from the beginning. Your task is to reproduce every cue in the displayed order, including cues from earlier rounds. The sequence may repeat the same pad on neighboring steps; repeated cues still require separate activations.',
        'After a correct round, choose Next sequence when you are ready. There is no countdown during playback or while you decide. A wrong pad ends the current run, while a complete twelve-cue sequence is a win. Restart run makes a fresh attempt without keeping any pending timer from the previous one.',
      ],
      controls: [
        'Begin run and Play again are buttons. Each of the four pads is also a labeled button, so touch, mouse, and keyboard activation follow the same input path. Tab moves between available controls; Enter or Space activates the focused button.',
        'The Calm cues checkbox lengthens cue holds and the quiet intervals between them. It changes presentation timing only; it does not remove a cue, change its order, or extend the twelve-round target.',
        'Sound is off until explicitly enabled. When enabled, short tones are synthesized locally by Web Audio. Turning Sound off silences the module; no audio file, external player, or network stream is used.',
        'If the browser tab becomes hidden or loses window focus, the runtime pauses the current cue timer and suspends active audio. Returning to the page resumes the pending step with its remaining delay; the game does not skip ahead or accept hidden input.',
      ],
      rulesAndScoring: [
        'Round one contains one cue; each successful response below the target adds exactly one cue. The player always repeats the whole growing sequence. A selection during playback is unavailable, and only the next expected pad advances the input position.',
        'A wrong selection ends the run immediately and reveals a clear result message. Completing all twelve rounds is the winning terminal state. The game records the longest fully completed sequence during the current page visit; partial progress through a failed sequence does not count as a completed round.',
        'There is no speed bonus, penalty for waiting, or reward tied to audio. Calm cues and Sound do not alter the rules. `onRoundEnd` is raised only after a correct non-final sequence, and `onGameOver` only after a wrong input or the twelve-round win. Neither callback runs during cue playback or active player input.',
      ],
      tips: [
        'Name each pad using its visible word or icon, then make a short verbal or mental chunk. Two or three cues at a time are easier to retain than one long undifferentiated list, and the game leaves enough time to rehearse before responding.',
        'Keep repeated cues separate. A pattern such as Ring, Wave, Wave, Peak contains four activations even though two adjacent labels are the same. Do not collapse them into a single remembered event.',
        'Choose the slower cue setting if the standard display feels rushed, and turn sound on only if it helps your recall. The visual state and text labels remain available without audio, so sound is never the sole carrier of a cue.',
      ],
      relatedIntro: 'Use these separate NoCharge resources to explore keyboard focus order, reduced-motion behavior, and contrast review. They offer general interface guidance rather than clues to the current sequence.',
    },
  },  ];

export const arcadeCatalog: readonly ArcadeItem[] = [
  ...inlineArcadeEntries,
  ...arcadeBatchEntries,
  ...spatialArcadeEntries,
  ...batchOneArcadeEntries,
  ...phase4cArcadeEntries,
];
