import type { ExperienceItem } from './schemas';

export const migratedExperiences: readonly ExperienceItem[] = [
{
  "id": "experience-shattered-foil",
  "slug": "shattered-foil",
  "status": "published",
  "title": "Shattered Foil",
  "alternateNames": ["Solitaire: Shattered Foil"],
  "summary": "Shattered Foil is a locally hosted stained-glass solitaire experience by ITTYBITTYBITES. Explore its card-game modes, deck atelier, atmosphere settings and synthesized glass-inspired sound in your browser.",
  "section": "experiences",
  "kind": "experience",
  "category": "Games & Interactive Releases",
  "tags": [
    "local-first",
    "interactive experience",
    "procedural audio",
    "touch controls"
  ],
  "featured": false,
  "publishedAt": "2026-12-10",
  "updatedAt": "2026-12-10",
  "seo": {
    "title": "Shattered Foil — Play Locally | NoCharge",
    "description": "Shattered Foil is a locally hosted stained-glass solitaire experience by ITTYBITTYBITES. Explore its card-game modes, deck atelier, atmosphere settings and synthesized glass-inspired sound in your browser."
  },
  "presentation": "interactive-demo",
  "moduleId": "shattered-foil",
  "instructions": "Choose a card-game mode from the menu, then use the board controls to draw cards, move legal sequences, undo a move or request a hint. Open Settings to adjust the local appearance and procedural audio; the experience does not use the Arcade progress system.",
  "controls": [
    "Click or tap a game-mode card to begin; use Menu to return to the collection of modes.",
    "Tap cards to select or move them, or drag a legal sequence to a destination pile.",
    "Use the stock, Undo and Hint buttons on the board; open Settings for sound, music and display preferences."
  ],
  "relatedSlugs": [
    "shattered-foil-modes-controls-and-local-settings",
    "a-local-first-workflow-for-browser-tools",
    "session-planner"
  ],
  "documentation": {
    "directAnswer": "Shattered Foil is a locally hosted stained-glass solitaire experience by ITTYBITTYBITES. Explore its card-game modes, deck atelier, atmosphere settings and synthesized glass-inspired sound in your browser.",
    "overview": [
      "Shattered Foil brings the publisher’s standalone stained-glass solitaire collection into a local NoCharge Experience. Its card faces, copper-edged panels, animated hero card and themed decks are generated with HTML and CSS rather than fetched from another website. The app stays inside this page, with the site’s navigation available outside the play surface. This is the supplied card collection adapted for the host, not a video, store advertisement or remote embedded player.",
      "The menu leads to the original collection of card modes and the deck atelier. Each mode uses its own board arrangement and move rules. Explore the visible controls before making a move: the stock and waste areas do not serve the same purpose as foundations or tableau columns. TriPeaks and Pyramid retain the source’s prototype layouts rather than claiming complete standard implementations. Menu currency, stars and streak counters are illustrative. The daily button starts a fresh shuffled deal, not a shared daily seed. A hint can help identify an available action, but it is not a promise that every shuffled deal can be completed. Undo and the move timeline make it possible to revisit earlier decisions without introducing a timer requirement from NoCharge."
    ],
    "keyFeatures": [
      "The original card layouts and move logic run locally, alongside deck inspection and atmosphere choices.",
      "Procedural Web Audio supplies glass-like effects and melodic loops after a visitor gesture; sound controls remain optional.",
      "Pointer and touch input support card selection and dragging, while separate board buttons expose undo, hints and menu access."
    ],
    "howDemoWorks": [
      "Choose a mode on the opening menu to deal its board. The existing source controller updates piles, legal moves, score and the move history within the contained frame. Card dragging uses pointer events; taps provide another route for supported moves. If a card refuses a destination, inspect the rules for that mode instead of assuming every visible sequence is legal. The source’s display preferences, including handedness and suit colors, remain available under Settings.",
      "The atelier lets you inspect the supplied deck designs before equipping an unlocked selection. Source decks that require simulated ad rewards remain locked here; no ad-unlock action is offered. Atmosphere and audio preferences use this browser’s existing Shattered Foil storage names. NoCharge does not synchronize those settings between devices and does not add the collection to arcade streaks or statistics. Leaving the route stops its active timers, listeners and audio context; returning mounts a fresh local scene while retaining the preferences the source saves."
    ],
    "platformAndAvailability": [
      "This version loads its component, styles and controller from NoCharge bundles. The original standalone updater, service worker, synthetic loading progress, sponsor splash and separate advertising-consent interface are not installed. These hosting-specific changes avoid changing site-wide caches or presenting misleading advertising choices; the playable card collection remains the focus.",
      "Use a current browser with JavaScript enabled. Audio depends on browser gesture and output policies, so a muted device or blocked audio context can remain silent. Desktop and mobile layouts adapt inside the page. Browser fullscreen, where supported, targets only the experience surface and can be exited with Escape. No account, external font, remote sound file or third-party game service is required."
    ],
    "faq": [
      {
        "question": "Is this part of the Arcade?",
        "answer": "No. Shattered Foil is an Experience with its own source controller and preferences. It does not use Arcade storage, companion advertising slots or inline arcade banners."
      },
      {
        "question": "Does every deal have a guaranteed solution?",
        "answer": "No such guarantee is made. The page preserves the source’s shuffle and mode rules, and the available hints are not an independent proof that a whole deal is solvable."
      },
      {
        "question": "Can I turn off the music and effects?",
        "answer": "Yes. Use the sound and music controls or Settings. They adjust the locally synthesized audio; no streaming soundtrack is downloaded."
      }
    ]
  }
,
  "moduleLoader": () => import('../modules/experiences/ShatteredFoil')
},
{
  "id": "experience-yearglass-sanctuary",
  "slug": "yearglass-sanctuary",
  "status": "published",
  "title": "Yearglass Sanctuary",
  "alternateNames": ["YearGlass", "YearGlass Sanctuary"],
  "summary": "Yearglass Sanctuary is a locally hosted terrarium companion with procedural plants, Pip the ladybug, a changing room, journal memories and optional synthesized ambience saved in this browser.",
  "section": "experiences",
  "kind": "experience",
  "category": "Games & Interactive Releases",
  "tags": [
    "local-first",
    "interactive experience",
    "procedural audio",
    "touch controls"
  ],
  "featured": false,
  "publishedAt": "2026-12-10",
  "updatedAt": "2026-12-10",
  "seo": {
    "title": "Yearglass Sanctuary — Play Locally | NoCharge",
    "description": "Yearglass Sanctuary is a locally hosted terrarium companion with procedural plants, Pip the ladybug, a changing room, journal memories and optional synthesized ambience saved in this browser."
  },
  "presentation": "interactive-demo",
  "moduleId": "yearglass-sanctuary",
  "instructions": "Enter the sanctuary, observe the terrarium and use its drawer controls to change between room and focus views, water the plants, open the journal or adjust settings. Progress stays in this browser; no account or connection to the NoCharge Arcade is used.",
  "controls": [
    "Choose Enter your sanctuary when the local scene is ready.",
    "Tap the dome or use the View control to inspect the terrarium; use the drawer controls for water, journal and settings.",
    "Open Settings to change lamp and sound preferences or explicitly reset sanctuary data."
  ],
  "relatedSlugs": [
    "yearglass-sanctuary-care-journal-and-browser-saves",
    "a-local-first-workflow-for-browser-tools",
    "session-planner"
  ],
  "documentation": {
    "directAnswer": "Yearglass Sanctuary is a locally hosted terrarium companion with procedural plants, Pip the ladybug, a changing room, journal memories and optional synthesized ambience saved in this browser.",
    "overview": [
      "Yearglass Sanctuary is a quiet procedural ecosystem presented in a room-scale scene. Plants grow through the supplied simulation, Pip the ladybug wanders through the habitat, and the environment changes over time. The original engine renders the room and terrarium locally using browser graphics. The NoCharge adaptation mounts that engine inside a contained Experience surface rather than replacing the whole site with the standalone application or sending the visitor to a different host.",
      "This is a companion to observe and revisit, not a scored challenge. Water affects the plant model, the journal records local observations and memories, and room objects expose small interactions. The source advances its own accelerated ecosystem clock; a sanctuary day should not be interpreted as a promise of real-world gardening timing. Its plant behaviors are designed for this digital habitat, not as horticultural guidance. You can stop at any point without losing an arcade streak or submitting a score."
    ],
    "keyFeatures": [
      "Procedural room and terrarium scenes preserve the original plant growth, creature behavior and interactive desk props.",
      "The source save engine uses a dedicated IndexedDB database with an in-memory fallback when persistent storage is unavailable.",
      "Optional synthesized ambience unlocks after a gesture and can be muted; the journal and focus controls remain separate from audio."
    ],
    "howDemoWorks": [
      "After entering, begin with the room view to see the desk and dome together. Select the dome or the focus control to move closer, then return to the room using the drawer. Water when you want to interact with the growth model, and inspect the journal to review saved memories or add a note. Room objects such as the lamp and radio expose their supplied actions without navigating to external services. The camera captures the rendered scene rather than requesting access to a physical webcam.",
      "The simulation coordinates plant growth, moisture, environment state and Pip’s behavior while the render pipeline draws the local scene. Its save engine restores existing Yearglass records and handles offline progression according to the original rules. Reset is an explicit, confirmed action that clears the sanctuary records and restarts the local instance, not the host application. Navigating away tears down rendering, listeners and audio; the original origin-wide cache and service-worker purge has been intentionally omitted."
    ],
    "platformAndAvailability": [
      "This route bundles the adapted TypeScript engine, generated graphics and procedural sound locally. It does not install the standalone progressive-web-app updater, delete site caches, unregister unrelated service workers or use external game frames. The original MIT license is retained with the adapted source. Existing NoCharge locale and Arcade storage keys are not used by the sanctuary.",
      "Use a current browser with JavaScript and canvas support. The supplied renderer includes a Canvas2D fallback when WebGL initialization is unavailable, although output quality can differ by device. Browser privacy settings can disable persistent storage; in that case the scene can continue in memory, but a reload may lose that session. No server backup or cross-device synchronization is provided, and you should avoid storing sensitive personal information in journal notes."
    ],
    "faq": [
      {
        "question": "Where is my sanctuary saved?",
        "answer": "The engine uses its dedicated yearglass-sanctuary-save IndexedDB database in this browser. If persistent storage is unavailable, it falls back to memory and cannot guarantee progress survives a reload."
      },
      {
        "question": "Is there a timer, score or arcade advertising?",
        "answer": "No arcade timer, score reporting, inline arcade banner or companion slot is attached. The ecosystem has its own simulation clock, and this page remains an Experience."
      },
      {
        "question": "Does the camera use my device camera?",
        "answer": "No. The source camera prop captures a snapshot of the locally rendered sanctuary. It does not ask for webcam or microphone access."
      }
    ]
  }
,
  "moduleLoader": () => import('../modules/experiences/YearglassSanctuary')
},
];
