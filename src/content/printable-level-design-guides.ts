import type { GuideArticle } from './schemas';

const PUBLISHED_ON = '2026-12-25';

/** Screen-only companion guides for the Game Level Design printables. Sheets never print this copy. */
export const levelDesignGuides: readonly GuideArticle[] = [
  {
    id: 'guide-plan-a-game-level-on-paper',
    slug: 'how-to-plan-a-game-level-on-paper',
    status: 'published',
    title: 'How to Plan a Game Level on Paper Before Opening Your Engine',
    summary: 'A paper-first workflow for planning a playable level: a one-page design document, a top-down graph, an isometric height grid, and measured jump and reach values, in that order.',
    section: 'guides',
    kind: 'guide',
    category: 'Printable guides',
    tags: ['level design', 'game design', 'paper prototyping', 'printables', 'blockout'],
    featured: true,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
    seo: {
      title: 'Plan a Game Level on Paper First | NoCharge Guides',
      description: 'Plan a game level on paper before you open the engine: a one-page design document, a top-down graph, an isometric height grid and measured jump values.',
    },
    relatedSlugs: [
      'level-design-document-one-page', 'top-down-graph-sketch-sheet', 'isometric-room-elevation-grid', 'player-metrics-jump-reach-reference', 'game-level-design-grid', 'one-room-puzzle-map',
      'pacing-a-level-with-a-beat-chart', 'printing-browser-sheets-on-letter-and-a4',
    ],
    sections: [
      {
        heading: 'Start with the player verb, not the room',
        paragraphs: [
          'A level is easiest to plan when you can name what the player spends most of their time doing. Write that action as one word: climb, slip, hide, carry, signal, bargain, repair. The word is the verb, and it should appear in the level goal, in the first obstacle, and in the final challenge. If a verb cannot appear in all three places, the level probably has two competing ideas and should be split or simplified before any geometry exists.',
          'Fill in the one-page level design document before you draw anything. It asks for the player verb, the core promise, the twist, the start point, the goal, the expected play time, and the difficulty range. Keep each answer to one sentence. A long answer usually hides an unresolved decision, and an unresolved decision is cheaper to fix on paper than inside a scene file that already has lighting, props and scripts attached.',
          'Landmarks belong on the same page. Choose four things the player can use to orient themselves, and for each one write why the player needs it. A bell tower is a landmark only when it tells the player which way the goal lies. A decorative statue that never helps navigation is set dressing, and you can leave it for the polish pass rather than give it a place in the plan.',
        ],
      },
      {
        heading: 'Draw the top-down graph before the art',
        paragraphs: [
          'Use the top-down graph sheet to sketch the footprint of the level. Mark the start and the goal first, keeping them at least eight squares apart so the route has room to matter. Then draw a solid route between them and one optional route that leaves it. Heavy lines every fifth square help you judge room sizes quickly, and they make it easier to talk about a position as a coordinate such as F9 instead of pointing at a smudge.',
          'Give each symbol one meaning and write that meaning on the sheet. Walls, hazards, doors, and rewards are the usual four, but the set matters less than consistency. A single symbol for a wall that sometimes means a ledge will confuse a tester who has never seen your notes. When a symbol has an exception, write the exception in the last column of the route rules table instead of letting it live only in your memory.',
          'Trace the route with a finger or a pencil tip before you add anything else. Most failed routes fail at a corner: a door that opens into a wall, a jump that starts from the wrong cell, or a dead end that was meant to be a shortcut. If the trace stops where you did not intend, change the wall, not the route, unless the route itself is wrong. Keeping that distinction clear saves hours of rework later.',
          'A one-room puzzle is a useful exercise even when your level is much larger. Put an entrance and an exit in a single room, place one key and its locked passage, and trace the route that collects the key first. The exercise shows whether the player can discover the rule by looking, which is the main job of a puzzle room. Use the one-room map or the grid designer sheet to practise this on paper before you apply the same logic to a full level.',
        ],
      },
      {
        heading: 'Add height with an isometric grid and elevation frames',
        paragraphs: [
          'A plan view cannot show whether a ledge is reachable. The isometric room grid adds the missing dimension by letting you write a height level from zero to three in each cell that changes elevation. Keep the levels few. Four height levels are usually enough for a room, and every additional level adds a question about how the player gets there, how the camera shows it, and whether the enemies can see the player while they climb.',
          'Relate every height to a player action. The height table on the isometric sheet asks what the player can do at each level: jump, climb, or drop. If a height cannot be reached by any of those actions, it is a decoration, and it should be either removed or given a reason to exist such as a sightline or a shortcut. A table that is left blank is a warning that the height has not been decided yet.',
          'Sketch two elevation frames for each important room: one from the entrance and one from the goal side. Elevations show what the player will see as they walk in, which is different from what the plan shows you. A wall that looks short on paper may hide a ledge the player cannot see from below, and a stairway that looks reachable may be blocked by a ceiling beam drawn only in the section view.',
        ],
      },
      {
        heading: 'Measure the player before you size anything',
        paragraphs: [
          'Doors, ledges, and gaps are sized by the player, not by your eye. The player metrics sheet asks you to copy the height, jump distance, step height, ledge reach, crouch height, and camera distance from your controller or engine settings, in one consistent unit. Record the unit once and keep it. A tile and a metre are different measures, and a level that mixes them will fail in ways that look like bugs.',
          'Test the largest jump and the smallest one. Most reach problems live at the edges: a gap that is one unit too wide, a step that is one unit too high, or a ledge that the player can grab only from a particular angle. The results table on the sheet is designed for these checks. Leave a cell blank until you have measured the value rather than writing the number you expect.',
          'Use the ruler on the metrics sheet to draw the gaps and steps at their measured sizes. Seeing a two-unit gap beside a two-unit jump makes the decision concrete. If the gap is slightly wider than the jump, decide whether the fix belongs in the level, such as a step or a platform, or in the movement values, and record the decision with its reason.',
        ],
      },
      {
        heading: 'Move from paper to the engine without losing the plan',
        paragraphs: [
          'The paper plan is only useful if it survives the move into the engine. Keep the sheets together in one folder or one clipped stack, and label each page with the level name and the date you last changed it. When the engine version differs from the plan, note the difference on the page rather than changing the page silently. A plan that disagrees with the scene is a source of confusion for the next person who reads it.',
          'Build the blockout from the paper, not from memory. Place grey boxes at the sizes you wrote down, then walk the route with the player capsule. If the capsule cannot pass a door you sized on paper, fix the door and record the new value. The blockout checklist sheet lists the checks that catch most of these problems, including doors wider than the player, every planned jump tested against the reach values, and a loop traced from start to goal.',
        ],
      },
      {
        heading: 'Know when the paper stage is finished',
        paragraphs: [
          'Finish the paper stage when every page answers the questions it asks. The level has a verb, a route, measured movement, and a set of landmarks. At that point, the paper plan can begin to drive the engine work rather than trailing behind it. Expect to revise the plan after the first playtest. A revision is a sign that the paper stage did its job: the problem was visible early enough to change cheaply.',
        ],
      },
      {
        heading: 'A short workflow to follow',
        paragraphs: [
          'Use this order each time you plan a level. The steps are short on purpose, so you can repeat them without a manual.',
        ],
        steps: [
          'Name the player verb and the twist on the one-page design document.',
          'Sketch the footprint on the top-down graph with start, goal, one solid route, and one optional route.',
          'Record the player metrics and test the largest gap and the highest step on paper.',
          'Add height levels on the isometric grid and sketch two elevation frames for the key room.',
          'Trace the route with a finger, fix the walls, and repeat until the trace matches the plan.',
          'Copy the measured values and the route into the engine, then run the blockout checklist.',
        ],
      },
    ],
  },
  {
    id: 'guide-pacing-a-level-with-a-beat-chart',
    slug: 'pacing-a-level-with-a-beat-chart',
    status: 'published',
    title: 'Pacing a Level with a Beat Chart and Tension Curve',
    summary: 'How to split a level into beats, draw a tension curve from calm to peak, and use loops and sightlines to make the rhythm of the level readable.',
    section: 'guides',
    kind: 'guide',
    category: 'Printable guides',
    tags: ['level design', 'pacing', 'beat chart', 'tension', 'printables'],
    featured: true,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
    seo: {
      title: 'Pacing a Level with a Beat Chart | NoCharge Guides',
      description: 'Split a level into beats, draw a tension curve, and use loops and sightlines to make pacing readable. A practical beat chart workflow.',
    },
    relatedSlugs: [
      'beat-chart-pacing-curve', 'spatial-flow-loop-diagram', 'sightline-framing-landmark-sheet', 'level-design-document-one-page',
      'how-to-plan-a-game-level-on-paper', 'printing-browser-sheets-on-letter-and-a4',
    ],
    sections: [
      {
        heading: 'Define a beat by what the player does',
        paragraphs: [
          'A beat is a unit of play with one dominant action. It might be arriving at a new area, exploring an optional room, facing a first threat, solving a puzzle, collecting a reward, or passing a gate. Defining beats by action rather than by room keeps the chart honest. Two rooms can make a single beat when the player only walks through them, and one large room can hold three beats when the player fights, rests, and then solves a puzzle inside it.',
          'Aim for eight beats in a level that takes about ten to fifteen minutes. Fewer beats can make the level feel like a single long stretch, while more beats can fragment it into small tasks that never settle. The number is a starting point, not a target. What matters is that each beat has a clear start, a clear end, and a single reason for the player to keep going.',
          'Write a short name for each beat in the table, such as arrival, first threat, or gate. Then add the player action in a few words. This pairing shows you quickly whether the level has variety. If three beats in a row say explore, the level has one activity repeated, and the chart will show the flat stretch before a playtest does.',
        ],
      },
      {
        heading: 'Draw the tension curve through the beat numbers',
        paragraphs: [
          'The tension curve uses a scale from zero to four. Zero is calm, with no threat and no pressure. Four is the peak, where the player is under the most stress the level will create. Use the same scale for every level you chart so that a three in one plan means the same thing as a three in another. Consistency lets you compare levels and spot the ones that are always loud.',
          'Plot the rest before the peak. A rest is a beat where the player can breathe, collect their thoughts, or walk through a quiet space. Peaks feel high only when they follow a low point. If every peak is immediately followed by another peak, the player becomes numb, and the level stops feeling like a climax. A useful rule is that each peak should be followed by a rest within two beats.',
          'Connect the dots with a line and look at the shape. A good level usually rises in steps, not in one smooth ramp, with small dips that give the player time to recover. A curve that rises once and never falls may suit a short boss fight, but a whole level usually needs at least two distinct peaks, each reached in a different way.',
        ],
      },
      {
        heading: 'Use loops and sightlines to shape the rhythm',
        paragraphs: [
          'Spatial flow sets how often the player returns to places they have already seen. A loop lets the player retrace a route with new knowledge, a new ability, or a new reason to hurry, and that repetition can make a level feel large without building more rooms. The spatial flow diagram shows loops, one-way links, and locked connections as lines between nodes, so you can see where the player is likely to backtrack.',
          'Sightlines control the anticipation that drives tension. When the player sees the goal early, the level tends to feel like a walk. When the goal is hidden until the final corner, the player builds expectation with every step. Use the framing sheet to draw the first view from the entrance, the view midway through the route, the payoff view near the goal, and the escape path seen from the far side. Keep the views that help the player choose a direction and remove the rest.',
          'Landmarks link sightlines to the chart. A landmark seen from a distance tells the player where the tension is going, and a landmark that disappears behind a wall can reset the mood. Mark each landmark on the beat table with the beat where it first appears. A landmark that first appears during a peak should be readable from the rest before it, so the player is not surprised into a fight they cannot see coming.',
        ],
      },
      {
        heading: 'Check the chart against a real run',
        paragraphs: [
          'A beat chart is a prediction. It becomes useful only when a person plays the level and you compare their experience with the curve. Give the tester no briefing beyond the goal, and ask them to say out loud when they feel busy, bored, or lost. Note the time at which each comment happens and match it to the beat numbers. The gaps between the two tell you where the curve and the experience disagree.',
          'Look for the moments that surprise you most. A peak that feels calm usually has a missing cue, such as a sound, a light, or a warning on the path. A rest that feels tense usually has a threat the tester can see but cannot understand, which is a sightline problem rather than a tension problem. Adjust the chart first, then adjust the level, and record both changes so the next pass starts from an accurate picture.',
          'Keep the chart after the level ships. When a later patch changes a room, redraw the affected beats rather than the whole curve. A small table of changes at the bottom of the sheet is enough to show what moved and why. Over time, the chart becomes a record of how the level earned its rhythm, which is more useful to a future designer than a single finished diagram.',
        ],
      },
      {
        heading: 'A short workflow for a pacing pass',
        paragraphs: [
          'Use this sequence when a level feels either flat or exhausting. It works on paper before you touch the engine, and it asks for only a few minutes per beat.',
        ],
        steps: [
          'List eight beats in play order and name the player action in each.',
          'Assign a tension value from zero to four to every beat and draw the curve through the numbers.',
          'Confirm that every peak is followed by a rest within two beats.',
          'Mark the spatial links that bring the player back to known places.',
          'Frame the sightlines to the goal and the landmarks that guide the route.',
          'Run one tester through the level and compare their comments with the curve.',
        ],
      },
    ],
  },
  {
    id: 'guide-designing-fair-combat-arenas-stealth-and-puzzles',
    slug: 'designing-fair-combat-arenas-stealth-and-puzzles',
    status: 'published',
    title: 'Designing Fair Combat Arenas, Stealth Patrols, and Puzzles',
    summary: 'How to plan encounters the player can read: arenas with spawns and cover, stealth patrols with vision cones, lock and key progression, puzzle dependencies, and risk-reward placement.',
    section: 'guides',
    kind: 'guide',
    category: 'Printable guides',
    tags: ['level design', 'combat', 'stealth', 'puzzles', 'encounter design', 'printables'],
    featured: false,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
    seo: {
      title: 'Designing Fair Combat Arenas and Puzzles | NoCharge Guides',
      description: 'Plan readable combat arenas, stealth patrols and puzzle chains on paper. Practical checks for spawns, vision cones, locks, keys and reward placement.',
    },
    relatedSlugs: [
      'encounter-combat-arena-planner', 'stealth-patrol-vision-cone-planner', 'lock-key-progression-matrix', 'puzzle-dependency-chart', 'risk-reward-loot-placement-sheet',
      'how-to-run-a-playtest-pass-and-polish-checklist', 'printing-browser-sheets-on-letter-and-a4',
    ],
    sections: [
      {
        heading: 'Make every encounter readable before it is hard',
        paragraphs: [
          'An encounter is fair when the player can understand what is happening before it becomes dangerous. That means seeing the threat, knowing where it came from, and having a way out. Difficulty can come later. A readable encounter that is hard teaches the player; an unreadable encounter that is hard only frustrates. Plan readability first, then tune the numbers on top of a layout that already makes sense.',
          'Describe each telegraph in one sentence before you place the enemy. A telegraph is the sound, light, movement, or shape that warns the player an attack is coming. If you cannot describe it in a sentence, a player cannot read it either. Write the telegraph into the wave table so the designer, the artist, and the audio lead all work from the same description.',
          'Keep the number of unknowns low in any single encounter. A fight where the enemy type, the spawn point, and the terrain are all new at the same time asks too much of the player. Introduce one new element at a time, and let the player win once before it gets combined with another.',
        ],
      },
      {
        heading: 'Arenas: spawns and cover',
        paragraphs: [
          'Place the player and their cover before you place any enemies. Most unfair arenas begin with the enemy layout and then add the player wherever space remains, which often leaves the player with no cover from the first spawn. The arena planner asks for the start cell and at least two cover blocks first, so the player always has a defensible position.',
          'Mark each spawn on the far side of cover from the player. A spawn that appears directly in front of the player gives no time to read the threat. Draw each enemy path as an arrow, and check whether the path crosses the cover in a way the player can use. If the path ends in the middle of an open floor, the enemy will be easy to hit, which may be the point, but it should be a choice rather than an accident.',
        ],
      },
      {
        heading: 'Arenas: chokepoints, escape routes, and timing',
        paragraphs: [
          'Add a choke point where the player can slow the fight down. A narrow passage limits how many enemies reach the player at once, and it lets the player choose when to engage. Put at least two ways out of the arena, and make sure one of them does not pass an active spawn. The escape route is what makes a difficult fight feel like a choice instead of a trap.',
          'Give each wave a length you have estimated in seconds. A wave that lasts two seconds feels like a surprise, and a wave that lasts two minutes feels like a chore. Time the waves in the planning stage using a pencil and a rough count of the actions the player must take, then compare that estimate with the first tester’s timing.',
        ],
      },
      {
        heading: 'Stealth: patrol loops, vision cones, and noise',
        paragraphs: [
          'Stealth is readable when the player can predict the guard. Draw each patrol as a closed loop with an arrow on every leg, and add a pause time at each point the guard stops. A predictable loop lets the player plan a route, and planning is the core of stealth play. Randomness can make a level more exciting, but add it only after the fixed pattern has been understood.',
          'Draw the vision cone from the guard’s eye height. A cone sketched from above overstates what the guard can see, because a crouching player behind a low wall may be entirely hidden. Shade the cone at two points along the route so you can see how it changes as the guard turns. Two overlapping cones can make a corridor impossible to cross, so separate them before you add a third guard.',
          'Place at least two hidden spots on each route, and make sure they are reachable from the entrance. A hidden spot is a safe place the player can reach without passing through a cone. Mark noise traps as a separate symbol, and give each noise a direction the player can read. A sound that comes from behind a wall tells the player where to look, while a sound that comes from nowhere only creates confusion.',
        ],
      },
      {
        heading: 'Locks, keys, and puzzle dependencies',
        paragraphs: [
          'A lock and key matrix pairs every lock with the key or ability that opens it, the place the key is found, and the stage at which the lock appears. The most common mistake is a key that appears after its lock. Check the order by reading the matrix from the start of the level, and make sure each key is reachable before the lock it opens. A key found behind the lock it unlocks is a loop with no entrance.',
          'Use a puzzle dependency chart when a level has more than a few puzzles. Each puzzle needs inputs and produces outputs, and the arrows between them show how the player moves through the chain. A chain of puzzles that depend on one another in a circle cannot be solved from the start, so trace each path from the entrance to the exit. Circle any puzzle that has two valid solutions, because it may need a clear reward for each solution or a single canonical path.',
          'Place each hint near the puzzle it helps, and keep it visible long enough for the player to use it. A hint at the far end of a corridor helps no one who is stuck in the room where the puzzle sits. Record the first place the player sees each hint in the table, and check whether that place comes before the puzzle is attempted.',
        ],
      },
      {
        heading: 'Balance optional rewards against risk',
        paragraphs: [
          'Optional rewards are where risk and reward meet. A reward should be worth more when it costs more to reach, and it should never be located on the main route in a way that forces the player to take a risk. Use the placement grid to mark the main route first, then place rewards off it, each with a value from one to five and a note on the risk needed to reach it.',
          'Every area should contain at least one safe reward, meaning one the player can collect without a fight, a timer, or a hazard. Safe rewards keep the player moving and tell them the level rewards curiosity. Risky rewards should be visible before the player commits to them, otherwise the risk feels unfair rather than chosen. A reward that is only visible after the danger has passed teaches the player to avoid unknown spaces.',
          'Compare value against risk in a table, not in your head. A high-value reward that is also easy to reach dilutes the choices around it, and a low-value reward that takes a long detour will be ignored. The aim is a curve that rises with difficulty, so the player can decide whether the risk is worth the item they can see.',
        ],
      },
      {
        heading: 'Check the encounter plan with a tester',
        paragraphs: [
          'Ask a tester to read the arena or the stealth plan before they play it. If they can describe the spawn points, the vision cones, or the key order back to you, the layout is readable. If they cannot, the problem is in the drawing, and you should change the drawing before changing the numbers. A clear sketch is the cheapest way to find an unfair encounter.',
          'Record every death and every stall. A death tells you the threat was too strong or unreadable, and a stall tells you the player could not find the next step. Use the same heat-map symbols for both so the reasons are easy to compare. Read the log in order, because a stall in one room often explains a death in the next.',
        ],
      },
    ],
  },
  {
    id: 'guide-how-to-run-a-playtest-pass-and-polish-checklist',
    slug: 'how-to-run-a-playtest-pass-and-polish-checklist',
    status: 'published',
    title: 'How to Run a Playtest Pass and Polish Checklist',
    summary: 'A practical playtest workflow for a greybox level: what to check before testers arrive, how to watch without explaining, how to log friction, and how to finish polish and sign-off.',
    section: 'guides',
    kind: 'guide',
    category: 'Printable guides',
    tags: ['playtesting', 'polish', 'QA', 'level design', 'printables'],
    featured: false,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
    seo: {
      title: 'How to Run a Playtest Pass and Polish Checklist | NoCharge Guides',
      description: 'Run a playtest pass on a greybox level: check the blockout, watch testers silently, log friction on a heat map, then finish polish and QA sign-off.',
    },
    relatedSlugs: [
      'blockout-greybox-checklist', 'playtest-heat-map-friction-log', 'polish-pass-qa-sign-off-sheet', 'environmental-storytelling-board', 'lighting-mood-color-script-strip', 'audio-zones-ambience-cue-sheet',
      'designing-fair-combat-arenas-stealth-and-puzzles', 'printing-browser-sheets-on-letter-and-a4',
    ],
    sections: [
      {
        heading: 'Test the greybox before you test the polish',
        paragraphs: [
          'A playtest is most useful when the level is still a greybox. Plain shapes make the layout the only thing being judged, and testers will comment on the route instead of the lighting, the textures, or a missing sound. Run the blockout checklist before the first session. It asks you to confirm the scale, the player capsule size, door widths, planned jumps, ceiling heights, and the loop traced from start to goal.',
          'Hold a playtest only after the checklist is complete, or at least after every item has been marked either pass or fix. A session that reveals a door too narrow for the player wastes the tester’s time and your own. The checks are quick. They take less time than the explanation you would otherwise give at the start of a session.',
          'Choose testers who have not seen the level. Anyone who helped design it will read the route from memory and skip the parts that confuse everyone else. A tester who plays a game for pleasure rather than for work is often a better source of friction than a colleague who knows where the switch is.',
        ],
      },
      {
        heading: 'Watch silently, then ask one question',
        paragraphs: [
          'Let the tester play for two minutes without speaking. Most of the important information arrives in that window: the first turn they take, the first pause, the first thing they try that does not work. Explaining the controls or the goal at the start hides these reactions. When you must say something, state the goal in one sentence and then stop.',
          'Ask one question after each major moment rather than a list at the end. Where did you expect the exit? What did you think that door was for? Which route did you consider and reject? These questions reveal the expectations the level created, which are often different from the designer’s intention. Write the answers beside the time stamp, not in a separate notes file that is hard to match with the moment.',
          'Do not defend the design during the session. A tester who sees the designer wince learns to be polite, and polite testers hide friction. Note the comment, thank the tester, and fix the problem later with a clear head. The goal of the session is to hear the problem, not to explain why it does not exist.',
        ],
      },
      {
        heading: 'Log friction on the heat map',
        paragraphs: [
          'The heat map sheet gives each event a symbol: X for a death or reset, o for a stall of thirty seconds or more, an asterisk for a moment that worked, and a question mark for an unclear next step. Mark the grid cell where the event happened, and keep one symbol per event so the picture is easy to read later. Use a separate copy for each session, or a different colour for each tester if you print on colour.',
          'Record every friction point in the log with its time, the session, the cell, a short description of what happened, and one fix to try. The fix does not need to be the final solution. A fix that is good enough to test is more useful than a perfect idea that never leaves the page. Choose the two most important frictions for the next revision, and leave the rest in the log as evidence for future decisions.',
          'Read the friction log in time order after each session. A stall in one room often explains a death in the next, because the player arrived in the second room without the information they needed from the first. A cluster of question marks in one corridor usually points to a missing cue rather than a confusing route. Look at the surrounding cells before you change the cell that was marked.',
        ],
      },
      {
        heading: 'Polish light, sound, and story without hiding problems',
        paragraphs: [
          'Polish comes after the level has been tested in its basic form. Light, sound, and story can make a level more memorable, but they can also cover a problem that should have been fixed in the layout. Use the lighting script strip to plan the mood of each zone, and check it in greyscale. The path to the goal and every hazard must still read without colour, or the level depends on the palette to tell the player where to go.',
          'Plan audio by zone. The audio cue sheet asks for an ambience loop, a music layer, and a set of one-shot cues for each area, with a trigger for each change. Keep the loop change at a boundary the player can see, such as a door or a lift, so the change feels like a result of their action. A cue that is not connected to a trigger is decoration, and it can be removed without loss.',
          'Use the environmental storytelling board to choose the clues that explain the level. Four clues in the order the player meets them are usually enough. Each clue should imply an event, and the player should be able to conclude something from it without reading any text. A level that can be finished without reading any clue still tells a story to the players who look.',
        ],
      },
      {
        heading: 'Finish with a checklist and a signed release',
        paragraphs: [
          'The polish and QA sign-off sheet is designed for the end of the pass. It lists the checks that catch the errors players notice first: start and goal visible from the entrance, required items collectable, doors and gates working as described, jumps that match the measured reach values, waves that start and finish as planned, and lighting that reads in greyscale. Tick each check in one sitting, not from memory, because memory is generous.',
          'Mark each failed check as either Fix or Cut. A Fix is a problem you intend to solve, and a Cut is a feature you decide to remove. Both are valid outcomes, and removing a weak feature is often better than repairing it. Give every fix one owner and a short note, so the list becomes a set of tasks rather than a list of complaints.',
          'Sign the release block only after the last fix has been retested in the level. A signature that comes before the retest is a claim the level has not earned. Keep the signed sheet with the level file so the next revision starts from the same checks, and so the team can see what was verified at each release.',
        ],
      },
    ],
  },
];
