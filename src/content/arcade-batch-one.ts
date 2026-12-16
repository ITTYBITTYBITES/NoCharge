import type { ArcadeItem } from './schemas';
const sharedControls = [
  'Tap a labeled board button directly on a phone or tablet. On desktop use the mouse, or Tab to focus a control and Enter or Space to activate it. No drag gesture, precision swipe or hover-only action is required.',
  'Read the live status for the current player or puzzle result; ordinary actions never open an advertisement break. In local two-player games, use the optional handoff settings to pause between turns and choose whether to cover the shared board.',
  'Restart begins a fresh attempt without reloading the page. Leaving the browser pauses input, and returning keeps the same board. Full screen uses the shared Arcade stage; Escape exits its fallback layout without restarting the game.',
];
export const batchOneArcadeEntries: readonly ArcadeItem[] = [
  {
    id:'arcade-mancala', slug:'mancala', title:'Mancala', section:'arcade', kind:'arcade', status:'published', category:'Pass & Play strategy', tags:['board game','strategy','two player','pass and play', 'untimed', 'single session'], featured:false,
    publishedAt:'2026-12-09', updatedAt:'2026-12-09', summary:'Play two-player Kalah on a warm wooden board. Sow colorful stones, capture opposite pits and earn extra turns, with direct tap controls and automatic handoffs.',
    seo:{title:'Mancala — two-player Kalah | NoCharge Arcade',description:'Play local two-player Kalah with six pits per side, four stones per pit, automatic turn changes and touch-friendly controls. No account or remote opponent.'},
    moduleId:'mancala', moduleLoader:()=>import('../modules/arcade/Mancala'), runtimeContract:'nocharge-arcade-v1',h5Breakpoints:['game-over'],relatedSlugs:['touch-target-checker','focus-order-demo'],
    instructions:'Share one device with another player. Choose a nonempty pit on your side to sow its stones. When a turn changes, use the handoff screen if enabled; finishing in your own store earns an extra turn.', controls:sharedControls,
    documentation:{
      howToPlay:[
        'This is Kalah, a particular member of the mancala family, for exactly two people sharing one device. Each player begins with six small pits containing four stones apiece and an empty store. On wide boards Player 1 uses the lower row and right store; Player 2 uses the upper row and left store. On phones the board turns into two columns: Player 1 sows down the left toward the bottom store and Player 2 up the right toward the top store. There are forty-eight stones altogether.',
        'Tap any nonempty pit belonging to the active player. Its contents are lifted and distributed one at a time along the lower row toward the right, then along the upper row toward the left. Include your own store in this circuit, but skip the other player’s store. Large handfuls may travel around the board more than once.',
        'Watch the current-player status after each completed move. Normally control transfers to the other person; when the handoff screen is enabled, they confirm readiness before choosing their next pit. If the final stone lands in your store you play again, unless the move ends the game. The final landing pit is highlighted as a reminder of the completed action.',
      ],
      controls:sharedControls,
      rulesAndScoring:[
        'If your last stone lands in a previously empty pit on your own side, and the opposite pit contains stones, capture those opposing stones together with your landing stone into your store. Empty opposite pits produce no capture. The opposite pairs are the pits facing each other across the board, not neighbors along the same row.',
        'The game ends as soon as either player’s six small pits are empty following a move. Sweep all stones remaining in the other row into that row owner’s store. Compare the two stores: the higher total wins, and equal totals are a draw. The combined store score must then be forty-eight; ordinary pit selections never award extra points.',
        'You cannot select an empty pit, the opponent’s pit or a store. Those choices are disabled and do not consume a turn. There is no clock, artificial opponent, network match or purchase. Restart deliberately returns to the original four-stones-per-pit arrangement, clears the move count and gives Player 1 the opening move again.',
      ],
      tips:[
        'Count forward before choosing a pit. At the opening, Player 1’s third pit contains exactly enough stones to finish in the right store and earn another turn. A tempting store finish can change the contents of neighboring pits, so recalculate instead of assuming the same sequence remains available.',
        'Inspect empty pits on your own side and the occupied pits opposite them. They can create capture opportunities, but only if your final stone lands in the empty pit. An intermediate stone arriving there does not capture anything. The displayed pit totals are more reliable than counting the decorative pebble illustrations.',
        'Near the end, compare the stores and remaining rows before clearing your side. Ending the game immediately sweeps the other player’s remaining stones into their store, which can reverse a narrow lead. Preserve options when useful, but remember that every legal move must begin from a nonempty pit on the active side.',
      ],
      relatedIntro:'Touch Target Checker and Focus Order Demo explain the input conventions used around this shared board. They are separate tools rather than extra game steps: you never need to open them, register an account or confirm the next player before continuing a Kalah round.',
    },
  },
  {
    id:'arcade-slitherlink',slug:'slitherlink',title:'Slitherlink',section:'arcade',kind:'arcade',status:'published',category:'Logic puzzle',tags:['logic','deduction','loop','single player', 'untimed', 'single session'],featured:false,publishedAt:'2026-12-09',updatedAt:'2026-12-09',
    summary:'Solve three original pocket-sized loop puzzles. Join dots, satisfy every numbered cell and build one continuous loop with touch-friendly line and cross controls.',
    seo:{title:'Slitherlink — Pocket Loops | NoCharge Arcade',description:'Solve three original two-by-three Slitherlink puzzles. Draw one closed loop, match every clue and mark unused edges with crosses. Free untimed solo play.'},
    moduleId:'slitherlink',moduleLoader:()=>import('../modules/arcade/Slitherlink'),runtimeContract:'nocharge-arcade-v1',h5Breakpoints:['game-over'],relatedSlugs:['touch-target-checker','focus-order-demo'],
    instructions:'Tap an edge to cycle blank, line, cross and blank again. Surround each numbered cell with exactly that many lines, and connect all drawn lines into one closed loop without branches.',controls:sharedControls,
    documentation:{
      howToPlay:[
        'Pocket Loops offers three original, compact Slitherlink boards for one player. Each board contains two rows and three columns of numbered cells, with dots at their corners. Choose a puzzle from the selector, then inspect its clues before drawing. There is no timer, score race, opponent or requirement to solve the boards in sequence.',
        'Activate a gap between adjacent dots to cycle through three marks: blank, a solid line and a cross. Activate it again to return to blank. A line belongs to the intended loop; a cross is a pencil-style reminder that an edge should remain unused. Crosses are optional, so an undecided blank does not have to be filled merely to finish.',
        'A clue gives the exact number of surrounding lines required by that cell. Shared edges count toward both neighboring cells. Completion requires every clue to match and all selected lines to form exactly one closed loop. The solved board remains visible until you restart or select another puzzle, allowing you to inspect the finished shape.',
      ],controls:sharedControls,
      rulesAndScoring:[
        'A valid loop gives each participating dot exactly two incident lines. Dots outside the loop have none. A loose endpoint, a branch with three lines or two disconnected closed shapes is invalid even if nearby numbers happen to match. Lines run only between adjacent dots and cannot cross diagonally through the middle of a numbered cell.',
        'A zero forbids all four surrounding edges. A three requires all but one. Numbers are not instructions to fill cells, and the loop does not need to surround every numbered square. An overfilled clue is double-underlined as a local warning; the interface does not reveal the solution or reject exploratory marks while you reason.',
        'There are no points or penalties for changing your mind. The status counts current lines, not lifetime attempts, and completion is a single natural game-over boundary per attempt. Restart clears all marks on the selected puzzle. Changing puzzles also clears the previous board; progress is local to the current page and is not saved to an account.',
      ],tips:[
        'Begin with zero clues, because every edge around a zero can be crossed immediately. Then inspect adjacent high clues: a neighboring three must use its other available edges. Work outward from these forced facts, revisiting a cell whenever a shared boundary changes what remains possible.',
        'Check dots as well as cells. Once two lines meet at a dot, every other edge touching that dot must stay unused. If a dot already has one line and only one remaining possible continuation, that continuation is forced. This vertex reasoning often supplies information that the cell totals alone do not expose.',
        'Avoid closing a small loop too early when other clues still require lines elsewhere. Two independent rings are never accepted as a solution. These small boards are intended for careful inspection: use the cross mark to record exclusions, and cycle an accidental line back through cross to blank rather than restarting the entire puzzle.',
      ],relatedIntro:'Focus Order Demo describes keyboard navigation, while Touch Target Checker helps explain generous interaction areas around narrow-looking edges. Both are optional companion tools. The puzzle itself runs locally with labeled native buttons and has no dependency on either tool or an external solver.',
    },
  },
];
