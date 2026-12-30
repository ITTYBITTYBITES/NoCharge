import type { GuideArticle } from './schemas';

const PUBLISHED_ON = '2026-12-30';

/**
 * Prompt 6 companion guides for the two Tabletop & Game Night kits added with
 * the T05-T10 completion batch. Each guide is the published companion for one
 * kit in `printableKits.ts`; the kit definitions name these slugs so a missing
 * or unpublished guide fails the content registry test.
 */
export const tournamentNightGuide: GuideArticle = {
  id: 'guide-tournament-night-printable-kit',
  slug: 'tournament-night-printable-kit-guide',
  status: 'published',
  title: 'Tournament Night on paper: brackets, round robins and fair scoring',
  summary: 'Run a friendly tournament night with printed seeded brackets, bye brackets, double elimination, consolation matches and round-robin schedules, plus a scoring ledger and tie-break record that keep every result checkable.',
  section: 'guides',
  kind: 'guide',
  category: 'Tabletop & Game Night',
  tags: ['tournament bracket', 'round robin', 'scorecard', 'game night', 'printable'],
  featured: false,
  publishedAt: PUBLISHED_ON,
  updatedAt: PUBLISHED_ON,
  seo: {
    title: 'Tournament Night Kit Guide: Brackets, Round Robins & Scoring | NoCharge',
    description: 'Print a seeded or bye bracket, a double-elimination or round-robin schedule, and a points ledger. Set seeds, count byes and matches, and settle ties with a head-to-head record.',
  },
  relatedSlugs: [
    'tournament-brackets-eight-player-seeded-bracket',
    'tournament-brackets-five-player-bye-bracket',
    'tournament-brackets-eight-player-double-elimination',
    'tournament-brackets-four-team-consolation-bracket',
    'round-robin-schedules-six-participant-single-round-robin',
    'round-robin-schedules-head-to-head-tie-break-record',
    'scorecards-two-player-cumulative-points-ledger',
    'game-night-kit',
    'tournament-bracket',
  ],
  sections: [
    {
      heading: 'Choose the format before anyone is seeded',
      paragraphs: [
        'Start with the player count and the length of evening you actually have, because the format decides how many matches each person gets. A single-elimination bracket is the shortest option: an eight-player bracket needs seven matches, and every player except the champion loses exactly once. That is fine for a quick knockout, but early losers may watch most of the night. A round robin gives everyone far more games, since every pair meets once, yet a six-player field already needs fifteen matches across five rounds.',
        'When the field is not a power of two, byes fill the gap up to the next power of two. Five players enter an eight-slot bracket, so three byes are awarded, normally to the top three seeds, who wait for round two while the remaining four contest the opening round. Seven players produce one bye, nine players produce seven byes in a sixteen-slot bracket, and ten players produce six. Write the bye count on the host copy before play begins, because a bye discovered mid-evening looks like favouritism even when the arithmetic is correct.',
        'Double elimination and consolation brackets exist for groups who dislike one-and-done evenings. In double elimination, one loss sends a player to the losers bracket rather than home, and an eight-player event guarantees fourteen matches plus a possible fifteenth reset match if the losers-bracket champion beats the winners-bracket champion in the grand final. A four-team consolation bracket keeps semi-final losers playing, guaranteeing four matches including a third-place play-off instead of an idle wait for the final.',
      ],
      links: [
        { label: 'Print the eight-player seeded bracket', path: '/printables/tournament-brackets-eight-player-seeded-bracket/' },
        { label: 'Print the five-player bye bracket', path: '/printables/tournament-brackets-five-player-bye-bracket/' },
        { label: 'Print the eight-player double-elimination bracket', path: '/printables/tournament-brackets-eight-player-double-elimination/' },
        { label: 'Print the four-team consolation bracket', path: '/printables/tournament-brackets-four-team-consolation-bracket/' },
      ],
    },
    {
      heading: 'Seed fairly and verify the bracket before printing copies',
      paragraphs: [
        'Seeding only helps when the pairings actually spread the strongest players apart. In a seeded eight-player bracket the first round pairs seed 1 with seed 8, seed 2 with seed 7, seed 3 with seed 6, and seed 4 with seed 5, so each pair adds up to nine and the top two seeds cannot meet before the final. Random seeding is also legitimate for a friendly night, but say which method you chose before names go on the sheet, and never reseed after seeing an upset.',
        'Use the host verification worksheet as a pre-flight check rather than trusting the first bracket you draw. Confirm that the number of matches matches the format, that every player appears exactly once in the opening round, that each bye goes to a seed you intended, and that no player is scheduled twice in the same round. In a round-robin schedule this check means confirming that every pair meets once, that odd fields rotate the bye fairly, and that nobody plays back-to-back rounds while someone else rests twice.',
        'Print one authoritative host copy and as many player copies as the room needs, but treat the host copy as the only official record. Both players in a match should agree the score before the winner is written on, and the host copy is where corrections happen, initialled rather than erased. US Letter and A4 both hold one complete bracket per page, so choose the paper actually in the tray and check the browser print preview instead of scaling a page after names are already written in.',
      ],
      links: [
        { label: 'Print the host bracket verification worksheet', path: '/printables/tournament-brackets-host-bracket-verification-worksheet/' },
        { label: 'Generate a bracket in the browser instead', path: '/tools/tournament-bracket/' },
      ],
    },
    {
      heading: 'Run the rounds: courts, time slots and byes',
      paragraphs: [
        'A schedule only feels fair when waiting time is shared as fairly as playing time. In a six-player round robin every round has three matches, so three courts or three table corners let the whole round finish together, while a single table serialises fifteen matches and stretches the evening. Two-court schedules for four, six or eight participants rotate who waits, and a three-court schedule lets six participants finish each round at once, which keeps energy up when rounds are short.',
        'Time slots protect the host from drift. Writing a start time beside each round on the timed bracket turns an vague plan into a visible promise, and a slot that overruns is obvious while there is still time to shorten later rounds by agreement. Keep the slot plan generous for games with teaching time in round one, because the first round always runs long while rules are explained and the odd/even rotation of opponents is still being learned.',
        'Odd fields need a bye in every round, and the printed schedules rotate that bye so each participant sits out exactly once across the event. If a player must leave early, record the remaining fixtures as forfeits on the host copy immediately rather than quietly deleting matches, because the standings arithmetic at the end depends on knowing which results were played and which were conceded. A shared clock from the timer tools can announce transitions without turning an unfinished match into a loss.',
      ],
      links: [
        { label: 'Print the six-participant round-robin schedule', path: '/printables/round-robin-schedules-six-participant-single-round-robin/' },
        { label: 'Print the eight-participant round-robin schedule', path: '/printables/round-robin-schedules-eight-participant-single-round-robin/' },
        { label: 'Open the visual interval timer', path: '/tools/visual-timer/' },
      ],
    },
    {
      heading: 'Score every match once and settle ties on paper',
      paragraphs: [
        'The fastest way to spoil a friendly final is a scoring disagreement with no record to consult. The cumulative points ledger solves this by giving each round its own column and running total, so a disputed final total can be rebuilt round by round instead of argued from memory. Both players initial each round score when it is agreed, and the running total is updated immediately rather than reconstructed at the end, when mistakes are hardest to spot.',
        'Standings sheets turn round-robin results into wins, draws and losses with a points column that everyone can audit. When two players finish level on points, the head-to-head tie-break record checks their direct meeting first, because beating the other tied player is the fairest first separator in most games. Only if they drew that meeting, or three players are tied in a circle, should the group fall back to the pre-agreed secondary rule such as point difference or total points scored, which is why the tie-break order belongs on the sheet before the first match.',
        'Knockout brackets need a smaller discipline: confirm the winner at the table, write the name once in the next slot, and never edit an earlier round without checking every later slot that depended on it. A corrected winner after later rounds have been played can invalidate a whole side of the bracket, so the host copy should show corrections as single-line strike-throughs with the new name beside them. Disputes are settled by the rules sheet and the recorded scores, not by loudest voice, and a replay is a legitimate outcome when both players agree the record is wrong.',
      ],
      links: [
        { label: 'Print the two-player cumulative points ledger', path: '/printables/scorecards-two-player-cumulative-points-ledger/' },
        { label: 'Print the head-to-head tie-break record', path: '/printables/round-robin-schedules-head-to-head-tie-break-record/' },
        { label: 'Read the Game Night Kit guide', path: '/guides/game-night-kit/' },
      ],
    },
    {
      heading: 'Close the night and reuse the format next time',
      paragraphs: [
        'Finish by verifying the champion path before announcing anything. In a single-elimination bracket the winner must appear once in every round they played, in double elimination the grand-final pairing must be checked against both brackets, and in a round robin the standings points must add up to the number of matches played with draws counted once per fixture. Five minutes of checking at the table prevents the classic error of crowning the wrong player because a loses-bracket score was copied into the wrong column.',
        'Keep one copy of the completed host sheet if the group wants a season record, photograph it only with everyone present consenting to keep names, and recycle the spare player copies. A win-draw-loss season log turns isolated evenings into a gentle ongoing rivalry without any account or app, and the same printed formats can be reused with a different group because nothing about the brackets depends on who holds the pencil.',
        'Note one improvement for next time while memories are fresh: which format produced waiting, which round ran long, and whether the tie-break rule was ever needed. That single written observation is the difference between repeating the same scheduling mistake and running a noticeably smoother second tournament, whether the group chooses a longer round robin for more games or a consolation bracket so nobody goes home after one loss.',
      ],
      steps: [
        'Choose the format from player count and available time, and write the bye count on the host copy.',
        'Seed or draw pairings, then verify match counts and opening-round pairings before printing player copies.',
        'Record and confirm every score at the table, updating running totals or bracket slots immediately.',
        'Settle level standings with the head-to-head record before using any secondary tie-break.',
        'Verify the champion path or final standings, keep one host copy, and note one improvement for next time.',
      ],
      links: [
        { label: 'Browse all tournament brackets', path: '/printables/topics/tournament-brackets/' },
        { label: 'Browse all round-robin schedules', path: '/printables/topics/round-robin-schedules/' },
      ],
    },
  ],
  faq: [
    {
      question: 'How many byes does a five-player bracket need?',
      answer: 'A five-player field fills an eight-slot bracket, so three byes are needed. They normally go to the top three seeds, who advance straight to round two while the other four players contest the opening round. Nine players need seven byes in a sixteen-slot bracket, and seven players need just one.',
    },
    {
      question: 'How many matches does an eight-player double-elimination bracket have?',
      answer: 'Fourteen matches are guaranteed: seven in the winners bracket including the final, six in the losers bracket, and the grand final. A fifteenth reset match is played only if the losers-bracket champion wins that grand final, which is why the printed bracket reserves a clearly labelled reset slot.',
    },
    {
      question: 'How many rounds and matches does a six-player round robin need?',
      answer: 'Six participants play five rounds with three matches per round, fifteen matches in total, and every pair meets exactly once. With three courts available the whole round can finish together; with one table the same fifteen matches simply take longer in sequence.',
    },
    {
      question: 'What happens when players finish level on points?',
      answer: 'Check the direct meeting first with the head-to-head tie-break record, then use the secondary rule agreed before play, such as points scored or point difference. Deciding the tie-break order on the printed sheet before the first match keeps the end of the night friendly.',
    },
  ],
};

export const cooperativeDiceNightGuide: GuideArticle = {
  id: 'guide-cooperative-dice-game-night',
  slug: 'cooperative-dice-game-night-guide',
  status: 'published',
  title: 'Cooperative and dice game night on paper: shared goals, fair dice',
  summary: 'Run a no-elimination game night with cooperative paper challenges that the whole table wins or loses together, plus push-or-stop and roll-and-write dice games whose scoring tables are checked against real two-dice odds.',
  section: 'guides',
  kind: 'guide',
  category: 'Tabletop & Game Night',
  tags: ['cooperative games', 'dice games', 'roll and write', 'game night', 'printable'],
  featured: false,
  publishedAt: PUBLISHED_ON,
  updatedAt: PUBLISHED_ON,
  seo: {
    title: 'Cooperative & Dice Game Night Guide: Shared Goals and Fair Scoring | NoCharge',
    description: 'Print cooperative map-repair, story and allocation challenges beside push-or-stop dice games. Balance two-dice scoring rows against real odds and finish with a playtest reflection.',
  },
  relatedSlugs: [
    'cooperative-paper-games-shared-map-repair-challenge',
    'cooperative-paper-games-shared-resource-allocation-puzzle',
    'cooperative-paper-games-pass-the-story-goal-game',
    'cooperative-paper-games-describe-and-draw-route-game',
    'cooperative-paper-games-cooperative-game-reflection-sheet',
    'dice-games-push-or-stop-points-game',
    'dice-games-roll-and-mark-a-coordinate',
    'dice-games-create-a-balanced-dice-score-table',
    'game-design-templates-playtest-observation-sheet',
    'game-night-kit',
    'dice-roller',
  ],
  sections: [
    {
      heading: 'Shared goals first: how cooperative paper games win and lose',
      paragraphs: [
        'Cooperative paper games change the question from who beats whom to whether the table can solve something together before a shared limit runs out. In the map-repair challenge the whole group shares one route from the start corner to the far corner, a printed barrier of blocked cells cuts that route, and the group spends repair tokens to reopen it. The team wins the moment a continuous route exists and loses only if the tokens run out with the map still cut, which makes every token a visible shared decision.',
        'Other sheets share the same structure with different limits. The allocation puzzle gives twelve tokens that must cover two zones minimums at once, the word web needs a connected chain built from shared letter starts, and the pass-the-story game advances only when each of six sentences lands its round keyword and the final sentence reaches the goal. In every case the win condition is printed on the sheet, the loss condition is the shared resource running dry, and no single player is eliminated when the table falls short.',
        'That clarity is what makes these sheets good for mixed groups. A confident player cannot win alone because the story keywords, the repair tokens and the second player route in describe-and-draw all require actions from other people, and a quiet player cannot lose alone either. Facilitate by reading the goal aloud, naming the shared limit, and inviting the group to plan the first move together before anyone writes anything down.',
      ],
      links: [
        { label: 'Print the shared map-repair challenge', path: '/printables/cooperative-paper-games-shared-map-repair-challenge/' },
        { label: 'Print the shared-resource allocation puzzle', path: '/printables/cooperative-paper-games-shared-resource-allocation-puzzle/' },
        { label: 'Print the pass-the-story goal game', path: '/printables/cooperative-paper-games-pass-the-story-goal-game/' },
      ],
    },
    {
      heading: 'Print the kit: what each sheet is for',
      paragraphs: [
        'The kit mixes shared challenges with individual dice games so the table can move between talking together and playing side by side. Roll-and-mark-a-coordinate turns two dice into a column and row on a six-by-six grid, which makes it a gentle entry game that teaches coordinate reading without any elimination, while push-or-stop asks each player to bank points or risk them on one more roll. Both print on a single Letter or A4 page, and the browser print preview is worth checking before a stack of copies is made.',
        'The cooperative core of the kit is the map-repair challenge, describe-and-draw route game, allocation puzzle and pass-the-story game, each using a different shared skill: spatial repair, precise verbal description, arithmetic budgeting and collaborative writing. Rotating through skills matters, because a group that found word chains easy may find silent ordering or clue sorting genuinely hard, and the variety stops one confident voice dominating every activity.',
        'End the kit with the balance worksheet rather than another game. Creating a balanced dice score table asks the group to price each two-dice total by how often it actually occurs, and the playtest observation sheet then records what happened when the new table was tried. That pairing turns a fun evening into a small design exercise, and it is the natural bridge into designing a house variant for the next visit.',
      ],
      links: [
        { label: 'Print the push-or-stop points game', path: '/printables/dice-games-push-or-stop-points-game/' },
        { label: 'Print roll-and-mark-a-coordinate', path: '/printables/dice-games-roll-and-mark-a-coordinate/' },
        { label: 'Print the balanced dice score table worksheet', path: '/printables/dice-games-create-a-balanced-dice-score-table/' },
        { label: 'Print the playtest observation sheet', path: '/printables/game-design-templates-playtest-observation-sheet/' },
      ],
    },
    {
      heading: 'Facilitate so everyone plays: roles, hints and repairs',
      paragraphs: [
        'Cooperative games fail socially before they fail mathematically, usually because one player solves aloud while everyone else watches. Rotate concrete roles to prevent that: a token keeper who announces each repair before it is spent, a route walker who traces the proposed path with a finger, and a recorder who logs decisions on the sheet. Roles rotate every round or every challenge, so the person who repaired last time describes the route this time and the quietest player gets a structured turn to speak.',
        'Hints are part of cooperative play, not a penalty to be avoided. In describe-and-draw the describer may only use words, never gestures or partial drawings, and the drawer may ask clarifying questions, which keeps the challenge about communication rather than telepathy. In silent ordering the group arranges clue cards and only speaks after the order is committed, so a wrong order becomes shared information instead of one person being corrected in public. Agree the hint rules before the first challenge so asking for help never feels like breaking the game.',
        'Repairs and tokens should always be announced before they are spent. Naming the cell aloud in map repair, or the zone and amount in allocation, lets the whole table veto a wasteful spend while it is still free, and the log column on each sheet turns those announcements into a record the group can learn from. When a challenge is lost, read the log back together: most losses are one wasted token or one untested route, which is a fixable planning habit rather than a verdict on any player.',
      ],
      links: [
        { label: 'Print the describe-and-draw route game', path: '/printables/cooperative-paper-games-describe-and-draw-route-game/' },
        { label: 'Print the silent instruction ordering game', path: '/printables/cooperative-paper-games-silent-instruction-ordering-game/' },
        { label: 'Print the cooperative reflection sheet', path: '/printables/cooperative-paper-games-cooperative-game-reflection-sheet/' },
      ],
    },
    {
      heading: 'Dice without tears: push-or-stop risk and balanced scoring rows',
      paragraphs: [
        'Push-or-stop games are exciting because stopping is always available, which is exactly why they need a clear rule about what a bust costs. Decide before the first roll whether busting loses only the unbanked points from that turn or also a banked amount, and write the choice on the sheet, because the two versions produce completely different levels of tension. Younger or mixed groups usually enjoy the gentler version, where a bust ends the turn and the banked total is safe, and the drama comes from chasing one more roll rather than from losing everything.',
        'Balanced scoring starts from an honest fact: two fair dice do not make every total equally likely. Out of thirty-six ordered rolls, a total of seven occurs six times, six and eight occur five times each, and twelve occurs once, so a scoring row that pays the same for seven and twelve is not balanced at all. The balance worksheet makes the group enumerate the thirty-six outcomes, count each total, and then price rare totals with higher points and common totals with lower ones until the expected return of each row is roughly comparable.',
        'A browser dice roller with an explicit probability model can double-check the table before it is printed for a whole group, but it cannot rescue a table whose rows ignore the odds. After one test game, compare the actual scores per row with the priced expectations: if one row dominates every game, its price is too high however exciting winning it felt. Adjusting a single number and replaying is the whole design loop, and the observation sheet exists to capture which row dominated and by how much.',
      ],
      links: [
        { label: 'Open the Dice & Probability Roller', path: '/tools/dice-roller/' },
        { label: 'Compare two dice-game strategies', path: '/printables/dice-games-compare-two-dice-game-strategies/' },
      ],
    },
    {
      heading: 'Reflect, redesign one thing, and replay',
      paragraphs: [
        'Close the night with the reflection sheet while the games are still warm in memory. Each player names one moment where the group communicated well, one where the shared plan broke down, and one rule they would change, which surfaces improvements that the loudest player might otherwise bury. In cooperative challenges the useful reflections are usually about process, such as testing the route before spending tokens, rather than about who was right.',
        'Then change exactly one thing before the next session. Lower the price of the dominant scoring row, add one repair token and remove one blocked cell, or let the describer in describe-and-draw use one gesture phrase per round. Changing a single variable keeps the next evening legible: if the revised game flows better, the group knows which lever did it, and if it flows worse, the change can be reverted without unpicking three edits at once.',
        'Keep the completed sheets only if the group wants a record, and store them with the scores and repair logs together, because the logs are what make the next redesign smarter than guessing. A printed kit like this costs nothing to rerun, needs no account, and leaves the devices alone for most of the evening, which is precisely why it works for families, classrooms and mixed-age tables where the shared goal matters more than a winner.',
      ],
      steps: [
        'Read the shared goal and shared limit aloud before the first cooperative challenge.',
        'Rotate roles such as token keeper, route walker and recorder so every player speaks and writes.',
        'Announce every repair, token spend and scoring-row choice before it is committed.',
        'Price dice outcomes from the thirty-six-roll count, then compare test-game scores with expectations.',
        'Reflect together, change one rule or price, and replay to see whether that single change helped.',
      ],
      links: [
        { label: 'Browse cooperative paper games', path: '/printables/topics/cooperative-paper-games/' },
        { label: 'Browse dice and roll-and-write games', path: '/printables/topics/dice-games/' },
        { label: 'Read the Game Night Kit guide', path: '/guides/game-night-kit/' },
      ],
    },
  ],
  faq: [
    {
      question: 'How do you lose a cooperative paper game?',
      answer: 'The table loses together when the shared limit runs out before the goal is reached: repair tokens spent with the route still cut, six story rounds used without reaching the goal, or allocation tokens exhausted below a zone minimum. The loss belongs to the shared plan, and the sheet log usually shows which single decision could have changed it.',
    },
    {
      question: 'How many tokens does the map-repair challenge really need?',
      answer: 'The printed barrier runs from one edge of the map to the other, so no route exists until at least one cell on that chain is cleared. Groups have up to six tokens and should stop as soon as a route exists, which makes the puzzle about finding the cheapest breach rather than spending the whole budget.',
    },
    {
      question: 'Why is seven the most important total in two-dice scoring?',
      answer: 'Seven occurs six times in thirty-six ordered rolls, more than any other total, while twelve occurs once. A balanced score table therefore pays common totals such as seven fewer points and rare totals such as twelve more, which the balance worksheet derives by counting all thirty-six outcomes first.',
    },
    {
      question: 'What is the fairest push-or-stop bust rule for a mixed group?',
      answer: 'For mixed ages and mixed confidence, busting should cost only the points not yet banked in that turn, leaving earlier banked points safe. Groups who want higher tension can agree in advance that a bust also costs a banked amount, but the choice should be written on the sheet before the first roll.',
    },
  ],
};
