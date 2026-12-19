import type { ToolItem } from './schemas';

const PUBLISHED_ON = '2026-11-16';
type ToolSpec = Omit<ToolItem, 'id' | 'status' | 'section' | 'kind' | 'featured' | 'publishedAt' | 'updatedAt'> & { featured?: boolean };

function makeTool(spec: ToolSpec): ToolItem {
  return {
    ...spec,
    id: `tool-${spec.slug}`,
    status: 'published',
    section: 'tools',
    kind: 'tool',
    featured: spec.featured ?? false,
    publishedAt: PUBLISHED_ON,
    updatedAt: PUBLISHED_ON,
  };
}

export const phase3bToolEntries: readonly ToolItem[] = [
  makeTool({
    slug: 'discovery-wheel',
    title: 'Discovery Wheel',
    summary: "Filter all published lightweight Arcade browser games by verified countdown, players, input and pace, then rotate up to three matches.",
    category: 'Game discovery',
    tags: ['game discovery', 'catalog filters', 'countdown', 'local processing'],
    featured: false,
    seo: {
      title: 'Discovery Wheel — filter a game shortlist | NoCharge Tools',
      description: "Rotate a shortlist from all 32 lightweight Arcade browser games using verified countdown, player, input and pacing facts.",
    },
    relatedSlugs: ['game-finder', 'session-planner', 'random-activity', 'a-local-first-workflow-for-browser-tools'],
    assetIconId: 'discovery-wheel-tool',
    moduleId: 'discovery-wheel',
    moduleLoader: () => import('../modules/tools/DiscoveryWheel'),
    instructions: "Choose optional countdown, player, input and pace constraints. Include open-ended games leaves duration unrestricted. Spin advances one position through all matches, wrapping at the end; Reset filters restores the full catalog.",
    controls: [
      "Choose a known countdown cap only when you want to exclude open-ended activities.",
      "Set optional player, input, pace and progress constraints; every active filter must match.",
      "Spin the shortlist to advance one position, or Reset filters to restore the full pool."
    ],
    howItWorks: [
      "All 32 published lightweight Arcade browser games are included. App Experiences are a separate section and are never included, even when a richer HTML5 demo is playable locally. Shattered Foil, Barn Road Chronicles, Yearglass Sanctuary, Android app showcases and practical app release pages stay in their own Experience library and routes. The shared catalog supplies titles, summaries, canonical links and genre categories. Arcade player count, countdown pacing and record behavior come directly from the verified discovery tags rather than a separate two-game list. Android release showcases and non-playable utilities are not recommended as local browser games.",
      "A known countdown cap tests the actual round clock, not an estimated completion range. Sum Sprint has a 60-second countdown and Word Tile Rush has a 90-second countdown. Both may end early. Every other included activity is open-ended for planning purposes: an elapsed clock, ecosystem simulation or move counter is not a countdown deadline. No completion time is invented for those activities, so a selected numeric cap excludes them instead of promising they fit.",
      "Player choices distinguish solo activities from sharing one device through pass-and-play. Input choices use the documented Arcade controls: keyboard actions or native labeled button and form alternatives, pointer and touch. The input choices describe Arcade only: locally hosted HTML5 Experiences and app showcases are excluded from the eligible pool regardless of their supported controls. These labels describe supplied controls, not a hardware probe or a guarantee for every assistive technology, browser or device.",
      "Progress labels distinguish a single session from local records. Twenty Forty-Eight stores local best-score and highest-tile records; Nonogram stores completed-puzzle records. Neither restores the current board after reloading. App Experiences may offer their own save systems, preferences or deeper progression, but those capabilities are not mixed into these Arcade recommendations. Private browsing, cleared site data or unavailable storage can prevent local records from persisting.",
      "Every active constraint is applied together. A no-match result is intentional and asks you to broaden a choice rather than silently ignoring an answer. The pickers do not inspect recent plays, scores, journal notes or browser saves to create recommendations. Filter and budget changes remain in the open component, are not transmitted and reset on reload. Catalog changes arrive with a site update; opening a result follows its existing internal canonical link.",
      "The wheel preserves catalog order and displays at most three consecutive matches. Each press advances the starting offset by one, wrapping at the end, so every eligible entry is reachable. This is a rotating shortlist rather than a random draw, popularity ranking or recommendation score. With one match the spin button is disabled; with no matches the result area explains that no filter was skipped."
    ],
    workedExample: {
      "scenario": "A player wants no countdown, but also selects a known five-minute countdown cap.",
      "input": "Session limit: 5; Pace: No countdown.",
      "steps": [
        "The cap admits only Sum Sprint and Word Tile Rush, whose countdowns are known.",
        "Both are timed, so neither passes No countdown.",
        "Change Session limit to Include open-ended games to browse untimed activities."
      ],
      "result": "The conflicting combination has no matches. Pattern Pairs is open-ended, not a promised five-minute activity."
    },
    pitfalls: [
      "A countdown cap excludes open-ended games; it does not estimate how quickly you solve a puzzle.",
      "Countdown capacity excludes setup, pauses and breaks and may legitimately be zero.",
      "Local records are not saved boards, and browser-local records can be unavailable or cleared.",
      "Input labels describe the supplied controls, not a guarantee for a particular device."
    ],
    faq: [
      {
        "question": "Does this cover the whole Arcade?",
        "answer": "Yes. All 32 published lightweight Arcade browser games are included. App Experiences, HTML5 demos, app showcases and utilities are excluded, even when locally interactive."
      },
      {
        "question": "Why does a short countdown cap hide an untimed game?",
        "answer": "Its completion time is unknown. Choose Include open-ended games rather than treating an untimed game as guaranteed to fit."
      },
      {
        "question": "Are my answers or play history saved?",
        "answer": "No. These tools keep only the current page state and do not read game saves or transmit preferences."
      }
    ],
  }),
  makeTool({
    slug: 'game-finder',
    title: 'Game Finder',
    summary: "Answer optional questions about countdowns, players, pace, input and category to find Arcade browser games across the full verified catalog.",
    category: 'Game discovery',
    tags: ['game discovery', 'quiz', 'catalog filters', 'keyboard access'],
    seo: {
      title: 'Game Finder — build a NoCharge game shortlist | NoCharge Tools',
      description: "Find matching Arcade browser games across all 32 Arcade games with verified pacing, player, category and progress facts.",
    },
    relatedSlugs: ['discovery-wheel', 'session-planner', 'random-activity', 'a-local-first-workflow-for-browser-tools'],
    assetIconId: 'game-finder-tool',
    moduleId: 'game-finder',
    moduleLoader: () => import('../modules/tools/GameFinder'),
    instructions: "Choose answers in any question groups. Include open-ended games leaves duration unrestricted. Every selected constraint must match; results are alphabetical, not ranked. Reset answers restores the full catalog.",
    controls: [
      "Choose optional countdown, player, pace, input, category and progress answers.",
      "Read Arcade progress labels and open the canonical Arcade or Experience result link.",
      "Choose Reset answers to remove every constraint."
    ],
    howItWorks: [
      "All 32 published lightweight Arcade browser games are included. App Experiences are a separate section and are never included, even when a richer HTML5 demo is playable locally. Shattered Foil, Barn Road Chronicles, Yearglass Sanctuary, Android app showcases and practical app release pages stay in their own Experience library and routes. The shared catalog supplies titles, summaries, canonical links and genre categories. Arcade player count, countdown pacing and record behavior come directly from the verified discovery tags rather than a separate two-game list. Android release showcases and non-playable utilities are not recommended as local browser games.",
      "A known countdown cap tests the actual round clock, not an estimated completion range. Sum Sprint has a 60-second countdown and Word Tile Rush has a 90-second countdown. Both may end early. Every other included activity is open-ended for planning purposes: an elapsed clock, ecosystem simulation or move counter is not a countdown deadline. No completion time is invented for those activities, so a selected numeric cap excludes them instead of promising they fit.",
      "Player choices distinguish solo activities from sharing one device through pass-and-play. Input choices use the documented Arcade controls: keyboard actions or native labeled button and form alternatives, pointer and touch. The input choices describe Arcade only: locally hosted HTML5 Experiences and app showcases are excluded from the eligible pool regardless of their supported controls. These labels describe supplied controls, not a hardware probe or a guarantee for every assistive technology, browser or device.",
      "Progress labels distinguish a single session from local records. Twenty Forty-Eight stores local best-score and highest-tile records; Nonogram stores completed-puzzle records. Neither restores the current board after reloading. App Experiences may offer their own save systems, preferences or deeper progression, but those capabilities are not mixed into these Arcade recommendations. Private browsing, cleared site data or unavailable storage can prevent local records from persisting.",
      "Every active constraint is applied together. A no-match result is intentional and asks you to broaden a choice rather than silently ignoring an answer. The pickers do not inspect recent plays, scores, journal notes or browser saves to create recommendations. Filter and budget changes remain in the open component, are not transmitted and reset on reload. Catalog changes arrive with a site update; opening a result follows its existing internal canonical link.",
      "The finder shows every matching result, sorted alphabetically using the site’s pinned display comparison. Its category choices are generated from the shared catalog labels, excluding App Experiences, rather than a hand-picked logic, memory and quick-round vocabulary. Changing a radio answer immediately recomputes the intersection. No popularity weight, quality score or inferred personal preference changes the order."
    ],
    workedExample: {
      "scenario": "A player wants an untimed solo memory activity without a guessed finish time.",
      "input": "Include open-ended games; Solo; No countdown; Category: Memory puzzle.",
      "steps": [
        "The finder keeps untimed solo entries in the selected category.",
        "Memory Match satisfies those facts.",
        "Timed games and other categories are excluded without changing the selected answers."
      ],
      "result": "Memory Match appears with its actual single-session progress label, not a guessed completion range."
    },
    pitfalls: [
      "A countdown cap excludes open-ended games; it does not estimate how quickly you solve a puzzle.",
      "Countdown capacity excludes setup, pauses and breaks and may legitimately be zero.",
      "Local records are not saved boards, and browser-local records can be unavailable or cleared.",
      "Input labels describe the supplied controls, not a guarantee for a particular device."
    ],
    faq: [
      {
        "question": "Does this cover the whole Arcade?",
        "answer": "Yes. All 32 published lightweight Arcade browser games are included. App Experiences, HTML5 demos, app showcases and utilities are excluded, even when locally interactive."
      },
      {
        "question": "Why does a short countdown cap hide an untimed game?",
        "answer": "Its completion time is unknown. Choose Include open-ended games rather than treating an untimed game as guaranteed to fit."
      },
      {
        "question": "Are my answers or play history saved?",
        "answer": "No. These tools keep only the current page state and do not read game saves or transmit preferences."
      }
    ],
  }),
  makeTool({
    slug: 'session-planner',
    title: 'Session Planner',
    summary: "Plan a break across all 32 lightweight Arcade browser games with verified countdown capacity and clear open-ended and Arcade progress labels.",
    category: 'Game discovery',
    tags: ['session planning', 'countdown', 'catalog filters', 'local processing'],
    seo: {
      title: 'Session Planner — plan a browser-play break | NoCharge Tools',
      description: "Plan browser play using actual countdown lengths, player and input filters, open-ended labels and browser-local progress facts.",
    },
    relatedSlugs: ['discovery-wheel', 'game-finder', 'random-activity', 'a-local-first-workflow-for-browser-tools'],
    assetIconId: 'session-planner-tool',
    moduleId: 'session-planner',
    moduleLoader: () => import('../modules/tools/SessionPlanner'),
    instructions: "Enter a budget from one to 240 minutes, then optionally filter by players, input and progress. All matching entries remain visible. Countdown capacity uses actual round timers; open-ended activities have no run estimate and no promised finish time.",
    controls: [
      "Enter a numeric minute budget; blank or zero falls back to ten, and finite values are rounded and bounded to one through 240.",
      "Choose optional player, input and progress filters.",
      "Compare countdown capacity, open-ended status and Arcade progress labels across all matches."
    ],
    howItWorks: [
      "All 32 published lightweight Arcade browser games are included. App Experiences are a separate section and are never included, even when a richer HTML5 demo is playable locally. Shattered Foil, Barn Road Chronicles, Yearglass Sanctuary, Android app showcases and practical app release pages stay in their own Experience library and routes. The shared catalog supplies titles, summaries, canonical links and genre categories. Arcade player count, countdown pacing and record behavior come directly from the verified discovery tags rather than a separate two-game list. Android release showcases and non-playable utilities are not recommended as local browser games.",
      "A known countdown cap tests the actual round clock, not an estimated completion range. Sum Sprint has a 60-second countdown and Word Tile Rush has a 90-second countdown. Both may end early. Every other included activity is open-ended for planning purposes: an elapsed clock, ecosystem simulation or move counter is not a countdown deadline. No completion time is invented for those activities, so a selected numeric cap excludes them instead of promising they fit.",
      "Player choices distinguish solo activities from sharing one device through pass-and-play. Input choices use the documented Arcade controls: keyboard actions or native labeled button and form alternatives, pointer and touch. The input choices describe Arcade only: locally hosted HTML5 Experiences and app showcases are excluded from the eligible pool regardless of their supported controls. These labels describe supplied controls, not a hardware probe or a guarantee for every assistive technology, browser or device.",
      "Progress labels distinguish a single session from local records. Twenty Forty-Eight stores local best-score and highest-tile records; Nonogram stores completed-puzzle records. Neither restores the current board after reloading. App Experiences may offer their own save systems, preferences or deeper progression, but those capabilities are not mixed into these Arcade recommendations. Private browsing, cleared site data or unavailable storage can prevent local records from persisting.",
      "Every active constraint is applied together. A no-match result is intentional and asks you to broaden a choice rather than silently ignoring an answer. The pickers do not inspect recent plays, scores, journal notes or browser saves to create recommendations. Filter and budget changes remain in the open component, are not transmitted and reset on reload. Catalog changes arrive with a site update; opening a result follows its existing internal canonical link.",
      "The planner displays every matching card alphabetically, with no twelve-card cutoff. It divides the bounded minute budget by the actual countdown length and rounds down, without forcing a minimum of one. This is countdown capacity only: rules reading, setup, pauses, switching and breaks are not included. Open-ended activities show no numeric run count; a longer budget does not turn unknown completion times into measured estimates."
    ],
    workedExample: {
      "scenario": "A player compares actual countdown capacity with an open-ended activity.",
      "input": "Budget: 10 minutes; Sum Sprint: 1 minute; Word Tile Rush: 1.5 minutes.",
      "steps": [
        "For Sum Sprint calculate floor(10 ÷ 1) = 10 countdowns.",
        "For Word Tile Rush calculate floor(10 ÷ 1.5) = 6 countdowns.",
        "For Pattern Pairs show an open-ended label, not an invented run count."
      ],
      "result": "The capacity excludes setup and breaks and is not a promise that ten complete play cycles fit."
    },
    pitfalls: [
      "A countdown cap excludes open-ended games; it does not estimate how quickly you solve a puzzle.",
      "Countdown capacity excludes setup, pauses and breaks and may legitimately be zero.",
      "Local records are not saved boards, and browser-local records can be unavailable or cleared.",
      "Input labels describe the supplied controls, not a guarantee for a particular device."
    ],
    faq: [
      {
        "question": "Does this cover the whole Arcade?",
        "answer": "Yes. All 32 published lightweight Arcade browser games are included. App Experiences, HTML5 demos, app showcases and utilities are excluded, even when locally interactive."
      },
      {
        "question": "Does a short budget hide an untimed game?",
        "answer": "No. The budget changes countdown capacity only. Open-ended games remain visible without a run estimate; player, input and progress filters determine which entries appear."
      },
      {
        "question": "Are my answers or play history saved?",
        "answer": "No. These tools keep only the current page state and do not read game saves or transmit preferences."
      }
    ],
  }),
  makeTool({
    slug: 'random-activity',
    title: 'Random Activity Picker',
    summary: 'Draw one equally likely item from the currently published NoCharge registry, including games, experiences, tools, and guides, without saving a pick history.',
    category: 'Discovery',
    tags: ['random pick', 'discovery', 'published catalog', 'no history'],
    seo: {
      title: 'Random Activity Picker — draw a NoCharge entry | NoCharge Tools',
      description: 'Pick one published NoCharge game, experience, tool, or guide with equal per-entry probability and no saved draw history.',
    },
    relatedSlugs: ['discovery-wheel', 'game-finder', 'session-planner', 'a-local-first-workflow-for-browser-tools'],
    assetIconId: 'random-activity-tool',
    moduleId: 'random-activity',
    moduleLoader: () => import('../modules/tools/RandomActivity'),
    instructions: 'Press Pick an activity to draw one published registry entry. The result links to that entry’s canonical page. Press the button again for a new draw or Clear pick to remove the visible result; repeats are allowed and there is no preference form or category weight.',
    controls: [
      'Choose Pick an activity to select from the current published registry.',
      'Open the result link to visit its existing detail page.',
      'Use Clear pick to remove the displayed choice without changing the catalog.',
    ],
    howItWorks: [
      'The eligible pool is built from entries the content registry currently marks published. That single pool includes the supported sections rather than a manually typed list of a few favorite pages. Draft and archived records are not eligible. The selection unit is an entry, not a section, so a section with more published entries naturally has more intervals in the pool.',
      'On a press, the browser’s ordinary pseudorandom number generator produces a value from zero up to but not including one. Multiplying by the number of entries and taking the floor chooses an integer position. Each position therefore occupies an equal-sized interval. The tool clamps the computed position to the final valid index as a defensive check for a nonstandard test shim that returns exactly one.',
      'A fresh draw is independent of the previous visible result. The picker does not remove the previous item from the pool, so an immediate repeat is possible. It does not maintain a queue, shuffle bag, genre balance, weighted probability, or random seed. A run of several draws can look uneven even when every entry had the same probability on each press.',
      'The result shows the selected entry’s title, section, summary, and canonical path using the current registry data. It does not invent an explanation about why the choice suits a person, because the calculation has no mood, time, preference, or health inputs. A result is simply a way to open one item from the published collection.',
      'Selection state stays in the open page. Clear pick removes that visible value, while reloading creates a fresh empty state. The tool does not save a history, identify a visitor, send a pick to a server, or change any game result. The catalog can change only when the site’s published registry changes in a later build.',
    ],
    workedExample: {
      scenario: 'A registry contains four published entries and the browser draw returns 0.62.',
      input: 'Pool size: 4. Random value: 0.62.',
      steps: [
        'Multiply the draw by the pool size: 0.62 × 4 = 2.48.',
        'Take the floor: 2. Array positions begin at zero, so position two is the third entry.',
        'Render that entry’s title and canonical link in the result card.',
      ],
      result: 'The third pool entry appears. A later press can choose it again because there is no repeat-avoidance state.',
    },
    pitfalls: [
      'Equal probability applies per entry, not per section; a section with more entries has a larger share of the total pool.',
      'A short sequence of random draws can contain repeats or leave some entries unselected without indicating a faulty algorithm.',
      'The standard browser pseudorandom generator is for casual navigation, not prizes, cryptographic decisions, or audited lotteries.',
      'The picker cannot infer mood, available time, accessibility needs, or a person’s interests from the random result.',
    ],
    faq: [
      { question: 'Can the same activity appear twice in a row?', answer: 'Yes. Every press draws from the full published pool again; no previous item is removed or down-weighted.' },
      { question: 'Are tools and games equally likely?', answer: 'Each eligible entry is equally likely. If there are more games than tools, the combined chance of drawing a game is larger because more individual entries belong to that section.' },
      { question: 'Does the picker store my results?', answer: 'No. The visible choice is page state only. Reloading clears it, and no pick history or seed is written to browser storage.' },
    ],
  }),
  makeTool({
    slug: 'ambient-mixer',
    title: 'Ambient Mixer',
    summary: 'Choose among four small procedural sound textures generated by Web Audio after a deliberate Play action, with master and channel volume, mute, visibility pause, and an explicit Stop control.',
    category: 'Audio',
    tags: ['procedural audio', 'Web Audio', 'soundscape', 'user controlled'],
    seo: {
      title: 'Ambient Mixer — create procedural browser sound | NoCharge Tools',
      description: 'Play four locally synthesized sound textures with a browser audio mixer that starts only by gesture, pauses on hidden tabs, and stores no choice.',
    },
    relatedSlugs: ['singing-bowl-engine', 'a-local-first-workflow-for-browser-tools'],
    assetIconId: 'ambient-mixer-tool',
    moduleId: 'ambient-mixer',
    moduleLoader: () => import('../modules/tools/AmbientMixer'),
    instructions: 'Select a soundscape, set a comfortable volume, and press Play soundscape to create audio. Use Stop to end it. Changing the selection updates the active texture; the page stops audio while hidden and when the page is left. Press Play again after returning.',
    controls: [
      'Choose Meadow air, Flowing stream, Night field, or Soft tones from the labeled menu.',
      'Set master, noise, and tone levels from zero to one hundred percent before or during playback; use Mute for temporary silence.',
      'Press Play to create audio after a user gesture and Stop to close the current sound graph.',
    ],
    howItWorks: [
      'The mixer creates its AudioContext only when the Play button is pressed. If a browser does not expose Web Audio, refuses context creation, or rejects a resume request, the page reports that audio is unavailable instead of pretending that it started. No audio begins merely because the route loaded, a choice changed, or a volume slider moved.',
      'Each scene is a small procedural graph. Some combine slowly changing filtered brown noise with softly pulsing tones, while the soft-tones option uses a few sine oscillators without a recorded sample. The nature-inspired presets are synthetic textures, not recordings of a meadow, stream, or night field. The master and channel gains follow the selected percentages, while the individual sound sources are attenuated to a deliberately low internal level. These are synthesized textures, not downloadable recordings, songs, spoken content, or remote streams.',
      'The volume and channel controls immediately update the active gains. Selecting another scene while audio is active replaces the source nodes in the same graph. If the user stops first, the selected label remains ready but no source node is running. Mute or a zero master level silences output without changing the selected texture.',
      'When the document becomes hidden, the source nodes stop and the AudioContext closes; the status asks the user to press Play again after returning. A pagehide event and component cleanup also stop nodes and close the context. A pending audio start can be cancelled with Stop.',
      'The scene and volume can be initialized from optional URL parameters, but malformed, unknown, or out-of-range values fall back to the default scene and level. The query is not a command to start audio. No local storage preference is written, and there is no audio upload, account, analytics call, or separate permission request in the module.',
    ],
    workedExample: {
      scenario: 'A user wants to preview the flowing texture quietly and stop it before leaving the page.',
      input: 'Scene: Flowing stream. Volume: 20 percent.',
      steps: [
        'Select Flowing stream and set the range control to 20.',
        'Press Play soundscape so the browser receives a direct user gesture for AudioContext creation.',
        'Press Stop before navigating away; the source nodes are stopped and the context is closed.',
      ],
      result: 'The mixer generates a low-level filtered-noise texture only during playback. There is no downloaded file, saved selection, or audio continuing after Stop.',
    },
    pitfalls: [
      'A browser autoplay policy may reject audio initialization; pressing Play again after a direct gesture is the intended retry.',
      'The percentage controls an internal gain ceiling, not a calibrated loudness or safe listening level on every device.',
      'A browser may delay background lifecycle events; use Stop when immediate silence is important.',
      'These procedural textures are not recordings and are not represented as a treatment, concentration aid, or health intervention.',
    ],
    faq: [
      { question: 'Does the mixer download or stream sound files?', answer: 'No. Its oscillators and noise buffer are created locally through Web Audio after Play. The page does not fetch a recording or music file.' },
      { question: 'Will a selected scene start automatically after reload?', answer: 'No. URL parameters may initialize the menu and slider, but playback always requires a deliberate Play action.' },
      { question: 'What happens when I switch tabs?', answer: 'The sound stops and the context closes when the page is hidden. Press Play after returning to start again.' },
    ],
  }),
  makeTool({
    slug: 'singing-bowl-engine',
    title: 'Singing Bowl Engine',
    summary: 'Arrange and tune up to sixteen generated bowl tones, load harmonic reference sets, strike sounds on demand, and share the arrangement through a URL fragment.',
    category: 'Audio',
    tags: ['Web Audio', 'tone synthesis', 'URL sharing', 'interactive instrument'],
    seo: {
      title: 'Singing Bowl Engine — arrange browser-generated tones | NoCharge Tools',
      description: 'Tune and strike up to sixteen synthesized bowl tones, load three reference presets, and share frequencies in the URL without saving them to storage.',
    },
    relatedSlugs: ['ambient-mixer', 'a-local-first-workflow-for-browser-tools', 'creator-aspect-ratio-ppi-tempo'],
    assetIconId: 'singing-bowl-tool',
    moduleId: 'singing-bowl-engine',
    moduleLoader: () => import('../modules/tools/SingingBowlEngine'),
    instructions: 'Set a frequency and profile, add a bowl, then use its Strike button for a short generated tone. Select a row to tune that bowl, load a preset to replace the current arrangement, or clear it. A shareable URL stores the small arrangement in the hash fragment; there is no automatic clipboard write or local-storage save.',
    controls: [
      'Tune the selected bowl from 100 through 880 Hz and choose Bronze-like or Quartz-like partials.',
      'Add a bowl, strike an existing row, or remove one; the arrangement is limited to sixteen tones.',
      'Load Pentatonic, Solfeggio, or Chakra reference frequencies, then show the current share URL if needed.',
    ],
    howItWorks: [
      'The instrument represents each bowl as a frequency and a synthesis profile. Bronze-like tones use a small set of partials with a triangle component; quartz-like tones use sine partials. Striking creates oscillators and an amplitude envelope only after the user activates a Strike button. The envelope rises quickly and fades over a short interval, so no sound loops indefinitely when a person forgets to stop it.',
      'The frequency slider is bounded to 100–880 hertz and rounds its value to an integer. Selecting a bowl loads its current frequency and profile into the controls. Changing the slider retunes that selected entry; with no selected bowl, the same range prepares the next bowl to be added. The profile menu updates the selected item or sets the profile for a future addition.',
      'The Pentatonic, Solfeggio, and Chakra menus load fixed reference frequency lists and replace the current arrangement. The interface labels them as frequency presets, not a medical, spiritual, or tuning-standard guarantee. A preset creates one bowl per listed frequency and alternates the two synthesis profiles so the arrangement remains inspectable and editable.',
      'An arrangement contains at most sixteen bowls. This bound keeps the page responsive and prevents an excessively long share fragment. Adding a seventeenth item is blocked with an explanatory status. Removing a selected bowl moves selection to the first remaining item; clearing removes all entries. A page loaded from a URL ignores invalid rows and values outside the supported frequency interval.',
      'The compact share string is written into the current URL fragment with `history.replaceState`, so a refresh or copied link can restore the frequencies and profiles. It is not uploaded or stored in local storage. A URL fragment can remain in browser history, bookmarks, screenshots, or a message if you choose to share it, so inspect the address before sending it to another person.',
      'AudioContext is created lazily on a strike and resumes only within that button action. A browser without Web Audio or one that refuses audio reports a failure in the live status while preserving the visual controls. The module suspends its context when the page becomes hidden and closes it when the tool unmounts, reducing the chance of a lingering audio graph.',
    ],
    workedExample: {
      scenario: 'Create a three-tone arrangement, tune the middle entry, then produce a link that another browser can open.',
      input: 'Start with the Pentatonic preset; tune the second bowl to 300 Hz.',
      steps: [
        'Load Pentatonic to create its five reference tones.',
        'Select Bowl 2 and move the frequency control to 300 Hz; the URL fragment updates with the new value.',
        'Choose Show share URL to display the current address for review and copying.',
      ],
      result: 'The shared fragment contains only the selected bowl frequencies and profiles. The receiving page restores the arrangement visually but still requires a Strike gesture before generating audio.',
    },
    pitfalls: [
      'The preset names are labels for fixed frequency lists, not proof that a tone has a health effect or universal tuning meaning.',
      'Audio may be unavailable even when the arrangement renders correctly; browser policy and device support control sound output.',
      'The share fragment is visible in the URL and can be copied into history or messages; do not treat it as hidden storage.',
      'The sixteen-bowl ceiling is intentional. Removing one item is required before another can be added to a full arrangement.',
    ],
    faq: [
      { question: 'Does the page play sound as soon as it opens?', answer: 'No. It restores tone settings from the fragment if present, but the browser audio graph is created only after a Strike button is activated.' },
      { question: 'Where is my arrangement saved?', answer: 'It is represented in the page URL fragment. The module does not write it to local storage or send it to a server.' },
      { question: 'Why does a preset replace my custom bowls?', answer: 'Each preset loads a known frequency set as a complete arrangement. If you want to preserve a custom layout, copy its URL before selecting a preset.' },
    ],
  }),
  makeTool({
    slug: 'reduced-motion-tester',
    title: 'Reduced Motion Preference Tester',
    summary: 'Read the live prefers-reduced-motion media query, observe a CSS demonstration, and distinguish a browser preference report from a full accessibility or health assessment.',
    category: 'Accessibility',
    tags: ['reduced motion', 'matchMedia', 'accessibility education', 'no preference storage'],
    seo: {
      title: 'Reduced Motion Tester — inspect the browser preference | NoCharge Tools',
      description: 'Check the live prefers-reduced-motion query, see a pulse stop under the matching CSS rule, and learn what a non-match cannot prove.',
    },
    relatedSlugs: ['focus-order-demo', 'touch-target-checker', 'zoom-visualizer', 'a-practical-guide-to-interface-contrast'],
    assetIconId: 'reduced-motion-tool',
    moduleId: 'reduced-motion-tester',
    moduleLoader: () => import('../modules/tools/ReducedMotionTester'),
    instructions: 'Read the status line to see whether this browser reports a reduced-motion preference. The demonstration dot is animated under the ordinary preference and stopped by a CSS media query when reduction is requested. Change the setting in your operating system or browser tools; this page reads it but never alters it.',
    controls: [
      'Read the live status for the reduce query, a non-match, or an unsupported browser feature.',
      'Change the preference in the operating system or browser developer tools and watch for a status update.',
      'Observe the dot’s CSS animation stop when the reduce query matches.',
    ],
    howItWorks: [
      'The module asks the browser for `matchMedia` with the exact `prefers-reduced-motion: reduce` query. Its initial result is read after the component mounts, then a change listener updates the displayed status when the browser notifies the page. Modern event methods are preferred; older implementations can use the matching legacy listener method when available.',
      'The demonstration effect is CSS rather than a JavaScript animation loop. A media rule disables the pulse when the query matches, which illustrates that the preference can be honored without continuously polling the operating system. The page also names the relevant state in text so that the explanation does not depend on seeing movement or distinguishing a color.',
      'A non-match means only that the query currently evaluates false. It can mean the user has not requested the reduction, or that an older or restricted browser does not expose the media feature. The status is therefore careful not to describe the result as a diagnosis, a guarantee that motion is safe, or evidence about another website’s behavior.',
      'The preference is read live and kept only in React component state. The tool does not open operating-system settings, modify a browser preference, write a NoCharge profile, or infer a person’s reasons. Reloading reads the current browser result again. If the API is missing or throws, the tool reports that it could not read the query instead of treating the failure as a no-preference result.',
      'Reduced motion is one display signal among many accessibility considerations. The page does not measure flashes, contrast, focus order, animation duration on other routes, or compatibility with a particular assistive technology. Its single dot is a narrow demonstration of one CSS preference, not an audit of a whole interface or a promise that every animation should always be removed.',
    ],
    workedExample: {
      scenario: 'The operating system is set to reduce motion and the browser exposes the corresponding media query.',
      input: 'Query: `(prefers-reduced-motion: reduce)`; matches: true.',
      steps: [
        'The component reads `matches` and reports that reduction is on.',
        'The CSS media rule sets the demo dot’s animation to none.',
        'Changing the system preference emits a query change event and refreshes the status text.',
      ],
      result: 'The status and dot demonstrate the browser’s current report. The tester does not change the setting or assess the effect of motion on a person.',
    },
    pitfalls: [
      'A false result is not a safety statement and may also reflect missing browser support.',
      'This page cannot change the operating-system option; make that change in the appropriate system or browser control.',
      'The demonstration covers one CSS pulse and does not inspect motion on other routes or third-party pages.',
      'Motion preference is distinct from sound, flash frequency, keyboard operation, or a medical assessment.',
    ],
    faq: [
      { question: 'Can this tester turn reduced motion on?', answer: 'No. It reads the browser’s live query. Change the preference in the operating-system accessibility settings or use browser developer tools to emulate it.' },
      { question: 'What does a non-match mean?', answer: 'The query is false or unavailable at that moment. It does not prove that animation is suitable for every person or that another page honors the preference.' },
      { question: 'Is the preference saved by NoCharge?', answer: 'No. The result is held for display in the open page and is not written to browser storage.' },
    ],
  }),
  makeTool({
    slug: 'touch-target-checker',
    title: 'Touch Target Size Checker',
    summary: 'Draw or enter a rectangle to compare its rounded width and height with 24- and 44-CSS-pixel references without claiming a complete WCAG audit.',
    category: 'Accessibility',
    tags: ['target size', 'CSS pixels', 'pointer input', 'accessibility limits'],
    seo: {
      title: 'Touch Target Checker — measure CSS-pixel dimensions | NoCharge Tools',
      description: 'Draw or enter a target size, compare both dimensions with 24 and 44 CSS pixels, and review the limits of this small measurement demo.',
    },
    relatedSlugs: ['reduced-motion-tester', 'focus-order-demo', 'zoom-visualizer', 'a-practical-guide-to-interface-contrast'],
    assetIconId: 'touch-target-tool',
    moduleId: 'touch-target-checker',
    moduleLoader: () => import('../modules/tools/TouchTargetChecker'),
    instructions: 'Drag within the drawing area to measure a rectangle, or enter width and height values from 0 to 2,000 CSS pixels as a keyboard-accessible alternative. Each dimension is rounded to the nearest CSS pixel and compared independently. Clear measurement removes the displayed rectangle and resets both manual fields.',
    controls: [
      'Drag with a pointer or touch contact to draw opposite corners; dragging in reverse is supported.',
      'Enter finite width and height values from 0 to 2,000 for a keyboard-only measurement path.',
      'Read both dimensions and the threshold explanation, then clear the sample if desired.',
    ],
    howItWorks: [
      'During a drag, the module records the start point relative to the drawing region and captures the active pointer. Each movement is converted from viewport coordinates to local CSS coordinates and clamped to the region’s edges. Absolute differences calculate width and height, so drawing from bottom-right toward top-left reports the same dimensions as drawing in the other direction.',
      'The readout rounds each measured dimension separately to the nearest CSS pixel. Manual entries must be finite and stay between zero and 2,000; pointer drags are bounded by the drawing area. The comparison requires both width and height to reach a threshold; a large area cannot compensate for a short side. The 24- and 44-pixel squares are references for discussion, not neighboring controls measured by the tool.',
      'The sample compares the two numeric references and does not attempt to implement every exception, spacing rule, or context in WCAG target-size criteria. A displayed 24-pixel value is not a complete conformance claim. It does not measure distance between targets, surrounding controls, overlapping hit areas, the real page zoom state, or the geometry of another website.',
      'The values use CSS pixels, which are layout units rather than millimeters or raw physical pixels. Browser zoom, device-pixel ratio, operating-system scaling, and screen characteristics affect how a control appears physically. A rectangle’s result therefore describes the drawing in this page’s current coordinate system and should not be translated directly into a physical-size claim.',
      'Pointer capture keeps a drag associated with the drawing area when the contact moves outside its original point. Coordinates are clamped so an overshoot does not create a rectangle beyond the visible stage. Pointer cancellation ends the active gesture. The sample is not saved; clearing it or reloading the page discards the drawing and any manual values.',
    ],
    workedExample: {
      scenario: 'A drawn rectangle measures 100 pixels wide and 30 pixels high after rounding.',
      input: 'Width 100 CSS px; height 30 CSS px.',
      steps: [
        'Compare width 100 with the 24- and 44-pixel references; it reaches both.',
        'Compare height 30; it reaches 24 but remains below 44.',
        'Use the stricter dimension result rather than multiplying the two dimensions into an area.',
      ],
      result: 'The rectangle reaches the 24-pixel reference in both directions, but not the 44-pixel reference in height. Spacing and exceptions remain untested.',
    },
    pitfalls: [
      'A rounded result can conceal a fraction near a boundary; inspect unrounded geometry when the decision has formal consequences.',
      'Width and height are separate checks; a large area or one long side cannot repair a short opposite side.',
      'CSS pixels do not equal a fixed physical millimeter measurement across displays and zoom settings.',
      'The demo measures its own drawing, not rendered controls on another page or complete WCAG conformance.',
    ],
    faq: [
      { question: 'Does the checker inspect my website?', answer: 'No. It measures the rectangle drawn in this module or values typed into its fields. A real page needs rendered geometry and a broader accessibility review.' },
      { question: 'Why does a 100 by 30 rectangle not reach 44?', answer: 'Both dimensions must meet the reference. The height is only 30 CSS pixels, even though the width is much larger.' },
      { question: 'Does 24 pixels prove WCAG conformance?', answer: 'No. The demo does not evaluate every target-size exception, spacing condition, input context, or other accessibility requirement.' },
    ],
  }),
  makeTool({
    slug: 'storage-inspector',
    title: 'Local Storage Key Inspector',
    summary: 'On request, enumerate localStorage key names in the NoCharge prefix while excluding the consent key, without reading values or changing browser data.',
    category: 'Privacy & storage',
    tags: ['localStorage', 'read-only', 'key names', 'privacy'],
    seo: {
      title: 'Local Storage Inspector — list NoCharge key names only | NoCharge Tools',
      description: 'Scan this origin for NoCharge-prefixed localStorage key names while excluding consent; the read-only tool never reads stored values or deletes data.',
    },
    relatedSlugs: ['a-local-first-workflow-for-browser-tools', 'json-workbench', 'word-counter'],
    assetIconId: 'storage-inspector-tool',
    moduleId: 'storage-inspector',
    moduleLoader: () => import('../modules/tools/StorageInspector'),
    instructions: 'Press Scan this browser to enumerate localStorage keys for the current origin. Only names beginning with `nocharge:` are shown, and the exact `nocharge:consent` key is excluded. If the browser denies access, the tool displays a failure message. Clearing displayed results affects only the page, not stored data.',
    controls: [
      'Choose Scan this browser to request a one-time enumeration of key names.',
      'Review the alphabetically sorted matching names; no stored value appears in the results.',
      'Use Clear displayed results to remove the current list from the page without deleting browser data.',
    ],
    howItWorks: [
      'The scan runs only after a button press and enumerates the current origin’s localStorage collection through its length and key-name operations. Each returned name is tested for the exact `nocharge:` prefix. The analytics-consent key is excluded by exact equality. The tool never calls `getItem`, indexes a value, parses saved JSON, reads cookies, or inspects IndexedDB.',
      'Names that pass the filter are sorted with the browser’s locale comparison and displayed as text. A name can be unfamiliar or absent from a current documentation table; that observation does not prove that its value is malformed or that the browser contains a problem. This V2 inspector labels unknown names as unlisted and does not invent a purpose from a key string.',
      'The utility is intentionally read-only. It has no set, remove, clear, or export action for localStorage. Clear displayed results only replaces the React state that renders the current list. To remove site data, use a purpose-built privacy control or the browser’s own site-data settings after considering what other features may depend on that data.',
      'Access can fail when a browser blocks storage, a privacy setting denies the operation, or the page runs in a restricted context. The scan wraps storage enumeration in a catch path and reports that failure. If a later scan fails, previously displayed results are cleared so an old list cannot be mistaken for the current profile.',
      'The origin boundary matters. The page can see only storage available to this origin in this browser profile, not data belonging to another site, browser, device, private session, or application. The current V2 theme preferences use separate names that do not match this colon-prefixed filter, so an empty result does not mean that the browser has no site data.',
    ],
    workedExample: {
      scenario: 'The current origin contains a game key, an analytics-consent key, and an unrelated third-party key.',
      input: '`nocharge:score:sample`, `nocharge:consent`, and `_vendor:state`.',
      steps: [
        'Enumerate the key names without requesting their values.',
        'Keep the name beginning with `nocharge:` and discard the exact consent name.',
        'Ignore the unrelated vendor prefix and sort any retained names alphabetically.',
      ],
      result: 'The list contains `nocharge:score:sample` only. The number or content saved under that key is never accessed or displayed.',
    },
    pitfalls: [
      'A key name can describe an intended purpose but cannot verify the value stored under it.',
      'An empty list means no matching names were visible in this origin at scan time, not that no browser data exists.',
      'This module does not delete anything; use browser site-data controls for removal and review the consequences first.',
      'A browser privacy setting can deny localStorage enumeration, in which case the tool reports failure rather than claiming an empty result.',
    ],
    faq: [
      { question: 'Does the inspector read saved scores or preferences?', answer: 'No. It enumerates names only using storage length and key operations. It never asks localStorage for a value.' },
      { question: 'Can it clear the matching keys?', answer: 'No. Clear displayed results removes only the rendered list from this page; storage remains unchanged.' },
      { question: 'Why is consent excluded?', answer: 'The exact `nocharge:consent` name is outside this diagnostic list. The scan does not read or alter its value.' },
    ],
  }),
  makeTool({
    slug: 'zoom-visualizer',
    title: 'Zoom Viewport Visualizer',
    summary: 'Estimate equivalent CSS viewport width and height at 100, 200, or 400 percent browser zoom and choose device presets before testing a real layout.',
    category: 'Accessibility',
    tags: ['browser zoom', 'viewport estimate', 'responsive testing', 'CSS pixels'],
    seo: {
      title: 'Zoom Viewport Visualizer — estimate CSS layout space | NoCharge Tools',
      description: 'Calculate an estimated CSS viewport from width, height, and 100–400 percent page zoom, then use the result to set up a real reflow test.',
    },
    relatedSlugs: ['touch-target-checker', 'focus-order-demo', 'reduced-motion-tester', 'a-practical-guide-to-interface-contrast'],
    assetIconId: 'zoom-visualizer-tool',
    moduleId: 'zoom-visualizer',
    moduleLoader: () => import('../modules/tools/ZoomVisualizer'),
    instructions: 'Enter whole-number viewport dimensions from one to 10,000 CSS pixels, then choose 100, 200, or 400 percent zoom. The estimate divides each starting dimension by the zoom factor and rounds the result. Device presets populate familiar starting dimensions; the reflow button loads 1280 by 1024 at 400 percent.',
    controls: [
      'Enter width and height within the displayed one-to-10,000 range.',
      'Choose 100, 200, or 400 percent from the browser page-zoom menu.',
      'Use a device preset or the 400-percent reflow reference, then inspect the actual page separately.',
    ],
    howItWorks: [
      'The equivalent viewport estimate divides the entered width and height by the zoom percentage expressed as a factor. For example, 200 percent is a factor of two, and 400 percent is a factor of four. Each calculated CSS dimension is rounded to the nearest whole pixel. The tool accepts only whole-number starting dimensions from one through 10,000 and reports invalid or out-of-range entries before showing a result.',
      'The zoom selector offers three defined values: 100, 200, and 400 percent. Device buttons fill common starting widths and heights and return the selector to 100 percent. The reflow reference instead resets the starting viewport to 1280 by 1024 and selects 400 percent. These controls are test presets rather than detection of the user’s real monitor or browser chrome.',
      'The small bar illustrates a simplified width fraction of 100 divided by the selected zoom factor, capped naturally by the available 100-percent base. It is not a miniature browser viewport and does not resize the page. The height calculation is displayed numerically, while the visual track is only a conceptual aid for the width relationship.',
      'Browser page zoom is not interchangeable with a CSS zoom property applied to one element. Actual browser zoom can trigger responsive breakpoints and affect text, layout, and controls. This module performs arithmetic only. It cannot tell whether text reflows, whether a sticky header covers content, whether a dialog clips, or whether two-dimensional scrolling is required.',
      'A 1280-pixel starting width at 400 percent yields an estimated 320 CSS pixels, a widely used reflow test reference. The number is an input for a separate real-page inspection. Browser toolbars, operating-system scaling, device-pixel ratio, mobile dynamic bars, and viewport behavior can make the visible browser area differ from a simplified division.',
    ],
    workedExample: {
      scenario: 'A developer wants to estimate a common 400-percent reflow viewport from a 1280 by 1024 starting size.',
      input: 'Width 1280; height 1024; zoom 400%.',
      steps: [
        'Divide width by four: 1280 ÷ 4 = 320 CSS pixels.',
        'Divide height by four: 1024 ÷ 4 = 256 CSS pixels.',
        'Resize or zoom the actual page and inspect overflow, focus, and readable content at the estimated width.',
      ],
      result: 'The calculator reports approximately 320 by 256 CSS pixels. It does not certify that the actual page passes a reflow check.',
    },
    pitfalls: [
      'The calculation is an approximation and does not read the browser’s real visual viewport or address-bar dimensions.',
      'CSS zoom applied to an element does not reproduce every effect of browser page zoom.',
      'A numeric viewport result cannot detect clipped text, lost controls, horizontal scrolling, or focus overlap.',
      'Use the estimate to set up a real test, then record the actual page behavior separately.',
    ],
    faq: [
      { question: 'Does this tool change browser zoom?', answer: 'No. It calculates an equivalent viewport from entered numbers. Use the browser’s own zoom controls or responsive tools to test the real page.' },
      { question: 'Why is 320 CSS pixels shown?', answer: 'A 1280-pixel width divided by four at 400 percent gives an estimated 320 CSS pixels, a common narrow reflow reference.' },
      { question: 'Can the tool detect horizontal overflow?', answer: 'No. It has no access to the content layout being tested; inspect the actual page at the resulting viewport width.' },
    ],
  }),
  makeTool({
    slug: 'nonogram-clue-calculator',
    assetIconId: 'nonogram-clue-tool',
    title: 'Nonogram Clue Calculator',
    summary: 'Enumerate every placement of one nonogram line’s positive run clues, show cells forced across all valid arrangements, and cap only the displayed list.',
    category: 'Puzzle math',
    tags: ['nonogram', 'line clues', 'enumeration', 'logic puzzle'],
    seo: {
      title: 'Nonogram Clue Calculator — enumerate one line | NoCharge Tools',
      description: 'Enter a 1–25-cell line and ordered run clues to list possible arrangements and cells shared by every valid placement.',
    },
    relatedSlugs: ['sudoku-helper', 'solitaire-comparator', 'a-practical-guide-to-interface-contrast'],
    moduleId: 'nonogram-clue-calculator',
    moduleLoader: () => import('../modules/tools/NonogramClueCalculator'),
    instructions: 'Enter a line length and comma-separated positive whole-number runs, then choose Enumerate arrangements. Leave the clue field blank to represent an entirely empty line. The calculator lists at most 200 patterns but computes forced cells from the complete generated set. It does not combine a row with crossing columns or solve a whole puzzle.',
    controls: [
      'Enter a whole-number line length from one through 25 cells.',
      'List positive integer run lengths in order, separated by commas; leave blank for no filled runs.',
      'Press Enumerate arrangements or Enter to calculate the placements and forced-cell pattern.',
    ],
    howItWorks: [
      'Each positive clue gives the length of one contiguous filled run, and runs retain the order in which they appear in the line. At least one empty cell must separate neighboring runs. The minimum required span is the sum of all run lengths plus one required separator for each neighboring pair. If that minimum is longer than the line, the calculator reports no arrangement before enumerating positions.',
      'For a feasible set, the algorithm tries each legal start position for the first run, then recursively places later runs after the required gap. Every cell begins empty, and each selected interval is marked filled. Because the supported line is limited to 25 cells, the full set can be enumerated directly without a server request or a puzzle-sized search tree.',
      'The forced-cell line is calculated by comparing each position across every generated arrangement. A position is X only when every line has a filled cell there, a dot when every line leaves it empty, and a question mark when both states occur. The display limit affects only how many patterns are printed; it does not discard later arrangements before this comparison.',
      'A blank clue field is treated as a deliberate empty line with exactly one all-empty arrangement. Nonblank input is split on commas and each part must parse as a positive whole number. Zero, a negative value, a decimal, an empty part after a comma, or nonnumeric text produces a clear validation message instead of being coerced into a clue.',
      'The result is local arithmetic for a single row or column. It does not accept cells already marked by a player, combine crossing-line deductions, prove that a whole puzzle has a unique solution, or choose the next move. When no arrangement exists, the line can be impossible under the entered clues even if another row or column would otherwise contain useful information.',
    ],
    workedExample: {
      scenario: 'A five-cell line has the single clue 3.',
      input: 'Line length: 5. Runs: 3.',
      steps: [
        'Place the three-cell run at each position where it fits: XXX.., .XXX., and ..XXX.',
        'Compare cells from left to right across all three patterns.',
        'The center position is filled in every pattern, while the other positions vary.',
      ],
      result: 'The forced pattern is ??X??. The tool identifies a forced cell but does not claim that the surrounding line or full puzzle is solved.',
    },
    pitfalls: [
      'Run clues are ordered and need an empty separator; matching only the total filled-cell count is not sufficient.',
      'A blank clue means an entirely empty line, while a literal zero is rejected as an invalid run.',
      'The first 200 patterns are a presentation cap; deductions always inspect the complete arrangement list.',
      'This calculator does not combine crossing clues, handle marked cells, or solve a full nonogram grid.',
    ],
    faq: [
      { question: 'Does it solve the whole puzzle?', answer: 'No. It enumerates placements for one line and compares them for forced cells. Crossing rows and columns remain part of the puzzle-solving process.' },
      { question: 'Why is only part of the list visible?', answer: 'The interface displays at most 200 patterns to keep the page manageable. The forced-cell comparison still uses every generated pattern.' },
      { question: 'What should I enter for an empty line?', answer: 'Leave the clue field blank. That produces one all-empty arrangement; entering zero is treated as invalid because a run must be positive.' },
    ],
  }),
  makeTool({
    slug: 'solitaire-comparator',
    assetIconId: 'solitaire-comparator-tool',
    title: 'Solitaire Rules Comparator',
    summary: 'Compare common Klondike, FreeCell, and Spider rules by deck, tableau, stock, goal, and planning style without simulating a deal or ranking difficulty.',
    category: 'Rules reference',
    tags: ['solitaire rules', 'comparison', 'card games', 'static reference'],
    seo: {
      title: 'Solitaire Rules Comparator — compare three card families | NoCharge Tools',
      description: 'Read a side-by-side reference for common Klondike, FreeCell, and Spider rules, with a focused view and an explicit variant caveat.',
    },
    relatedSlugs: ['sudoku-helper', 'nonogram-clue-calculator', 'a-local-first-workflow-for-browser-tools'],
    moduleId: 'solitaire-comparator',
    moduleLoader: () => import('../modules/tools/SolitaireComparator'),
    instructions: 'Keep all three columns visible or use the focus menu to isolate one family. Compare like-for-like rows such as deck count, tableau information, stock behavior, or completion goal. The Spider column describes common reference rules and is not a promise of a playable V2 game or a final implementation.',
    controls: [
      'Choose Show all three or focus the reference table on one variant.',
      'Scroll the comparison region horizontally if it does not fit the current viewport.',
      'Read the scope row before applying a general family rule to a specific game implementation.',
    ],
    howItWorks: [
      'The comparator is a static rules reference with one small display selector. The selector changes which columns are visible; it does not change any card rule, deal, score, or game state. The table compares deck structure, exposed information, stock or temporary space, goal, and a broad planning question so the same feature can be read across several families.',
      'Klondike commonly uses one 52-card deck, seven tableau columns, a stock and waste, and four suit foundations built upward from Aces. Variants may draw one or three cards, and an empty tableau column is commonly reserved for a King. Specific implementations can differ in redeals, allowed moves, and scoring, so the family description is not a substitute for a game’s own rules.',
      'FreeCell commonly begins with the full deck visible across eight columns and uses four temporary free cells alongside four foundations. Empty columns and free cells provide workspace. A common supermove capacity rule is based on available free cells and spare columns, but interface rules can differ in how they count the destination and temporary spaces. The displayed arithmetic is illustrative rather than a validator for a deal.',
      'Spider typically uses two standard decks and ten tableau columns. Common versions vary the active suit count and build descending runs before removing a complete same-suit King-to-Ace sequence. The comparison calls these common reference patterns, not a promise that a particular site includes Spider or supports every variation in the same way.',
      'The page intentionally contains no solver, deal simulator, difficulty score, move recommendation, or storage read. It remains readable without a remote data source. Horizontal overflow belongs to the table container so a narrow screen can scroll across the comparison instead of forcing the full document wider than its viewport.',
    ],
    workedExample: {
      scenario: 'A player wants to compare why a free cell changes a move in FreeCell but has no role in ordinary Klondike.',
      input: 'One free cell and one spare empty tableau column.',
      steps: [
        'Apply the common capacity expression: (free cells + 1) × 2 to the power of spare columns.',
        'Substitute the example values: (1 + 1) × 2¹ = 4 cards.',
        'Read the result as a reference for one common FreeCell supermove rule, not a universal rule across games.',
      ],
      result: 'The example allows a sequence of at most four cards under that simplified capacity model. Klondike’s tableau sequence rule does not use the same free-cell capacity calculation.',
    },
    pitfalls: [
      'The Spider column is a general reference and does not advertise a playable V2 game or release plan.',
      'Solitaire families have variants, so a table row cannot replace a specific implementation’s rule text.',
      'FreeCell having all cards face-up does not mean every deal is solvable or that a move is automatically safe.',
      'The comparison does not inspect live game progress, local records, or stored preferences.',
    ],
    faq: [
      { question: 'Does the comparator recommend the easiest game?', answer: 'No. Difficulty depends on the ruleset and player. The page compares information and move structures without assigning a ranking.' },
      { question: 'Is Spider available as a V2 game?', answer: 'No. Spider is included as a common-rules reference only. The table does not create or promise a game page.' },
      { question: 'Does the tool look at my saved game?', answer: 'No. It is a static reference with a display selector. It does not inspect a deal, progress, or local storage.' },
    ],
  }),
  makeTool({
    slug: 'sudoku-helper',
    assetIconId: 'sudoku-helper-tool',
    title: 'Sudoku Pencil-Mark Helper',
    summary: 'Enter a 6×6 or 9×9 grid to see candidates for one selected cell, with a separately labeled spoiler search for one consistent completion.',
    category: 'Puzzle helper',
    tags: ['Sudoku', 'candidate notes', 'backtracking', 'local puzzle input'],
    seo: {
      title: 'Sudoku Helper — inspect cell candidates without auto-filling | NoCharge Tools',
      description: 'Enter a 6×6 or 9×9 grid, inspect row/column/box candidates, and optionally reveal one completion without a uniqueness claim.',
    },
    relatedSlugs: ['nonogram-clue-calculator', 'solitaire-comparator', 'a-local-first-workflow-for-browser-tools', 'mini-4x4-sudoku', 'mini-4x4-sudoku-with-kids-and-classrooms', 'winter-holiday-printable-activities'],
    moduleId: 'sudoku-helper',
    moduleLoader: () => import('../modules/tools/SudokuHelper'),
    instructions: 'Choose a grid size, focus a cell, and enter digits from one through the selected size. The status lists candidates excluded from the same row, column, and box. Arrow keys move around the board; Backspace clears a cell. Reveal one solution is an explicit spoiler and attempts a consistent completion without claiming uniqueness.',
    controls: [
      'Choose 6×6 with 2×3 boxes or 9×9 with 3×3 boxes; changing size clears the current entries.',
      'Focus a cell and type a permitted digit; use arrow keys to move and Backspace or Delete to clear.',
      'Use Reveal one solution only when you accept the spoiler; Clear grid discards the current board.',
    ],
    howItWorks: [
      'For a selected empty cell, the helper constructs the allowed digit set from one through the grid size. It removes every value already present in the cell’s row, column, and containing box. A 6×6 board uses two-row by three-column boxes; a 9×9 board uses three by three. The candidate list is a deduction from the entries you supplied, not a lookup of a hidden puzzle answer.',
      'Grid entries are controlled by the current page and are limited to one digit per cell. A visible conflict warning appears if the same nonzero digit is repeated within a row, column, or box. A cell with an existing value does not show candidate notes until it is cleared. Moving focus with arrow keys wraps at board edges, and the live status announces the candidate set for the selected position.',
      'The default action is non-spoiler: it lists candidates and does not fill a digit for you. Reveal one solution is labeled as a spoiler and uses backtracking with a minimum-remaining-values choice to search for a complete assignment consistent with the current entries. If the clues conflict or cannot be completed, the page explains the problem rather than presenting a partial result as a solution.',
      'The reveal search stops after finding one completion. It does not count additional solutions, prove uniqueness, rate puzzle difficulty, or explain a human solving technique. A fully filled consistent board is accepted as a completion, but that still does not establish that the original puzzle had only one valid answer. The tool treats all typed values as givens for this requested search.',
      'Changing grid size or clearing the board discards the entered values; the module does not import a game state, modify a separate Sudoku page, or write the grid to browser storage. Invalid keystrokes are not placed into a cell. If no candidates remain, check for a conflict or an incorrect clue before interpreting that local result as a puzzle contradiction.',
    ],
    workedExample: {
      scenario: 'A 6×6 empty cell shares a row containing 1 and 4, a column containing 2, and a 2×3 box containing 3.',
      input: 'Used digits: row {1,4}; column {2}; box {3}.',
      steps: [
        'Combine the unit exclusions into {1,2,3,4}.',
        'Compare the full 6-digit set {1,2,3,4,5,6} with those exclusions.',
        'Keep only digits not already present in any of the three units.',
      ],
      result: 'The cell candidates are 5 and 6. A separate Reveal action would search for one whole-grid completion and could expose answers beyond this local note.',
    },
    pitfalls: [
      'Candidates reflect the entered grid; an incorrect but locally consistent digit can still mislead the calculation.',
      'A naked single in one cell is different from a hidden single across an entire row, column, or box.',
      'Reveal finds at most one completion and does not prove that a puzzle has a unique solution.',
      'Changing size, clearing, or reloading removes the unsaved grid; the helper does not import a game board.',
    ],
    faq: [
      { question: 'Does candidate mode fill answers automatically?', answer: 'No. It reports the allowed digits for the selected empty cell. The explicitly labeled Reveal action is separate and may fill a complete solution.' },
      { question: 'Does Reveal prove uniqueness?', answer: 'No. The search stops after one valid completion and does not enumerate other possibilities.' },
      { question: 'How do the two grid sizes differ?', answer: 'The 6×6 board uses boxes two rows tall and three columns wide; the 9×9 board uses three by three boxes.' },
    ],
  }),
  makeTool({
    slug: 'focus-order-demo',
    assetIconId: 'focus-order-tool',
    title: 'Keyboard Focus Order Demo',
    summary: 'Tab through nine native sample buttons in reading order, observe visible focus, and learn why a logical sequence is only one part of an accessibility review.',
    category: 'Accessibility',
    tags: ['keyboard access', 'focus order', 'visible focus', 'accessibility education'],
    seo: {
      title: 'Focus Order Demo — follow a visible keyboard sequence | NoCharge Tools',
      description: 'Tab through a nine-button sample in document order, see the focused control announced, and review focus-trap limits.',
    },
    relatedSlugs: ['reduced-motion-tester', 'touch-target-checker', 'zoom-visualizer', 'a-practical-guide-to-interface-contrast'],
    moduleId: 'focus-order-demo',
    moduleLoader: () => import('../modules/tools/FocusOrderDemo'),
    instructions: 'Use Tab to move through the nine sample buttons and Shift+Tab to move backward. The visible outline marks the focused control and the status line names the latest focused or activated cell. Continue past the final button to confirm that ordinary keyboard navigation can leave the sample.',
    controls: [
      'Press Tab and Shift+Tab to move forward and backward through the native buttons.',
      'Activate a focused button with Enter or Space; the sample does not create a game score.',
      'Observe the visible focus outline and the status message as focus changes.',
    ],
    howItWorks: [
      'The sample is nine native button elements emitted in row order. The browser’s standard sequential focus navigation follows that document order because the page does not assign positive tabindex values or install a focus trap. The script observes focus events to update a status sentence; it does not select the next control or override the browser’s keyboard behavior.',
      'A visible outline gives a sighted keyboard user a clear indication of which button currently has focus. The status also provides a text update when a button receives focus, and an ordinary button can be activated with the keyboard. These signals make the example inspectable, but the status does not replace each control’s accessible name or a screen-reader test.',
      'Tab advances through the sequence and then continues to the next focusable element outside the sample. Shift+Tab reverses direction and can leave through the first control. Because there is no modal overlay, the example has no dialog-specific initial-focus or restoration behavior. A real dialog needs an intentional and usable exit path in addition to any containment while it is open.',
      'A logical tab sequence should agree with the meaningful reading and visual order. CSS that rearranges controls without changing the document sequence can create a mismatch even when the browser itself is behaving normally. This fixed sample does not inspect computed layout, source code on another page, positive tabindex values elsewhere, or a custom grid’s arrow-key model.',
      'The demonstration is a teaching aid, not an accessibility certification. It does not measure contrast, target size, labels on another interface, screen-reader announcements, browser extensions, or every keyboard interaction. A complete review combines automated checks with manual keyboard and assistive-technology testing appropriate to the actual page and controls.',
    ],
    workedExample: {
      scenario: 'A keyboard user starts at the first sample button and moves forward to the next row.',
      input: 'Starting focus: A1. Key sequence: Tab, Tab, Tab.',
      steps: [
        'The first Tab reaches A2, the next button in the document.',
        'The second reaches A3.',
        'The third reaches B1, the first button in the next row.',
      ],
      result: 'The status names B1 and its outline remains visible. Shift+Tab returns to A3, and Tab from the final sample button can continue beyond the grid.',
    },
    pitfalls: [
      'A logical sequence in one small sample does not certify the reading order of another page.',
      'Visible focus alone does not prove accessible names, sufficient contrast, or compatible screen-reader output.',
      'A real dialog requires separate checks for initial focus, an available close action, and focus restoration.',
      'CSS reordering can diverge from document order even when ordinary Tab navigation is working as designed.',
    ],
    faq: [
      { question: 'What does focus order mean?', answer: 'It is the sequence through which keyboard navigation reaches focusable controls. This sample follows the order in its HTML.' },
      { question: 'Does the demo audit my page?', answer: 'No. It observes only its own buttons. Inspect the actual page and test its complete keyboard behavior separately.' },
      { question: 'Is a visible outline sufficient?', answer: 'No. It is one useful signal. Names, contrast, keyboard behavior, reading order, and assistive-technology output need their own checks.' },
    ],
  }),
  makeTool({
    slug: 'word-scoring',
    assetIconId: 'word-scoring-tool',
    title: 'Word Scoring Formula Explorer',
    summary: 'Compare linear and quadratic points-per-length models with a separate game’s ten-times-square rule, without checking words or changing a V2 game score.',
    category: 'Learning',
    tags: ['word scoring', 'formula comparison', 'arithmetic', 'educational'],
    seo: {
      title: 'Word Scoring Explorer — compare length-based formulas | NoCharge Tools',
      description: 'Explore linear and quadratic score formulas beside a separate game’s 10n² rule for lengths two through ten, without submitting a word or changing a V2 score.',
    },
    relatedSlugs: ['word-counter', 'game-finder', 'a-local-first-workflow-for-browser-tools'],
    moduleId: 'word-scoring',
    moduleLoader: () => import('../modules/tools/WordScoring'),
    instructions: 'Choose a length from two through ten and compare the linear and quadratic formulas with the separate game’s ten-times-square rule. The accompanying table shows each integer length. Out-of-range or empty input is bounded or reset for the display; no actual word, dictionary, tile path, or V2 game result is evaluated.',
    controls: [
      'Enter a word length from two to ten; the displayed calculation uses a bounded whole-number value.',
      'Compare all three numeric values and their proportional bars at the selected length.',
      'Use the table to inspect how the formulas differ at every supported length.',
    ],
    howItWorks: [
      'The linear demonstration uses n + 2 × (n − 1), where n is the chosen length. It starts from one point per character and adds a two-point bonus for every character after the first. This is an illustrative arithmetic model, not a claim about a specific game, dictionary, or publisher’s scoring policy.',
      'The second model computes round(1.5 × n²), producing a faster-growing quadratic curve. JavaScript rounding is applied to the product, so a fractional half-point result becomes a whole number using the language’s built-in rounding rule. The third column states the separate game’s 10 × n² rule explicitly; it is included for comparison and does not calculate or change a score in a current V2 Arcade game.',
      'The length control accepts the intended whole-number interval from two through ten. When its raw value is missing, invalid, or outside that interval, the calculation falls back or clamps to a supported length before computing the displayed values. The table always covers lengths two through ten, so the chosen bar result can be compared with nearby rows without resubmitting anything.',
      'Each bar width is the selected formula result divided by the largest ten-times-square value in the table. The three bars therefore share one scale and are visually comparable, while the numeric labels preserve the exact points for the current input. A bar is a visualization of the calculation, not evidence that a word is legal or that a player should choose a longer entry.',
      'The module accepts only a number describing word length. It does not receive the word itself, check spelling, count letter rarity, inspect a board, validate adjacency, submit points, or write a score to local storage. The separate 10n² rule is presented as a named comparison formula; the page does not connect to its game context or read a live game configuration.',
    ],
    workedExample: {
      scenario: 'Compare the three models for a five-letter hypothetical word.',
      input: 'n = 5.',
      steps: [
        'Linear: 5 + 2 × (5 − 1) = 13.',
        'Quadratic: round(1.5 × 5²) = round(37.5) = 38.',
        'Separate game rule: 10 × 5² = 250.',
      ],
      result: 'The same length produces three different scores because the formulas grow at different rates. No word has been validated and no game score has changed.',
    },
    pitfalls: [
      'Formula comparisons say nothing about spelling, a dictionary, board adjacency, or whether a move is allowed.',
      'The 10n² formula is the separate game rule being compared, not a score submission or a current NoCharge V2 Arcade result.',
      'The bar uses a shared maximum scale; the exact value should be read from its numeric label or table.',
      'A larger calculated value does not prove that a longer word is strategically better in a live game.',
    ],
    faq: [
      { question: 'Does this submit my word or score?', answer: 'No. The control accepts a length number only. It does not accept a word, connect to a game, or save a result.' },
      { question: 'Why include three formulas?', answer: 'Their growth rates differ. Comparing the same lengths shows why a score rule must be stated before values can be interpreted.' },
      { question: 'Does 10 times length squared score a current V2 Arcade round?', answer: 'No. It is the separate game rule being contrasted here; this calculator neither submits nor applies it to a current V2 Arcade game.' },
    ],
  }),
];
