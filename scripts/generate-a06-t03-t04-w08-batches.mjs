// Builds the Prompt 3 leaf expansion: A06 Drawing & Observation, T03 Fleet Grid Games,
// T04 Hangman & Letter Guessing and W08 Poetry Writing. Each family adds 19 original sheets
// to the seed that already ships, so every leaf reaches 20 live sheets. The committed JSON is
// the source of truth for the TypeScript wrapper; run with --check to fail when it is stale.
import { readFileSync, writeFileSync } from 'node:fs';

const OUT = new URL('../src/content/leaf-expansion-batch.json', import.meta.url);
const CHECK = process.argv.includes('--check');
const PLAN = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));

const ART = 'Art & Design';
const GAMES = 'Tabletop & Game Night';
const WORDS = 'Words & Language';
const LAYOUT_NOTE = 'Print on US Letter or A4 with the browser print dialog set to 100% scale.';

const panel = (columns, captions) => ({ type: 'panels', columns, captions });
const sketch = (style, caption, sample) => ({ type: 'workspace', style, caption, ...(sample ? { sample } : {}) });
const form = (sections) => ({ type: 'form', sections });
const section = (heading, columns, rows, labels) => ({ heading, columns, rows, ...(labels ? { labels } : {}) });

// ---------- A06 Drawing & Observation Prompts (art, sheetType worksheet) ----------
const A06 = [
  ['A06-02', 'drawing-prompts-observe-one-object-from-three-angles', 'Observe one object from three angles', 'Draw one everyday object from a front, side and top view in three framed boxes, then note what each angle hides.',
    ['Choose an object with a clear front, such as a mug, a lamp or a shoe.', 'Draw the front view first. Keep the outline and skip the shading.', 'Walk around the object and draw the side view in the middle box.', 'Look down and draw the top view. Mark where the handle or opening sits.', 'Write one sentence about the detail that only one view shows.'],
    panel(3, ['Front view', 'Side view', 'Top view'])],
  ['A06-03', 'drawing-prompts-draw-an-object-using-basic-shapes', 'Draw an object using basic shapes', 'Build a simple object from circles, squares and triangles in a warm-up grid before adding contour and detail.',
    ['Pick a cup, a boot or a pear and sketch its largest shape first.', 'Add two smaller shapes for the handle, base or stem.', 'Lightly erase the construction lines once the shape reads clearly.', 'Draw the same object again using only one continuous outline.', 'Check that the object sits level inside its square.'],
    sketch('square', 'Warm-up grid: build the object from simple shapes')],
  ['A06-04', 'drawing-prompts-compare-two-object-silhouettes', 'Compare two object silhouettes', 'Fill two solid silhouettes, then compare their width, height and outline to see which shape is easier to identify.',
    ['Choose two objects with different outlines, such as a bottle and a bowl.', 'Fill each silhouette in solid pencil with no inner detail.', 'Compare the two shapes by width, height and tallest point.', 'Trace the outline of each one in the edge boxes to see what changed.', 'Write which silhouette you could identify faster, and why.'],
    panel(2, ['Silhouette A: solid fill', 'Silhouette B: solid fill', 'Edge check: A', 'Edge check: B'])],
  ['A06-05', 'drawing-prompts-sketch-a-room-corner-perspective', 'Sketch a room corner perspective', 'Set a horizon line, then place the corner, floor edge and furniture so the room recedes from the viewer.',
    ['Draw a horizon line across the top third of the first box.', 'Mark one vanishing point on the horizon, then draw the floor edge toward it.', 'Draw the wall corner as a vertical line that stays straight.', 'Place a table or chair so its nearest edge is larger than its far edge.', 'Check the final box: do all the floor lines meet the same point?'],
    panel(3, ['Horizon line first', 'Corner and floor edge', 'Furniture in the room'])],
  ['A06-06', 'drawing-prompts-draw-overlapping-objects-clearly', 'Draw overlapping objects clearly', 'Show one object in front of another by drawing the back shape first and then stopping its lines where the front shape begins.',
    ['Pick two objects that can overlap, such as a book on a plate or a jar behind a spoon.', 'Draw the back object completely in the first box.', 'Draw the front object over it in the second box and leave out the hidden lines.', 'Join the two shapes in the third box, erasing any line that should be hidden.', 'Shade only the front object so the overlap reads at a glance.'],
    panel(3, ['Back shape first', 'Front shape next', 'Edge where they meet'])],
  ['A06-07', 'drawing-prompts-explore-four-pencil-values', 'Explore four pencil values', 'Make four value patches from palest to darkest, then use them to shade a simple sphere.',
    ['Shade the first patch with the lightest pressure you can still see.', 'Build each next patch one step darker, using the same pencil.', 'Keep the four patches side by side so the steps can be compared.', 'Shade a ball using the light side, the mid tone and the shadow patch.', 'Leave the highlight as bare paper and name where it falls.'],
    panel(2, ['Value 1: palest tint', 'Value 2: light', 'Value 3: mid tone', 'Value 4: darkest'])],
  ['A06-08', 'drawing-prompts-draw-texture-without-outlining-every-detail', 'Draw texture without outlining every detail', 'Suggest bark, stone, fur or fabric with dots, dashes and hatching rather than tracing each bump.',
    ['Choose one surface you can touch, such as bark, a knitted scarf or a stone.', 'Fill the first patch with dots that get closer where the surface is darker.', 'Use short dashes in the second patch to follow the direction of the grain or fibre.', 'Hatch the third patch with crossing lines to show a shadowed bend.', 'Write which mark gave the best sense of texture.'],
    sketch('dots', 'Texture study: dots, dashes and hatching')],
  ['A06-09', 'drawing-prompts-describe-an-object-with-contour-lines', 'Describe an object with contour lines', 'Draw the edges of an object with single continuous lines that follow its form, without lifting the pencil.',
    ['Choose a hand-sized object with a clear top and side, such as a shoe, a fruit or a tool.', 'Place your pencil on one edge and move slowly without looking at the paper.', 'Draw one continuous line around the outer edge, then add the inner edges the same way.', 'Stop when the outline looks wrong and start a new blind contour in the next row.', 'Compare the blind drawing with the object and circle the line that describes it best.'],
    sketch('ruled', 'Contour study: one unbroken line per edge')],
  ['A06-10', 'drawing-prompts-sketch-an-invented-useful-tool', 'Sketch an invented useful tool', 'Design a tool for a small everyday job, show it in use, then label the parts that make it work.',
    ['Name a small job that happens every day, such as opening tins or sorting cables.', 'Draw the tool in use in the first box, with a person or a hand in the scene.', 'Label three parts in the second box and say what each one does.', 'Draw the grip or handle in the third box at a larger size.', 'Write one reason the tool would be easy to clean or store.'],
    panel(3, ['Tool in use', 'Labelled parts', 'Handle and grip'])],
  ['A06-11', 'drawing-prompts-draw-a-scene-using-only-straight-lines', 'Draw a scene using only straight lines', 'Build a complete landscape or street scene from ruler-style straight lines, with no freehand curves.',
    ['Draw the horizon as one straight line across the grid.', 'Add roofs, paths and fences using only angled straight lines.', 'Build a tree from a triangle or a rectangle with straight edges.', 'Add a sky band with parallel straight lines for clouds.', 'Name the one place where straight lines made the scene look most convincing.'],
    sketch('square', 'Straight-line scene: horizon, roofs and paths')],
  ['A06-12', 'drawing-prompts-draw-a-scene-using-only-curves', 'Draw a scene using only curves', 'Create a soft landscape of hills, leaves and clouds using arcs and loops, with no straight edges.',
    ['Draw the horizon as a long, gentle arc across the page.', 'Build a hill with one rounded outline that meets the horizon at both ends.', 'Draw clouds as connected loops of different sizes.', 'Add leaves on a branch using curved strokes only.', 'Write which part of the scene looks calmest, and which curve made it so.'],
    sketch('dots', 'Curved-line scene: hills, leaves and clouds')],
  ['A06-13', 'drawing-prompts-create-a-focal-point-with-contrast', 'Create a focal point with contrast', 'Use one dark, detailed area and a calm light field to pull the eye to one place in three small thumbnails.',
    ['Make three thumbnails of the same simple scene, each with a different focal point.', 'In the first thumbnail, put the darkest value and most detail on the left.', 'In the second thumbnail, place the focal point at the centre of the page.', 'In the third thumbnail, move it to the right third and keep the rest light.', 'Circle the thumbnail where the eye lands first and say why.'],
    panel(3, ['Thumbnail: focal point left', 'Thumbnail: focal point centre', 'Thumbnail: focal point right third'])],
  ['A06-14', 'drawing-prompts-compare-high-and-low-viewpoints', 'Compare high and low viewpoints', 'Draw the same object from above and from the table height, then compare what changes in size and overlap.',
    ['Choose a tall object, such as a chair, a bottle or a plant.', 'Sit at table height and draw the object from the front in the first box.', 'Stand over the object and draw the same view from above in the second box.', 'Mark which parts become smaller or disappear in the high view.', 'Write what the low viewpoint makes feel larger or more important.'],
    panel(3, ['High viewpoint', 'Low viewpoint', 'What changed'])],
  ['A06-15', 'drawing-prompts-draw-positive-and-negative-space', 'Draw positive and negative space', 'Draw a shape by looking at the gaps around it, then compare the object shape with the empty shape it leaves behind.',
    ['Pick an object with a clear gap, such as a chair back, a tree with branches or a fence.', 'Shade the object itself in the first box, leaving the background white.', 'Shade only the empty space around the object in the second box.', 'Compare the two drawings and check that each shape fits the other.', 'Write one edge that was easier to see as a gap than as an object.'],
    panel(3, ['Positive: the object', 'Negative: the space around it', 'Combined check'])],
  ['A06-16', 'drawing-prompts-sketch-a-plant-without-picking-it', 'Sketch a plant without picking it', 'Draw a plant where it grows, noting the stem, leaf order and where the light falls, without removing any part of it.',
    ['Sit near a plant, a weed or a potted herb and draw only what you can see from there.', 'Draw the main stem first, letting it bend where it actually bends.', 'Place leaves in the order they grow from the stem, not in a symmetrical pattern.', 'Shade the side of the leaves that faces away from the light.', 'Leave the plant where it is and write one thing you noticed that a photo would miss.'],
    sketch('square', 'Plant sketch: stem, leaf order and light')],
  ['A06-17', 'drawing-prompts-design-an-original-tiny-creature', 'Design an original tiny creature', 'Invent a small creature, then show its body shape, how it moves and the habitat where it lives.',
    ['Give your creature one body shape that is not an animal you already know.', 'Draw its body from the side in the first box, with three distinct features labelled.', 'Show how it moves in the second box, with arrows or motion lines.', 'Draw the habitat in the third box, including one object that tells the reader where it lives.', 'Write its name and one habit in a single line below the boxes.'],
    panel(3, ['Body shape', 'Movement', 'Habitat'])],
  ['A06-18', 'drawing-prompts-show-movement-in-three-sketches', 'Show movement in three sketches', 'Capture a single movement in three poses, so the path from start to finish is clear without words.',
    ['Choose a short action, such as a jump, a throw, a stretch or a sip from a mug.', 'Draw the start pose in the first box, keeping the body balanced and simple.', 'Draw the middle pose with the body off-centre to suggest speed.', 'Draw the end pose and compare the three poses by head and foot position.', 'Add one motion line to the middle pose and remove it from the others.'],
    panel(3, ['Start pose', 'Middle pose', 'End pose'])],
  ['A06-19', 'drawing-prompts-draw-the-same-scene-at-two-scales', 'Draw the same scene at two scales', 'Draw a single scene first as a wide view, then as a close view of one detail, and note what you chose to leave out.',
    ['Pick a scene with at least three things in it, such as a shelf, a window or a garden bed.', 'Draw the whole scene in the first box with every main item visible.', 'Choose one item and draw it larger in the second box, adding detail the wide view left out.', 'Write what you dropped from the close view and why it no longer fitted.', 'Compare the two boxes and mark the one that tells a clearer story.'],
    panel(3, ['Wide view: whole scene', 'Close view: one detail', 'What you chose to leave out'])],
  ['A06-20', 'drawing-prompts-revise-an-unclear-composition', 'Revise an unclear composition', 'Look at a crowded first layout, then make two revisions that move, crop or simplify the shapes until the subject reads clearly.',
    ['Draw a crowded first layout with at least five shapes competing for attention.', 'In the second box, remove two shapes and enlarge the main subject.', 'In the third box, crop the edges so the subject sits off-centre.', 'Mark the box where the subject is easiest to find within a second.', 'Write one change that you would keep and one you would not.'],
    panel(3, ['Original layout', 'Revision one', 'Revision two'])],
];

// ---------- T03 Fleet Grid Games (games, sheetType battleship) ----------
const RAW_LEGEND = ['X = hit on a ship', 'O = miss', 'S = ship sunk (write its name)'];
const T03 = [
  ['T03-02', 'fleet-games-5x5-first-fleet-game', 'Fleet Grid Games: 5x5 first fleet game', 'A short first match on a 5x5 grid with two ships, a shot tracker and simple column and row calls.',
    { size: 5, boards: 1, ships: [['Cruiser', 3], ['Patrol boat', 2]], trackerRows: 12 },
    ['Place the Cruiser (3 squares) and the Patrol boat (2 squares) in straight lines, without overlap.', 'Take turns calling a square such as B3. Your opponent answers hit, miss or sunk.', 'Mark each call on the shot tracker and on your own note of the board.', 'The first player to sink both ships wins the round.']],
  ['T03-03', 'fleet-games-6x6-three-ship-game', 'Fleet Grid Games: 6x6 three-ship game', 'A 6x6 board with three ships and a shot tracker, a good step between the first game and the full coordinate match.',
    { size: 6, boards: 1, ships: [['Cruiser', 3], ['Submarine', 3], ['Destroyer', 2]], trackerRows: 14 },
    ['Each player hides three ships on a 6x6 grid, keeping them straight and separate.', 'Call one square per turn, using a letter for the column and a number for the row.', 'Record every shot in the tracker with its result before the next call.', 'Play until all three ships are sunk. Count the shots used and compare the total.']],
  ['T03-04', 'fleet-games-7x7-mixed-fleet-game', 'Fleet Grid Games: 7x7 mixed fleet game', 'A 7x7 match with four ships of mixed length, so each placement needs a little more planning.',
    { size: 7, boards: 1, ships: [['Battleship', 4], ['Cruiser', 3], ['Submarine', 3], ['Destroyer', 2]], trackerRows: 16 },
    ['Place a 4-square Battleship first, then the others, leaving at least one empty square between ships.', 'Call squares in turn and mark each answer in the tracker.', 'When a ship is sunk, write its name in the roster and in the shot tracker.', 'The winner is the player who sinks all four ships first.']],
  ['T03-05', 'fleet-games-8x8-standard-coordinate-game', 'Fleet Grid Games: 8x8 standard coordinate game', 'The classic five-ship fleet on an 8x8 board with the full legend, roster and shot tracker for a two-player match.',
    { size: 8, boards: 1, ships: [['Carrier', 5], ['Battleship', 4], ['Cruiser', 3], ['Submarine', 3], ['Destroyer', 2]], trackerRows: 20 },
    ['Hide the five ships on the grid: Carrier 5, Battleship 4, Cruiser 3, Submarine 3 and Destroyer 2.', 'Take turns calling a square. Answer hit, miss or sunk, then mark the answer.', 'Use the roster to track the hit squares for each ship.', 'The first player to sink all five ships wins. Note the winning shot count.']],
  ['T03-06', 'fleet-games-10x10-extended-coordinate-game', 'Fleet Grid Games: 10x10 extended coordinate game', 'A 10x10 extended match with six ships, a wider board and a longer shot tracker for players who have finished smaller grids.',
    { size: 10, boards: 1, ships: [['Carrier', 5], ['Battleship', 4], ['Cruiser', 3], ['Submarine', 3], ['Destroyer', 2], ['Patrol boat', 2]], trackerRows: 24 },
    ['Place six ships on the 10x10 grid, keeping each one straight and separated by at least one square.', 'Use letters A to J for columns and numbers 1 to 10 for rows when you call a square.', 'Keep the shot tracker up to date so you can review the match afterward.', 'Pause after every ten shots and count which ships still have unhit squares.']],
  ['T03-07', 'fleet-games-letter-and-number-coordinate-introduction', 'Fleet Grid Games: Letter-and-number coordinate introduction', 'A gentle 6x6 introduction to reading coordinates, with a short roster and a legend that spells out each call.',
    { size: 6, boards: 1, ships: [['Patrol boat', 2], ['Destroyer', 2], ['Cruiser', 3]], trackerRows: 10 },
    ['Read every coordinate as column first, then row: C4 means column C, row 4.', 'Call a square out loud before you mark it in the tracker, then answer hit, miss or sunk.', 'Practise on your own board by naming the square under each ship before you place it.', 'Once you can call three squares in a row without a mistake, begin a full match.']],
  ['T03-08', 'fleet-games-no-touching-fleet-variant', 'Fleet Grid Games: No-touching fleet variant', 'An 8x8 variant where ships may not touch, even at a corner, which makes every placement a clear, separate decision.',
    { size: 8, boards: 1, ships: [['Carrier', 5], ['Cruiser', 3], ['Submarine', 3], ['Destroyer', 2]], trackerRows: 18 },
    ['Place every ship so no two ships share an edge or a corner.', 'Before the first shot, each player checks the other player\'s layout by reading the coordinates aloud.', 'Call squares in turn and record each answer in the tracker.', 'If a ship is sunk, cross its name off the roster and keep playing.']],
  ['T03-09', 'fleet-games-touching-allowed-fleet-variant', 'Fleet Grid Games: Touching-allowed fleet variant', 'The same 8x8 fleet with the touching rule relaxed, so ships may sit side by side and the hunt becomes denser.',
    { size: 8, boards: 1, ships: [['Carrier', 5], ['Cruiser', 3], ['Submarine', 3], ['Destroyer', 2]], trackerRows: 18 },
    ['Ships may touch along an edge but may not overlap. Diagonal contact is allowed.', 'Call one square per turn and mark every answer in the tracker.', 'Expect neighbouring hits. Mark each adjacent hit before calling again.', 'The player who sinks all ships first wins; a tie is decided by fewer total shots.']],
  ['T03-10', 'fleet-games-equal-size-ships-variant', 'Fleet Grid Games: Equal-size ships variant', 'A 7x7 match where every ship has the same length, so the only difference between fleets is where they sit.',
    { size: 7, boards: 1, ships: [['Ship one', 3], ['Ship two', 3], ['Ship three', 3], ['Ship four', 3]], trackerRows: 16 },
    ['Every ship in this fleet is exactly three squares long. Name them one, two, three and four on the roster.', 'Place all four ships so none overlap and each stays straight.', 'Call squares in turn. Answer hit, miss or sunk, and mark the tracker for each shot.', 'Because the ships are equal, use the roster order to decide who calls first in a rematch.']],
  ['T03-11', 'fleet-games-single-long-ship-hunt', 'Fleet Grid Games: Single long ship hunt', 'A single six-square ship on an 8x8 grid, a focused hunt where every call is a search for one long line.',
    { size: 8, boards: 1, ships: [['Long ship', 6]], trackerRows: 14 },
    ['Hide one six-square ship on the 8x8 grid, either horizontal or vertical.', 'Call squares in turn. Once you score a hit, keep calling along that line until the ship sinks.', 'Mark every hit in the tracker and note the direction once you know it.', 'The hunter wins by sinking the ship in the fewest shots.']],
  ['T03-12', 'fleet-games-two-player-mirrored-board-pack', 'Fleet Grid Games: Two-player mirrored board pack', 'Two boards per player: one shows your own fleet, the other records shots fired, so both players keep matched records.',
    { size: 8, boards: 2, ships: [['Carrier', 5], ['Battleship', 4], ['Cruiser', 3], ['Submarine', 3], ['Destroyer', 2]], trackerRows: 18 },
    ['Use the left board for your own fleet and the right board for shots you fire.', 'Write each call on the right board and the answer in the tracker at the same time.', 'Mirror your fleet on your opponent\'s copy only after the match is over.', 'Compare the two boards at the end to see where each fleet was hidden.']],
  ['T03-13', 'fleet-games-three-round-fleet-match-sheet', 'Fleet Grid Games: Three-round fleet match sheet', 'A 7x7 three-round match with a separate board for each round, so you can keep score across three games.',
    { size: 7, boards: 2, ships: [['Battleship', 4], ['Cruiser', 3], ['Destroyer', 2]], trackerRows: 12 },
    ['Play three rounds, swapping who hides the fleet at the start of each round.', 'Use the left board to hide your fleet. Use the right board to record shots fired.', 'Record how many shots each round took in the tracker.', 'The player with the most rounds won is the match winner. Ties go to the lowest total shots.']],
  ['T03-14', 'fleet-games-hidden-obstacle-fleet-variant', 'Fleet Grid Games: Hidden obstacle fleet variant', 'A 7x7 variant with four squares marked as obstacles before placement, so ships must fit around blocked water.',
    { size: 7, boards: 1, ships: [['Cruiser', 3], ['Submarine', 3], ['Destroyer', 2], ['Patrol boat', 2]], trackerRows: 14, obstacles: 4 },
    ['Before placing ships, each player marks four obstacle squares with an X. Show the other player the obstacle count only.', 'Ships may not cover an obstacle square and may not touch the board edge while still fitting.', 'Call squares in turn. Obstacle squares answer miss and cannot be sunk.', 'Record the answers in the tracker. The first to sink every ship wins.']],
  ['T03-15', 'fleet-games-limited-shot-planning-exercise', 'Fleet Grid Games: Limited-shot planning exercise', 'A 7x7 planning puzzle: you have a fixed shot budget, so each call must narrow the fleet search instead of guessing.',
    { size: 7, boards: 1, ships: [['Cruiser', 3], ['Destroyer', 2]], trackerRows: 10 },
    ['Your shot budget is ten calls. Plan the first three before you start, based on where ships usually fit.', 'Mark every call in the tracker, along with the square\'s row or column group.', 'After each answer, cross out the squares that cannot hold a ship from your plan.', 'If the budget runs out before the fleet is sunk, count the ships you found and score the attempt.']],
  ['T03-16', 'fleet-games-coordinate-call-accuracy-practice', 'Fleet Grid Games: Coordinate call accuracy practice', 'A 6x6 practice board for calling squares accurately, with a tracker that checks each call against the grid.',
    { size: 6, boards: 1, ships: [['Cruiser', 3], ['Patrol boat', 2]], trackerRows: 12 },
    ['Call each square in column-then-row order, such as D5, and say the name before marking it.', 'Your partner checks the call against the grid and writes a tick in the Result column when it matches.', 'Any call that names the wrong square loses a point. Keep a running total.', 'Swap roles after twelve calls and compare your accuracy scores.']],
  ['T03-17', 'fleet-games-record-and-analyze-a-completed-hunt', 'Fleet Grid Games: Record and analyze a completed hunt', 'After a match on an 8x8 grid, use the tracker to review which calls were efficient and where the fleet was hiding.',
    { size: 8, boards: 2, ships: [['Carrier', 5], ['Battleship', 4], ['Cruiser', 3]], trackerRows: 20 },
    ['Record every call from a finished match in the tracker, in the order it was made.', 'On the right board, shade the squares that were hit and circle the ones that were misses.', 'Count how many calls landed on ship squares. Write that count as a fraction of all calls.', 'Write one call you would change next time and explain why the grid suggested it.']],
  ['T03-18', 'fleet-games-design-a-legal-fleet-layout', 'Fleet Grid Games: Design a legal fleet layout', 'Plan a legal fleet on an 8x8 grid, following every placement rule, before you show it to a partner.',
    { size: 8, boards: 1, ships: [['Carrier', 5], ['Battleship', 4], ['Cruiser', 3], ['Submarine', 3], ['Destroyer', 2]], trackerRows: 0 },
    ['Place the Carrier first, in one straight line with at least one square of space around it.', 'Place the Battleship next, then the Cruiser, Submarine and Destroyer, each separated from the others.', 'Check every ship by counting its squares against the roster length.', 'Circle the layout you think is hardest to find and write one sentence explaining why.']],
  ['T03-19', 'fleet-games-check-an-illegal-fleet-layout', 'Fleet Grid Games: Check an illegal fleet layout', 'Audit a fleet that breaks one or more placement rules, then mark each rule that the layout breaks.',
    { size: 6, boards: 1, ships: [['Cruiser', 3], ['Submarine', 3], ['Destroyer', 2]], trackerRows: 0 },
    ['Lay out the fleet on a blank 6x6 grid using these squares: Cruiser B2 to B4, Submarine C3 to E3, Destroyer B5 and C5.', 'Check each ship: is its length correct, and do any two ships share a square or touch?', 'Write each broken rule in the roster notes, with the ship name and the squares involved.', 'Redraw the fleet so it obeys every rule, then compare your version with a partner.']],
  ['T03-20', 'fleet-games-create-a-fair-fleet-variant', 'Fleet Grid Games: Create a fair fleet variant', 'Design a new fleet variant for a 9x9 grid, testing whether the rules are fair for both players.',
    { size: 9, boards: 2, ships: [['Carrier', 5], ['Cruiser', 3], ['Submarine', 3], ['Destroyer', 2]], trackerRows: 16 },
    ['Pick a board size and a fleet that total no more than half the squares on the grid.', 'Write three rules for your variant, such as spacing, reveals or shot limits.', 'Play one match with a partner using your rules, recording every call in the tracker.', 'Score the variant: did both players have a fair chance? Write one rule to change.']],
];

// ---------- T04 Hangman & Letter Guessing Games (games, sheetType hangman) ----------
// examples: keeper's choices. Each word must match blankGroups, so the generator checks the lengths.
const T04 = [
  ['T04-02', 'hangman-word-games-two-player-first-letter-game', 'Hangman & Letter Guessing Games: Two-player first letter game', 'A two-player letter game where the guesser may ask for the first letter once, then the keeper reveals only the blanks that match.', 'Kitchen tools', [5], 6, 3, ['WHISK', 'LADLE', 'SIEVE', 'TONGS', 'GRATE'],
    'The keeper picks one word from the examples. The guesser may ask for the first letter once before any other guess.'],
  ['T04-03', 'hangman-word-games-six-miss-word-challenge', 'Hangman & Letter Guessing Games: Six-miss word challenge', 'Six misses end the round, so each guess has to earn its place on a six-letter garden word.', 'Garden words', [6], 6, 3, ['PRUNER', 'SHOVEL', 'BARROW', 'BLOOMS', 'BEETLE'],
    'The guesser may miss six times before the round ends. Mark each miss in the miss row and note the letters already used.'],
  ['T04-04', 'hangman-word-games-eight-miss-word-challenge', 'Hangman & Letter Guessing Games: Eight-miss word challenge', 'Eight misses give a longer, more forgiving round on seven-letter winter words.', 'Winter words', [7], 8, 3, ['FREEZER', 'FROSTED', 'SNOWMAN', 'SLEIGHS', 'THAWING'],
    'The guesser may miss eight times. Strike each used letter on the bank and mark each miss with a number in its circle.'],
  ['T04-05', 'hangman-word-games-neutral-flower-progress-tracker', 'Hangman & Letter Guessing Games: Neutral flower progress tracker', 'Track each miss with a flower-stage tracker for a neutral, non-violent progress count on six-letter flower words.', 'Flowers', [6], 5, 3, ['TULIPS', 'PETALS', 'ORCHID', 'LILACS', 'ASTERS'],
    'Each miss fills the next stage of the flower, from bud to bloom. A full bloom ends the round. Mark each stage in the miss row.'],
  ['T04-06', 'hangman-word-games-neutral-spaceship-progress-tracker', 'Hangman & Letter Guessing Games: Neutral spaceship progress tracker', 'Count misses as stages of a spaceship launch, with a neutral progress tracker on six-letter space words.', 'Space travel', [6], 5, 3, ['ROCKET', 'ORBITS', 'COMETS', 'GALAXY', 'LANDER'],
    'Each miss advances the launch by one stage. The round ends at the final stage. Mark the stage number in the miss row.'],
  ['T04-07', 'hangman-word-games-category-clue-letter-game', 'Hangman & Letter Guessing Games: Category-clue letter game', 'The keeper names the category first, then the guesser works out a six-letter animal home from the letters revealed.', 'Animal homes', [6], 6, 3, ['BURROW', 'STABLE', 'KENNEL', 'AVIARY', 'COOPER'],
    'Before the first guess, the keeper says the category aloud. Use the category to choose likely letters, and keep to one guess at a time.'],
  ['T04-08', 'hangman-word-games-definition-clue-letter-game', 'Hangman & Letter Guessing Games: Definition-clue letter game', 'The keeper reads a short definition for a seven-letter library word, and the guesser solves it letter by letter.', 'Library words', [7], 6, 3, ['ATLASES', 'BOOKEND', 'CATALOG', 'LENDERS', 'RESHELF'],
    'The keeper reads one definition aloud for each round, such as "a shelf support". Keep the word hidden until the round ends.'],
  ['T04-09', 'hangman-word-games-phrase-guessing-with-spaces', 'Hangman & Letter Guessing Games: Phrase guessing with spaces', 'Two-word phrases on the board, with a space between each group, so the guesser must count letters and spaces together.', 'Common phrases', [4, 4], 6, 3, ['OPEN BOOK', 'FAIR PLAY', 'HOME BASE', 'FREE FALL', 'DARK ROOM'],
    'Draw a gap between the two word groups. Spaces are shown, not guessed. Each new letter fills every matching blank.'],
  ['T04-10', 'hangman-word-games-shared-team-word-guessing', 'Hangman & Letter Guessing Games: Shared-team word guessing', 'Two teams share one word: each team takes turns guessing, and misses count against the shared total.', 'Team wordplay', [5], 7, 3, ['QUEST', 'BUILD', 'SHARE', 'LEARN', 'CHEER'],
    'Teams alternate guesses. A miss by either team adds to one shared miss count. The team that reveals the last letter wins the round.'],
  ['T04-11', 'hangman-word-games-three-round-match-record', 'Hangman & Letter Guessing Games: Three-round match record', 'Three rounds on five-letter ocean words, with a match tracker that records each round winner.', 'Ocean life', [5], 6, 3, ['CORAL', 'SHARK', 'OTTER', 'SQUID', 'WHALE'],
    'Play three rounds, switching the keeper each round. Record the round winner in the match tracker before starting the next round.'],
  ['T04-12', 'hangman-word-games-five-round-match-record', 'Hangman & Letter Guessing Games: Five-round match record', 'A longer five-round match on five-letter kitchen words, with a tracker that keeps running totals for both players.', 'Kitchen words', [5], 6, 5, ['SPICE', 'BAKED', 'FLOUR', 'OVENS', 'BREAD'],
    'Five rounds are played, with the keeper alternating. Enter each round result and add a running total in the tracker.'],
  ['T04-13', 'hangman-word-games-short-word-teaching-board', 'Hangman & Letter Guessing Games: Short-word teaching board', 'A teaching board on three-letter words, so a new player can see how a single guess fills blanks quickly.', 'Short words', [3], 4, 2, ['CAT', 'SUN', 'MAP', 'TEA', 'RUG'],
    'Teach the rule with one round, then play the second round alone. Circle each letter that matches more than one blank.'],
  ['T04-14', 'hangman-word-games-long-word-teaching-board', 'Hangman & Letter Guessing Games: Long-word teaching board', 'A teaching board on nine-letter words, showing how a long word rewards a pattern of vowels and common endings.', 'Long words', [9], 8, 2, ['CALENDARS', 'NEWSPAPER', 'ELEPHANTS', 'PARACHUTE', 'BOOKSHELF'],
    'Use a long word to practise guessing patterns. After each round, write the letters that appeared in more than one place.'],
  ['T04-15', 'hangman-word-games-no-proper-nouns-word-selection', 'Hangman & Letter Guessing Games: No-proper-nouns word selection', 'A word list of six-letter everyday objects with no names, places or brands, so every word is a common noun.', 'Everyday objects', [6], 6, 3, ['BUTTON', 'PENCIL', 'BASKET', 'MIRROR', 'WINDOW'],
    'The keeper uses only words from this list or other common nouns. Names, places and brands are not allowed in the round.'],
  ['T04-16', 'hangman-word-games-repeated-letter-reveal-example', 'Hangman & Letter Guessing Games: Repeated-letter reveal example', 'Six-letter words with doubled letters, so one guess can reveal two or more blanks at once.', 'Double letters', [6], 6, 3, ['LETTER', 'COFFEE', 'BUBBLE', 'SUMMER', 'RIBBON'],
    'When a guessed letter appears twice, fill both blanks at once. Count the repeated reveals in each round for the score note.'],
  ['T04-17', 'hangman-word-games-vowel-first-strategy-comparison', 'Hangman & Letter Guessing Games: Vowel-first strategy comparison', 'Compare vowel-first and consonant-first guessing on five-letter words that are rich in vowels.', 'Vowel-rich words', [5], 6, 3, ['OCEAN', 'AUDIO', 'IDEAS', 'ABOUT', 'EQUAL'],
    'Play one round guessing vowels first and one round guessing consonants first on the same kind of word. Count the misses for each strategy.'],
  ['T04-18', 'hangman-word-games-consonant-choice-observation', 'Hangman & Letter Guessing Games: Consonant choice observation', 'Watch which consonants give the best reveals across five-letter words with strong consonant patterns.', 'Sound patterns', [5], 6, 3, ['CRISP', 'BRICK', 'FLINT', 'GLYPH', 'STRAP'],
    'Record every consonant guess and whether it revealed a blank. Circle the consonant that revealed the most blanks in one round.'],
  ['T04-19', 'hangman-word-games-create-a-fair-word-list', 'Hangman & Letter Guessing Games: Create a fair word list', 'Build a word list of six-letter nouns that a guesser can reasonably solve, then test it in a short round.', 'Ordinary nouns', [6], 6, 3, ['BANNER', 'CANDLE', 'JACKET', 'LADDER', 'PLANET'],
    'Use this list as a model. Write five new six-letter common nouns of your own, then test them with a partner before the match.'],
  ['T04-20', 'hangman-word-games-explain-a-guessing-rule', 'Hangman & Letter Guessing Games: Explain a guessing rule', 'Write a short rule for a letter-guessing game on four-letter words, then test whether a partner can follow it.', 'Guessing rules', [4], 6, 2, ['RULE', 'EASY', 'FAIR', 'PLAN', 'NOTE'],
    'Write the rule in one sentence, then give it to a partner to play. Note any step they could not follow and rewrite that step.'],
];

// ---------- W08 Poetry Writing & Noticing (words, sheetType worksheet) ----------
const POETRY_VOCAB = {
  line: 'One row of a poem. Line breaks are choices, so note where each line ends.',
  stanza: 'A group of lines separated from the next group by a blank row.',
  syllable: 'A beat of sound in a word. Count syllables by clapping or by tapping the desk once for each beat.',
  rhyme: 'Two words whose final stressed vowel and ending sounds match, such as light and night.',
  refrain: 'A line or phrase that returns, often unchanged, in a poem.',
};
const W08 = [
  ['W08-02', 'poetry-sensory-image-poem', 'Poetry Writing & Noticing: Sensory image poem', 'A five-line sensory image poem: one concrete detail per sense, arranged so each line makes the reader notice something specific.',
    ['Fill each row with one concrete detail. Use nouns and verbs you could photograph or hear.', 'Write a sense word in the first column, then a specific image in the second.', 'Revise the third column so each line uses the most exact word you can find.', 'Read the lines aloud and mark any word that could be replaced by a more precise one.'],
    ['line', 'syllable'], form([section('Five senses', ['Sense', 'Image I notice', 'Exact word'], 5)])],
  ['W08-03', 'poetry-soundscape-free-verse', 'Poetry Writing & Noticing: Soundscape free verse', 'A free-verse poem built from the sounds in one place, with lines that follow the rhythm of what you hear.',
    ['Sit still for two minutes and list every sound you can hear, closest first.', 'Choose three sounds and write one line for each, in the order you heard them.', 'Let one line break fall in the middle of a sound, to match a pause you noticed.', 'Read the poem aloud and move any line that sounds rushed.'],
    ['line', 'stanza'], form([section('Sounds, closest first', ['Sound', 'Where it comes from', 'Line'], 6)])],
  ['W08-04', 'poetry-three-line-nature-observation', 'Poetry Writing & Noticing: Three-line nature observation', 'A three-line haiku-style observation of one natural thing, with a 5-7-5 syllable plan to check each line.',
    ['Choose one outdoor thing you can see now: a leaf, a cloud or a puddle.', 'Write line one with five syllables, counting by tapping the desk.', 'Write line two with seven syllables, moving from the thing to a detail.', 'Write line three with five syllables that changes the view or the time of day.'],
    ['syllable', 'line'], form([section('Haiku plan: 5-7-5', ['Line', 'Observation', 'Syllables'], 3, ['Line 1', 'Line 2', 'Line 3'])])],
  ['W08-05', 'poetry-acrostic-with-meaningful-phrases', 'Poetry Writing & Noticing: Acrostic with meaningful phrases', 'An acrostic in which the first letter of each line spells a word, and every line is a complete, meaningful phrase.',
    ['Write a word of four to six letters down the left margin, such as HOME or BRAVE.', 'Begin each row with the matching letter and write a complete phrase, not a single word.', 'Keep each line about the same length, and let it stand alone.', 'Check that every line still makes sense when read in order without the acrostic letters.'],
    ['line', 'rhyme'], form([section('Acrostic word', ['Phrase', 'Meaning check'], 5, ['H', 'O', 'M', 'E', 'S'])])],
  ['W08-06', 'poetry-list-poem-about-a-place', 'Poetry Writing & Noticing: List poem about a place', 'A list poem that builds a picture of one place, one concrete item at a time, with no explanation between items.',
    ['Choose a place you know well, such as a kitchen, a bus stop or a park bench.', 'List one item per row, starting with the thing nearest to you.', 'Keep each item to a short phrase that names a specific object or sound.', 'Finish with one item that changes the mood of the list.'],
    ['line', 'stanza'], form([section('Items in this place', ['Item', 'Place detail'], 8)])],
  ['W08-07', 'poetry-repeated-line-poem', 'Poetry Writing & Noticing: Repeated-line poem', 'A cinquain-style poem with a refrain that returns across stanzas, so a repeated line changes meaning as the poem moves.',
    ['Write one refrain line you want to return to, such as the line that starts a walk.', 'Place the refrain at the end of stanza one, then build two more stanzas with new images.', 'Use five lines per stanza: 2, 4, 6, 8 and 2 syllables.', 'Change one word in the refrain at the last stanza so the repeat feels different.'],
    ['refrain', 'stanza', 'syllable'], form([section('Stanza one (2-4-6-8-2 syllables)', ['Line', 'Syllables', 'Refrain?'], 5, ['1', '2', '3', '4', '5'])])],
  ['W08-08', 'poetry-two-voice-conversation-poem', 'Poetry Writing & Noticing: Two-voice conversation poem', 'A two-voice poem in which two speakers answer each other, with each line showing a different point of view.',
    ['Give each voice a clear role, such as a parent and a child, or two friends after a game.', 'Write six lines for Voice A, then answer each line in Voice B in the matching row.', 'Use one word that appears in both voices to tie the poem together.', 'End with a single line from Voice A that the other voice does not answer.'],
    ['line', 'stanza'], form([section('Voice A', ['Line'], 6), section('Voice B: answers', ['Line'], 6)])],
  ['W08-09', 'poetry-object-personification-poem', 'Poetry Writing & Noticing: Object personification poem', 'A five-line limerick-form poem in which an ordinary object speaks, using rhyme on lines one, two and five.',
    ['Choose an ordinary object that is always in the same place, such as a kettle or a boot.', 'Lines one, two and five rhyme on one sound; lines three and four rhyme on a second sound.', 'Give the object one human habit or trait in line four.', 'Read the poem aloud with a bouncing rhythm, then tap the stresses on the rhyming lines.'],
    ['rhyme', 'line'], form([section('Limerick: AABBA', ['Line', 'Rhyme sound', 'Stress count'], 5, ['A', 'A', 'B', 'B', 'A'])])],
  ['W08-10', 'poetry-shape-and-line-break-experiment', 'Poetry Writing & Noticing: Shape-and-line-break experiment', 'A shape poem in which the line breaks, spacing and indentation carry part of the meaning, with a drafting area to plan the shape.',
    ['Choose an image with a clear outline, such as a tree, a wave or a fallen leaf.', 'Sketch the outline in the drafting area, then fill it with words that follow the shape.', 'Let line breaks fall where you want the reader to pause.', 'Write one sentence explaining what the shape adds that plain lines would not.'],
    ['line'], sketch('ruled', 'Shape draft: place each line where it breathes')],
  ['W08-11', 'poetry-contrast-poem', 'Poetry Writing & Noticing: Contrast poem', 'A two-column contrast poem that sets two opposite things side by side, with each row answering the row above it.',
    ['Choose two opposites that you know well, such as morning and night or a city and a field.', 'Write one detail for each side in the matching row.', 'Make each row answer the row above it, so the contrast builds.', 'Finish with one row that joins the two sides in a single image.'],
    ['line', 'stanza'], form([section('Two sides', ['Side A', 'Side B'], 5)])],
  ['W08-12', 'poetry-memory-in-five-images', 'Poetry Writing & Noticing: Memory in five images', 'A quatrain-style memory poem built from five images, each one a single moment you can still see clearly.',
    ['Recall a memory with a clear place and time, such as a holiday, a school day or a first snow.', 'Write one image for each of the five rows, in the order it happened.', 'Choose one line to rhyme on lines two and four, if the sound fits naturally.', 'Read the five images in order and cut any image that repeats another.'],
    ['line', 'rhyme'], form([section('Five images, in order', ['Image', 'Line'], 5, ['Image 1', 'Image 2', 'Image 3', 'Image 4', 'Image 5'])])],
  ['W08-13', 'poetry-poem-from-a-walking-route', 'Poetry Writing & Noticing: Poem from a walking route', 'A poem built from the sights and sounds along one walk, with lines that follow the route from start to finish.',
    ['Pick a walk of about ten minutes and name its start and end point.', 'List one landmark for each stop along the way, in the order you pass them.', 'Write one line for each landmark that names a sight or sound you noticed there.', 'Finish the last line at the destination, so the poem ends where the walk does.'],
    ['line', 'stanza'], form([section('Route, start to finish', ['Landmark', 'Sight or sound', 'Line'], 6)])],
  ['W08-14', 'poetry-choose-precise-verbs', 'Poetry Writing & Noticing: Choose precise verbs', 'A revision sheet for replacing weak verbs such as go, get and make with more exact action words.',
    ['Choose a short paragraph you have written and underline every verb that could be stronger.', 'List each weak verb in the first column, then write a precise alternative in the second.', 'Explain in the third column why the precise verb shows the action better.', 'Read the revised lines aloud and keep the version that sounds most like the scene.'],
    ['line'], form([section('Verb revisions', ['Weak verb', 'Precise verb', 'Why it works'], 5)])],
  ['W08-15', 'poetry-revise-an-overused-comparison', 'Poetry Writing & Noticing: Revise an overused comparison', 'A revision sheet for familiar comparisons such as as bright as the sun, with a rewrite that describes the thing more exactly.',
    ['Write an overused comparison you have used or heard, such as as quiet as a mouse.', 'Name what the thing is really like in the second column, using one sense.', 'Write a fresh comparison in the third column that a reader has not seen before.', 'Keep the comparison only if it shows something the plain description could not.'],
    ['line'], form([section('Comparison revisions', ['Overused comparison', 'What it is really like', 'Fresh version'], 4)])],
  ['W08-16', 'poetry-explore-alliteration-sparingly', 'Poetry Writing & Noticing: Explore alliteration sparingly', 'A sound study that uses alliteration in small doses, so repeated consonants add rhythm without sounding forced.',
    ['Choose one consonant sound, such as s, m or b, and list five words that begin with it.', 'Write a line that uses the sound no more than twice.', 'Write a second line with the same sound and a different rhythm.', 'Read both lines aloud and circle the one that sounds more natural.'],
    ['line', 'syllable'], form([section('Sound study', ['Sound', 'Words chosen', 'Line'], 4)])],
  ['W08-17', 'poetry-compare-two-line-break-choices', 'Poetry Writing & Noticing: Compare two line-break choices', 'Write the same poem with two different line-break patterns, then decide which version lets the reader pause in the right place.',
    ['Write four lines of a poem in one shape, breaking each line after a noun.', 'Write the same four lines again, breaking each line after a verb or a preposition.', 'Read both versions aloud and mark where your voice pauses.', 'Choose one version and write one sentence about the difference it makes.'],
    ['line', 'stanza'], form([section('Version A: breaks after nouns', ['Line'], 4), section('Version B: breaks after verbs', ['Line'], 4)])],
  ['W08-18', 'poetry-read-an-original-poem-for-imagery', 'Poetry Writing & Noticing: Read an original poem for imagery', 'A reading sheet for finding the images in a poem, sorted by which sense each one uses.',
    ['Read the poem once for the story, then again to find every concrete image.', 'Write each image in the first column with the line number.', 'Name the sense it uses in the second column: sight, sound, smell, taste or touch.', 'Copy the exact words in the third column, and note which image is the strongest.'],
    ['line'], form([section('Images found in the poem', ['Image', 'Sense', 'Exact words'], 5)])],
  ['W08-19', 'poetry-read-an-original-poem-for-voice', 'Poetry Writing & Noticing: Read an original poem for voice', 'A reading sheet for hearing the speaker of a poem: who is talking, how formal they sound and what they want the reader to feel.',
    ['Read the poem aloud once, slowly, to hear the speaker before analysing it.', 'List each clue to the speaker\'s voice in the first column, such as word choice or punctuation.', 'Copy the exact words that show the clue in the second column.', 'Write in the third column what the clue tells you about the speaker.'],
    ['line', 'refrain'], form([section('Clues to the speaker', ['Voice clue', 'Quote', 'What it tells the reader'], 4)])],
  ['W08-20', 'poetry-pair-a-poem-with-a-response', 'Poetry Writing & Noticing: Pair a poem with a response', 'Write a short poem, then a response poem that answers it from another point of view, keeping one shared image.',
    ['Write four lines of an original poem, leaving one image you will return to.', 'Write four response lines in the second section that answer the original with a different view.', 'Keep the shared image in both poems, but change what it means in the response.', 'Read both poems together and note what the pairing reveals that neither poem shows alone.'],
    ['line', 'stanza'], form([section('Original poem', ['Line'], 4), section('Response poem', ['Line'], 4)])],
];

// ---------- Build records ----------
const planSlugs = new Map();
for (const category of PLAN.categories) {
  if (!['A06', 'T03', 'T04', 'W08'].includes(category.id)) continue;
  planSlugs.set(category.id, category.activities.map(activity => ({ id: activity.id, slug: activity.slug, title: activity.title })));
}

function fail(message) { throw new Error(message); }

const records = [];
const tagsFor = (family) => ({ A06: ['drawing', 'observation', 'art practice'], T03: ['battleship', 'fleet', 'coordinate grid', 'two player'], T04: ['hangman', 'word game', 'letter guessing'], W08: ['poetry', 'writing', 'form'] })[family];

for (const [id, slug, shortTitle, summary, prompts, activity] of A06) records.push({ family: 'A06', slotId: id, slug, title: `Drawing & Observation Prompts: ${shortTitle}`, summary, category: ART, sheetType: 'worksheet', prompts, activity, instructions: `${summary} ${LAYOUT_NOTE}` });

for (const [id, slug, title, summary, spec, prompts] of T03) {
  const ships = spec.ships.map(([name, length]) => ({ name, length }));
  const activity = { type: 'fleet-grid', size: spec.size, boards: spec.boards, ships, trackerRows: spec.trackerRows, legend: RAW_LEGEND, ...(spec.obstacles ? { obstacles: spec.obstacles } : {}) };
  records.push({ family: 'T03', slotId: id, slug, title, summary, category: GAMES, sheetType: 'battleship', prompts, activity, instructions: `${summary} ${LAYOUT_NOTE}` });
}

for (const [id, slug, title, summary, category, blankGroups, missMarkers, rounds, examples, rule] of T04) {
  const players = ['Player A', 'Player B'];
  for (const word of examples) {
    const parts = word.split(' ');
    const lengths = parts.map(part => part.length);
    if (lengths.length !== blankGroups.length || lengths.some((n, i) => n !== blankGroups[i])) fail(`${slug}: example "${word}" does not match blank groups ${blankGroups}`);
  }
  const activity = { type: 'letter-bank', category, blankGroups, missMarkers, rounds, players };
  records.push({
    family: 'T04', slotId: id, slug, title, summary, category: GAMES, sheetType: 'hangman',
    prompts: [`Keeper examples (pick one): ${examples.join(', ')}.`, rule, `Cross out each guessed letter on the bank. A ${category.toLowerCase()} round ends after ${missMarkers} misses or when every blank is filled.`, `Record the winner of each ${category.toLowerCase()} round in the match tracker before the next one starts.`],
    activity, instructions: `${summary} ${rule} ${LAYOUT_NOTE}`,
  });
}

for (const [id, slug, title, summary, prompts, vocabKeys, layout] of W08) {
  records.push({ family: 'W08', slotId: id, slug, title, summary, category: WORDS, sheetType: 'worksheet', prompts, activity: layout, vocabulary: vocabKeys.map(key => ({ term: key[0].toUpperCase() + key.slice(1), definition: POETRY_VOCAB[key] })), instructions: `${summary} ${LAYOUT_NOTE}` });
}

// ---------- Validate against the plan and the family contracts ----------
const EXPECTED = 19;
for (const family of ['A06', 'T03', 'T04', 'W08']) {
  const planned = planSlugs.get(family).filter(a => a.slug !== undefined);
  const seedId = `${family}-01`;
  const created = records.filter(record => record.family === family);
  if (created.length !== EXPECTED) fail(`${family} has ${created.length} records; expected ${EXPECTED}`);
  const plannedNew = planned.filter(a => a.id !== seedId);
  if (plannedNew.length !== EXPECTED) fail(`${family} plan has ${plannedNew.length} new slots; expected ${EXPECTED}`);
  for (const record of created) {
    const planEntry = plannedNew.find(a => a.id === record.slotId);
    if (!planEntry) fail(`${record.slotId} is not a planned ${family} slot`);
    if (planEntry.slug !== record.slug) fail(`${record.slotId} slug ${record.slug} differs from plan slug ${planEntry.slug}`);
    if (record.prompts.length < 3 || record.prompts.length > 6) fail(`${record.slug} needs 3 to 6 prompts`);
    if (new Set(record.prompts).size !== record.prompts.length) fail(`${record.slug} repeats a prompt`);
    if (record.prompts.some(prompt => prompt.trim().toLowerCase() === record.title.trim().toLowerCase() || /write your idea here/i.test(prompt))) fail(`${record.slug} has a placeholder prompt`);
    if (record.summary.length < 60) fail(`${record.slug} summary is too short`);
  }
}
if (new Set(records.map(record => record.slug)).size !== records.length) fail('duplicate slug in batch');
if (new Set(records.map(record => record.title)).size !== records.length) fail('duplicate title in batch');

const json = JSON.stringify(records, null, 2) + '\n';
if (CHECK) {
  let committed = '';
  try { committed = readFileSync(OUT, 'utf8'); } catch { committed = ''; }
  if (committed !== json) { console.error('leaf-expansion-batch.json is stale; run node scripts/generate-a06-t03-t04-w08-batches.mjs'); process.exit(1); }
  console.log(`leaf expansion batch is current (${records.length} records)`);
} else {
  writeFileSync(OUT, json);
  console.log(`wrote ${records.length} records to src/content/leaf-expansion-batch.json`);
}
