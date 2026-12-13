import type { ArcadeItem } from './schemas';

export const spatialArcadeEntries: readonly ArcadeItem[] = [
  {
    "id": "arcade-warehouse-push",
    "slug": "warehouse-push",
    "status": "published",
    "title": "Warehouse Push",
    "summary": "Push crates onto goals in five original untimed warehouse puzzles. Use undo, restart, touch directions or keyboard movement; no account or download required.",
    "section": "arcade",
    "kind": "arcade",
    "category": "Spatial Puzzles",
    "tags": [
      "logic",
      "spatial reasoning",
      "untimed",
      "puzzle",
      "single player",
      "single session"
    ],
    "featured": false,
    "publishedAt": "2026-12-09",
    "updatedAt": "2026-12-09",
    "seo": {
      "title": "Warehouse Push | NoCharge Arcade",
      "description": "Push crates onto goals in five original untimed warehouse puzzles. Use undo, restart, touch directions or keyboard movement; no account or download required."
    },
    "moduleId": "warehouse-push",
    "moduleLoader": () => import('../modules/arcade/WarehousePush'),
    "runtimeContract": "nocharge-arcade-v1",
    "h5Breakpoints": [
      "game-over"
    ],
    "relatedSlugs": [
      "focus-order-demo",
      "touch-target-checker",
      "printing-browser-sheets-on-letter-and-a4"
    ],
    "instructions": "Move the worker with direction buttons or focused-board arrow keys. Push each crate onto a goal without pulling, crossing walls or pushing two crates at once. Undo a blocked plan or restart the current level.",
    "controls": [
      "All controls are native buttons or selects. Tab reaches the level selector, game board and action controls; Enter or Space activates the focused button. Keep focus inside the board when using its arrow-key shortcuts, since arrows elsewhere retain their normal browser behavior.",
      "Choose a numbered level to load its original arrangement, or use Restart level to repeat the currently selected puzzle with its move counter cleared. Undo restores the previous accepted action, including its counter values; it does not shuffle the board or advance to another level.",
      "Play at your own pace on a phone, tablet or desktop. There is no countdown, sound requirement, remote opponent or saved account. Switching away pauses input through the shared Arcade runtime, and returning keeps the current arrangement rather than starting over."
    ],
    "documentation": {
      "howToPlay": [
        "Warehouse Push places a worker, square crates and circular goal marks inside a small walled room. Move the worker one orthogonal square at a time using the four direction buttons or the arrow keys while the board is focused. The worker can stand on any empty floor or uncovered goal.",
        "To move a crate, stand immediately behind it and walk toward it. The crate advances one square only if the square beyond is empty and not a wall. You cannot pull a crate, push two together or move diagonally, so plan where the worker must stand before committing a delivery.",
        "Finish by placing every crate on a goal. A crate on a goal uses a distinct marked-square symbol, and the status reports completion in text. Five original arrangements introduce single-crate delivery, multiple independent targets, interior walls and the need to approach a box from another side."
      ],
      "controls": [
        "All controls are native buttons or selects. Tab reaches the level selector, game board and action controls; Enter or Space activates the focused button. Keep focus inside the board when using its arrow-key shortcuts, since arrows elsewhere retain their normal browser behavior.",
        "Choose a numbered level to load its original arrangement, or use Restart level to repeat the currently selected puzzle with its move counter cleared. Undo restores the previous accepted action, including its counter values; it does not shuffle the board or advance to another level.",
        "Play at your own pace on a phone, tablet or desktop. There is no countdown, sound requirement, remote opponent or saved account. Switching away pauses input through the shared Arcade runtime, and returning keeps the current arrangement rather than starting over."
      ],
      "rulesAndScoring": [
        "An accepted worker step adds one move. If that step also moves a crate, it adds one push as well. Walking into a wall or trying to push a crate against another obstruction changes neither counter nor arrangement. There are no speed points, lives or hidden penalties.",
        "Goals are ordinary traversable floor when empty. A delivered crate can still be moved before the puzzle is complete, but doing so may make its route back difficult. Completion freezes directional movement; Undo can reopen the previous position, and Restart level begins a fresh attempt.",
        "Crates stranded in corners are not automatically marked as a loss. You may inspect the board, undo as many accepted steps as the current attempt contains, or restart. The game reports a natural completion once per attempt, never for an ordinary step, undo, pause or level selection."
      ],
      "tips": [
        "Look for corners that do not contain goals. A crate pushed into such a corner cannot be pulled back, even if there is plenty of empty walking space elsewhere. Undo is intended for exploring exactly these consequences without needing to reload the entire page.",
        "Plan backward from a target: identify the last square a crate must occupy before reaching it, and then the square where the worker must stand to make that push. This checks access as well as the apparent geometric distance between a crate and its destination.",
        "Keep passageways open until you have delivered the boxes that need them. Solving the nearest target first is not always convenient when another crate must cross the same route. Compare possible delivery orders and use the separate push total to notice unnecessary repositioning."
      ],
      "relatedIntro": "The related tools explain focus order and touch target sizes, while the printing guide offers a separate screen-free activity workflow. These resources complement comfortable puzzle play; they do not contain walkthroughs, stored progress or hidden answers for these original levels."
    }
  },
  {
    "id": "arcade-pipe-connect",
    "slug": "pipe-connect",
    "status": "published",
    "title": "Pipe Connect",
    "summary": "Rotate straight and elbow pipes across five original boards to connect the labeled inlet and outlet. Untimed play, undo and keyboard-friendly controls.",
    "section": "arcade",
    "kind": "arcade",
    "category": "Spatial Puzzles",
    "tags": [
      "logic",
      "spatial reasoning",
      "untimed",
      "puzzle",
      "single player",
      "single session"
    ],
    "featured": false,
    "publishedAt": "2026-12-09",
    "updatedAt": "2026-12-09",
    "seo": {
      "title": "Pipe Connect | NoCharge Arcade",
      "description": "Rotate straight and elbow pipes across five original boards to connect the labeled inlet and outlet. Untimed play, undo and keyboard-friendly controls."
    },
    "moduleId": "pipe-connect",
    "moduleLoader": () => import('../modules/arcade/PipeConnect'),
    "runtimeContract": "nocharge-arcade-v1",
    "h5Breakpoints": [
      "game-over"
    ],
    "relatedSlugs": [
      "focus-order-demo",
      "touch-target-checker",
      "printing-browser-sheets-on-letter-and-a4"
    ],
    "instructions": "Rotate tiles clockwise to connect the upper-left west inlet to the lower-right east outlet. Openings must face each other across an edge. Unused tiles may stay disconnected; no timer or full-board coverage is required.",
    "controls": [
      "All controls are native buttons or selects. Tab reaches the level selector, game board and action controls; Enter or Space activates the focused button. Keep focus inside the board when using its arrow-key shortcuts, since arrows elsewhere retain their normal browser behavior.",
      "Choose a numbered level to load its original arrangement, or use Restart level to repeat the currently selected puzzle with its move counter cleared. Undo restores the previous accepted action, including its counter values; it does not shuffle the board or advance to another level.",
      "Play at your own pace on a phone, tablet or desktop. There is no countdown, sound requirement, remote opponent or saved account. Switching away pauses input through the shared Arcade runtime, and returning keeps the current arrangement rather than starting over."
    ],
    "documentation": {
      "howToPlay": [
        "Pipe Connect presents a five-by-five board of straight and elbow pipes. The inlet enters the upper-left tile through its west edge, and the outlet leaves the lower-right tile through its east edge. Rotate tiles to build a continuous route joining these two clearly labeled boundary positions.",
        "Each activation rotates one tile clockwise by a quarter turn. Neighboring tiles connect only when their openings face one another across a shared edge; diagonal contact and almost-touching corners never count. The board highlights the tiles currently reachable from the inlet and describes their directions in accessible labels.",
        "The objective is a connected inlet-to-outlet path, not filling the entire board with water. Spare tiles may remain disconnected and unused. Five deterministic boards are scrambled from known working paths, so restarting gives the same solvable arrangement rather than an untested random collection of pieces."
      ],
      "controls": [
        "All controls are native buttons or selects. Tab reaches the level selector, game board and action controls; Enter or Space activates the focused button. Keep focus inside the board when using its arrow-key shortcuts, since arrows elsewhere retain their normal browser behavior.",
        "Choose a numbered level to load its original arrangement, or use Restart level to repeat the currently selected puzzle with its move counter cleared. Undo restores the previous accepted action, including its counter values; it does not shuffle the board or advance to another level.",
        "Play at your own pace on a phone, tablet or desktop. There is no countdown, sound requirement, remote opponent or saved account. Switching away pauses input through the shared Arcade runtime, and returning keeps the current arrangement rather than starting over."
      ],
      "rulesAndScoring": [
        "Every accepted quarter turn adds one rotation to the counter. A straight pipe may look identical after two turns, but each turn is still an action. Undo reverses the last rotation and removes it from the count. No clock, scoring multiplier or minimum-move promise applies to these puzzles.",
        "The inlet tile must have a west opening and the outlet tile must have an east opening. Between them, the reachability check follows only reciprocal connections inside the board. A pipe pointing off another boundary does not wrap around to the opposite side or connect through empty space.",
        "When the reachable path includes the correctly oriented outlet, the game displays a solved message and freezes tile rotation. Undo can reopen the previous position. The shared runtime receives one completion callback per attempt; changing levels or experimenting with an incomplete path does not request a game-over break."
      ],
      "tips": [
        "Start by orienting the inlet so its west opening actually faces the source. Then inspect one neighboring tile at a time, checking that the outgoing edge of one tile matches the incoming edge of the next. A highlighted tile gives a useful checkpoint but does not guarantee the whole route is finished.",
        "Work backward from the outlet if the middle looks confusing. Its east opening must remain available for the exit, leaving exactly one other opening for the preceding tile. This makes the final approach easier to reason about than rotating unrelated pieces across the entire board.",
        "Not every pipe belongs in your solution. Concentrate on a plausible continuous route rather than trying to highlight all twenty-five tiles. Straight pieces cannot become corners, and elbows cannot become straight segments, so use piece shapes to rule out impossible turns before spending rotations."
      ],
      "relatedIntro": "The related tools explain focus order and touch target sizes, while the printing guide offers a separate screen-free activity workflow. These resources complement comfortable puzzle play; they do not contain walkthroughs, stored progress or hidden answers for these original levels."
    }
  }
];
