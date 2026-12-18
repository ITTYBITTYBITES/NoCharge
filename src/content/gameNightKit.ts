import type { GuideArticle } from './schemas';

export const gameNightKit: GuideArticle = {
  id: 'guide-game-night-kit', slug: 'game-night-kit', status: 'published',
  title: 'Game Night Kit: Print → Set Up → Play → Score',
  summary: 'A family and group-friendly activity kit combining printable brackets, paper games and scorecards with local browser companions and same-device Arcade games.',
  section: 'guides', kind: 'guide', category: 'Tabletop & Game Night',
  tags: ['game night', 'pass and play', 'printable', 'group activities'], featured: false,
  publishedAt: '2026-12-09', updatedAt: '2026-12-09',
  seo: { title: 'Game Night Kit — Print, Set Up, Play & Score | NoCharge', description: 'Print a bracket or scorecard, arrange groups, choose a same-device Arcade game, and record results with existing NoCharge tools. No accounts required.' },
  relatedSlugs: ['game-night-scorecard', 'tournament-bracket', 'dice-roller', 'visual-timer'],
  sections: [
    {
      heading: '1. Print: choose only the sheets you need',
      paragraphs: [
        'Start with the number of people, the space available, and how everyone wants to participate. This kit is a collection of existing NoCharge activities rather than a download that must be installed. You can run the whole evening on paper, share one browser, or switch between the two. Collect pencils, a flat writing surface and a device stand if people will take turns at a screen. Ask whether anyone prefers large print, a quieter activity, a partner, or extra thinking time. Choose a cooperative goal instead of an elimination contest when that better suits the group.',
        'Open the four-player or eight-player bracket when you want a simple single-elimination competition. These sheets have advancement lines and room for an agreed tie rule. Use the Game Night Scorecard for results that do not need a bracket. Print Dots & Boxes, the alignment board, or a letter-guessing sheet when you want a screen-free alternative. Every linked sheet supports US Letter and A4 through the existing paper-size control. Choose the size that matches your actual paper, inspect browser print preview, and print only the copies you need. The browser can also save the output as a PDF; no upload or special account is required.',
        'Paper games have their own printed instructions and are not saved copies of an Arcade board. Write the rules you are using before the first move, including whether a draw means a replay or a shared result. Keep answer keys hidden for any puzzle you add later. If the page looks clipped, return to print preview and check paper size and margins instead of assuming the printer will repair the layout. Navigation and advertising are excluded from the printable sheet output.',
      ],
      links: [
        { label: 'Print a four-player bracket', path: '/printables/tournament-brackets-four-player-single-elimination/' },
        { label: 'Print an eight-player bracket', path: '/printables/tournament-brackets-eight-player-single-elimination/' },
        { label: 'Print the Game Night Scorecard', path: '/printables/game-night-scorecard/' },
        { label: 'Browse winter game-night sheets', path: '/printables/holiday/' },
        { label: 'Print Dots & Boxes', path: '/printables/dots-and-boxes-pass-and-play/' },
        { label: 'Print an alignment board', path: '/printables/ultimate-tic-tac-toe-board/' },
        { label: 'Print a letter-guessing sheet', path: '/printables/two-player-hangman/' },
      ],
    },
    {
      heading: '2. Set Up: groups, bracket, dice and optional timing',
      paragraphs: [
        'The Team & Tournament Bracket Generator contains both browser companions: generate an elimination bracket or choose Split into groups for random team assignment. There is no separate random-team application to find. Enter between two and sixty-four player or team labels, preferably nicknames or initials rather than personal details. Random groups have balanced sizes, not balanced skills, friendships or accessibility needs. Review the assignment together and make human adjustments where appropriate. A random arrangement is a convenience, not a fairness certificate. The first-round byes in an incomplete bracket advance entrants automatically.',
        'Use the Dice & Probability Roller only when your chosen paper activity actually calls for dice. Its probability model assumes independent fair dice of the selected type and a fixed modifier; it does not implement every tabletop rule. The Visual Countdown & Interval Chime Timer is optional. Agree on a comfortable stopping point rather than imposing a countdown on a game whose rules are untimed. Start silently if sound could be distracting. Browser backgrounding, muted devices and power saving can delay cues, so keep an independent clock for anything time-sensitive. Pause the activity whenever someone needs an explanation or a break.',
        'Choose one place to record the official draw and results. Browser bracket names and winner choices are temporary and disappear on reload, so copy them to paper before closing a tab. Correcting an earlier winner also clears later selections. The tools perform their calculations locally, but this is not an offline installation guarantee: open the pages you need while connected. A printed bracket and a physical pencil provide a useful fallback if the device loses power or the browser closes.',
      ],
      links: [
        { label: 'Generate a tournament bracket', path: '/tools/tournament-bracket/' },
        { label: 'Random groups or teams — choose Split into groups', path: '/tools/tournament-bracket/' },
        { label: 'Open Dice & Probability Roller', path: '/tools/dice-roller/' },
        { label: 'Open the Visual Interval Timer', path: '/tools/visual-timer/' },
      ],
    },
    {
      heading: '3. Play: share one device or pass the paper',
      paragraphs: [
        'Choose from the same-device Arcade games below. Four in a Row and Last Token offer compact turn-taking activities; Dots & Boxes adds the familiar edge-and-box pattern. Checkers, Mancala, Reversi, Gomoku and Nine Men’s Morris offer different strategic rules and board layouts. Read each game’s own controls and scoring before beginning, especially when your group knows a different household variant. The browser does not supply a remote opponent, public matchmaking or online multiplayer. Players take turns using the same device, and the current player should finish a move before passing control.',
        'Pass the Picture is a shared creative activity rather than a head-to-head bracket match. Take turns adding a stroke or using its keyboard-friendly controls, then discuss the finished picture without forcing a winner. It works well as a noncompetitive station while another pair plays a strategy game. Keep the screen visible and stable, offer a comfortable input method, and allow people to participate as a partner or observer. None of these activities requires an Android installation or a public profile. This kit deliberately contains no adult-oriented app promotion, product showcase or app-store funnel.',
        'Avoid comparing scores across unrelated games. A Dots & Boxes score and a Reversi result represent different rules, and neither should be converted into a universal ranking. If you rotate stations, use the optional timer to announce a transition rather than declaring an unfinished position a loss. Agree beforehand whether to finish the current match, record a draw, or stop without scoring. Return links in Arcade history reopen a page; they do not restore the previous board. Keep any result you care about on the scorecard.',
      ],
      links: [
        { label: 'Play Dots & Boxes', path: '/arcade/dots-and-boxes/' },
        { label: 'Play Four in a Row', path: '/arcade/four-in-a-row/' },
        { label: 'Play Checkers', path: '/arcade/checkers/' },
        { label: 'Play Mancala', path: '/arcade/mancala/' },
        { label: 'Play Reversi', path: '/arcade/reversi/' },
        { label: 'Play Gomoku', path: '/arcade/gomoku/' },
        { label: "Play Nine Men's Morris", path: '/arcade/nine-mens-morris/' },
        { label: 'Play Last Token', path: '/arcade/last-token/' },
        { label: 'Play Pass the Picture', path: '/arcade/pass-the-picture/' },
      ],
    },
    {
      heading: '4. Score: record, check and close the session',
      paragraphs: [
        'After each match, let both players confirm the result before moving a name along the bracket. Record the game, players or team labels, agreed result and any replay on the printed scorecard. For a cooperative activity, write the shared goal and what the group achieved instead of inventing points. If a result is disputed, consult the rules or replay by agreement. A host can correct a browser bracket selection, but should check every later round because dependent winners are cleared. Taking a break is always allowed; the activity is not a test of personal worth.',
        'At the end, celebrate a thoughtful move, a helpful explanation or a funny drawing as well as a match win. Decide whether the paper should be kept by the group, taken home or recycled. Do not publish player names or results without permission. Clear temporary names from a shared browser when appropriate, and remember that closing a tab is different from deleting browser-local game records. For a future evening, bookmark this kit rather than expecting a saved tournament session. The same Print, Set Up, Play and Score sequence can be reused with a different group and a different selection of games, without creating accounts or collecting a public history.',
      ],
      links: [{ label: 'Return to the Game Night Scorecard', path: '/printables/game-night-scorecard/' }, { label: 'Browse more tabletop printables', path: '/printables/categories/tabletop-game-night/' }],
    },
  ],
};
