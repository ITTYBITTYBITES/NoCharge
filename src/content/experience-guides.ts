import type { GuideArticle } from './schemas';

/** Task-focused companions to the native Experiences, not alternate play pages. */
export const experienceGuides: readonly GuideArticle[] = [
  {
    id: 'guide-shattered-foil-controls',
    slug: 'shattered-foil-modes-controls-and-local-settings',
    status: 'published',
    title: 'Shattered Foil: choosing modes, moving cards, and local settings',
    summary: 'Understand the Shattered Foil collection before playing: card controls, source prototype limitations, atmosphere settings, procedural audio, and browser-local preferences.',
    section: 'guides', kind: 'guide', category: 'Browser experiences',
    tags: ['solitaire', 'Shattered Foil', 'controls', 'local-first'], featured: false,
    publishedAt: '2026-12-09', updatedAt: '2026-12-09',
    seo: {
      title: 'Shattered Foil modes, controls & local settings | NoCharge',
      description: 'Choose a Shattered Foil mode, move cards with touch or keyboard, and understand prototype variants, local preferences and optional procedural sound.',
    },
    relatedSlugs: ['shattered-foil', 'yearglass-sanctuary', 'yearglass-sanctuary-care-journal-and-browser-saves'],
    sections: [
      { heading: 'What is Shattered Foil on NoCharge?', paragraphs: [
        'Shattered Foil is a browser-hosted stained-glass solitaire collection by ITTYBITTYBITES. Its NoCharge Experience bundles the adapted card interface, generated artwork and procedural sound locally. Open the linked Experience to play; this guide explains the controls and limitations rather than providing a separate game or a downloadable deck.',
        'The collection has five menu modes: Klondike, Spider, FreeCell, TriPeaks and Pyramid. They are not five independently certified rule implementations. In particular, the supplied TriPeaks and Pyramid entries are source prototypes. Read the explanation on the Experience page before choosing one, and do not assume it behaves like another publisher’s game with the same name.',
      ] },
      { heading: 'Choose a mode and make a first move', paragraphs: [
        'Choose a mode card from the menu to open its board. Start by inspecting the exposed cards and available destination piles. Click or tap a card to select it, then choose a legal destination. A legal sequence can also be dragged to another pile. If a move is not accepted, review the destination and selected sequence rather than repeatedly dragging the same card.',
        'On a keyboard, Tab moves focus through interactive controls and Enter or Space activates buttons. On a focused face-up card, Enter or Space attempts the supplied automatic move; it does not offer keyboard selection of an arbitrary destination. Use the pointer-based move controls when you need a particular destination. Keep the browser’s focus outline visible. Touch users can use selection and destination taps instead of relying on a long drag across a small screen.',
        'Use the board’s stock control where the mode supplies one. Undo reverses a supported previous move; Hint asks the current implementation for guidance, not a proof that the deal is solvable. Menu returns to the collection. Returning to a menu or reloading should not be treated as an archive of a completed match: this port does not add cloud saves, an account history or the NoCharge Arcade record system.',
      ] },
      { heading: 'Change the atmosphere without changing the rules', paragraphs: [
        'The atmosphere options include daylight, dark, sapphire, amethyst and obsidian. They change the local workbench presentation rather than the rules of a card mode. Choose a surface that makes suit marks, ranks and focus outlines easy to distinguish on your display. The site-wide light or dark setting and seasonal decoration remain separate from this Experience’s own appearance controls.',
        'The deck atelier lets you inspect the collection’s deck presentation. Menu ranks, shards, stars and locked-deck progression come from the supplied illustrative interface; they are not a purchase balance, a promise of unlockable rewards or a NoCharge achievement account. There is no ad-watching unlock flow attached to this migration. Choose the available controls without interpreting decorative progression as a transaction.',
      ] },
      { heading: 'Use the shared immersive presentation', paragraphs: [
        'Choose Enter Experience above the game to use the available browser viewport without restarting the current instance. Exit Experience returns to the surrounding page. Browser fullscreen is a separate optional control where supported; rejection leaves immersive mode available. The Help control explains exit and layout behavior. Rotate manually if it gives you a better view. Long solitaire columns can scroll within the board rather than compressing their exposed ranks indefinitely. Presentation changes do not create a cloud save or guarantee progress survives a page reload.',
      ] },
      { heading: 'A short first-session checklist', paragraphs: [
        'For a first visit, choose Klondike, identify the stock and foundations, and make one simple legal move before changing appearance settings. Then try Undo and confirm that the previous board returns. This small check separates input problems from a misunderstanding of a larger sequence. It is a suggested way to learn the interface, not a strategy guarantee or an assertion that every deal can be won.',
        'On a phone, keep the device in a comfortable orientation and use the page layout rather than browser zoom as a substitute for selecting a card. If a drag crosses several piles, release carefully and inspect the result before making the next move. A tap-based move can be easier when the destination is narrow. Do not assume a card moved simply because its animation or highlight changed; check the actual source and destination piles.',
        'Compare the mode explanation with the board before applying rules remembered from another solitaire app. Familiar names can hide differences in stock behavior, sequence movement or completion handling. For a prototype variant, treat the supplied implementation as an exploratory interface rather than an authoritative teaching reference. If your goal is a specific traditional rule set, the documented NoCharge Arcade FreeCell page describes a separate engine; its records and controls must not be confused with this collection.',
      ] },
      { heading: 'Find the collection again from the homepage', paragraphs: [
        'After you start a deal, the homepage can list Shattered Foil under Recently played in this browser. Open returns to the Experience page; it does not promise to restore the previous deal. The small return-link list is separate from sound and display preferences and is not a match archive. Clear recently played removes the list, not game settings or other Experience saves. No account or cross-device history is created.',
      ] },
      { heading: 'Sound, preferences and a shared browser', paragraphs: [
        'Sound and music are synthesized by the local application, rather than streamed from a radio service. A browser may require an explicit click or tap before audio starts. Use the Experience’s sound settings to mute it, and begin at a comfortable device volume. Leaving the Experience tears down its audio and rendering lifecycle; you do not need to grant microphone access.',
        'Shattered Foil stores its own preferences under shattered_foil_* browser keys. These are separate from the site language preference and Arcade records. Settings belong to the current browser profile, not to a signed-in identity, and clearing site data may remove them. Another device or private browser window need not share the same choices. Browser privacy restrictions can also prevent a preference from persisting.',
        'If the board does not respond, first check that the intended card or destination has focus and that the move is legal for the chosen implementation. Reload only when you are willing to lose the active board state. For a quieter non-card session, Yearglass Sanctuary offers a separate local terrarium with different controls and its own save database; its guide explains those differences.',
      ] },
    ],
  },
  {
    id: 'guide-yearglass-sanctuary-care',
    slug: 'yearglass-sanctuary-care-journal-and-browser-saves',
    status: 'published',
    title: 'Yearglass Sanctuary: terrarium care, journal notes, and browser saves',
    summary: 'A practical guide to entering Yearglass Sanctuary, switching views, watering the digital habitat, using the journal, and understanding local saves and reset.',
    section: 'guides', kind: 'guide', category: 'Browser experiences',
    tags: ['Yearglass Sanctuary', 'terrarium', 'browser storage', 'local-first'], featured: false,
    publishedAt: '2026-12-09', updatedAt: '2026-12-09',
    seo: {
      title: 'Yearglass Sanctuary care, journal & browser saves | NoCharge',
      description: 'Use the Yearglass Sanctuary room and focus views, water its digital plants, write journal notes, and understand local IndexedDB saves and reset limits.',
    },
    relatedSlugs: ['yearglass-sanctuary', 'shattered-foil', 'shattered-foil-modes-controls-and-local-settings'],
    sections: [
      { heading: 'What is Yearglass Sanctuary?', paragraphs: [
        'Yearglass Sanctuary is a locally rendered digital terrarium with procedural plants, Pip the ladybug, room objects and an optional journal. It is an observation-oriented browser Experience, not a scored Arcade game. There is no account, leaderboard or server backup attached to the sanctuary. Open the linked Experience to enter the actual habitat.',
        'The ecosystem uses the source simulation’s accelerated clock. A sanctuary day is not a real gardening schedule, and the plant model is not horticultural advice. Watering and other care actions affect a designed digital system, not a physical plant. The scene is intended for casual exploration; it does not measure wellbeing or promise a therapeutic result.',
      ] },
      { heading: 'Enter the room and inspect the dome', paragraphs: [
        'The shared Enter Experience control expands the available play area without replacing the sanctuary engine. It is separate from Enter your sanctuary, which dismisses the scene introduction, and from View, which changes the camera. Exit Experience restores the surrounding page; browser fullscreen is optional. These controls change presentation, not your saved habitat.',
        'Wait for the local scene to become ready, then choose Enter your sanctuary. Begin in the room view to understand the desk and dome together. Select the dome or use the View control to move into a closer focus view. Return to the room using the drawer controls when you want to inspect the surrounding objects.',
        'Use the Water control to interact with the plant model, and observe what changes rather than assuming a fixed real-world watering interval. Pip’s movement and the plants’ appearance are part of the simulation. The experience has its own progression and care logic; changing the site language or seasonal theme does not turn that logic into an Arcade score or a timed challenge.',
        'The lamp and radio expose their supplied local interactions. Audio may remain silent until you click or tap because browsers restrict automatic sound. Sound preferences are available in Settings; mute the Experience if you share a room or want a silent session. The ambience is synthesized locally, not a live radio stream or a requirement for using the journal.',
      ] },
      { heading: 'Keep journal notes without treating them as a backup', paragraphs: [
        'Open the journal from the drawer to review local memories and add a note. Notes are stored with the sanctuary in this browser, not sent to a NoCharge journaling service. Do not enter passwords, sensitive personal details or anything you cannot afford to lose. Another person using the same browser profile may be able to revisit the same local habitat and notes.',
        'The camera prop captures the rendered sanctuary scene. It does not request access to a physical webcam or microphone. A scene snapshot and a browser save are different things: an image is not a restorable archive of the ecosystem or journal. Keep any important writing separately using your own trusted document or backup method.',
      ] },
      { heading: 'Return from Recently played', paragraphs: [
        'Choosing Enter your sanctuary can add Yearglass to the homepage Recently played list in this browser. Its Open link finds the page again; the dedicated sanctuary database, not that list, determines whether an earlier habitat and journal return. Clearing Recently played does not reset the sanctuary. Another browser or cleared site data can still leave you without the earlier save, so the link is not labeled as a guaranteed continuation.',
      ] },
      { heading: 'Where saves live and why they can disappear', paragraphs: [
        'The dedicated IndexedDB database is named yearglass-sanctuary-save. It is separate from NoCharge’s language setting, analytics preference and Arcade records. A later visit in the same browser profile can restore available sanctuary data, but there is no cross-device synchronization. A different browser, profile, origin or private window may start a separate habitat.',
        'When persistent storage is unavailable, the engine can continue with an in-memory fallback. That does not guarantee the session survives a reload or a closed tab. Browser data clearing, private-session cleanup or storage restrictions can remove or prevent a save. If persistence matters, check that site data is allowed and test a harmless journal entry before relying on it.',
        'Reset in Settings is an explicit, confirmed action affecting sanctuary data. It is not a way to repair or clear unrelated NoCharge preferences. Before confirming it, assume your habitat and journal records will be lost. The migration deliberately avoids the standalone source’s origin-wide cache and service-worker cleanup, so visiting the Experience does not require deleting other site data.',
      ] },
      { heading: 'Check persistence before a longer session', paragraphs: [
        'For a simple persistence check, add a short non-sensitive test note, leave the journal, and reload the same page in the same browser profile. Re-enter and check whether the note returns. A successful check confirms that this particular browser accepted a save at that time; it does not establish a permanent backup or guarantee that future browser cleanup will preserve it.',
        'If the note is absent, avoid repeatedly resetting the habitat while diagnosing the problem. Check browser site-data permissions and whether the window is private. Compare the exact site address and profile you used. The storage inspector elsewhere on NoCharge lists selected localStorage key names; it does not inspect this IndexedDB database, recover journal entries or verify a sanctuary save. Do not interpret an empty inspector result as proof that the sanctuary has no data.',
      ] },
      { heading: 'Display support and a sensible troubleshooting order', paragraphs: [
        'Use a current browser with JavaScript and canvas support. The renderer includes a Canvas2D fallback when WebGL initialization is unavailable; appearance can differ across devices and graphics capabilities. Resize the page or switch view if you need a clearer look at the dome. The fallback is a compatibility path, not a promise of identical effects or performance.',
        'If the scene seems stalled, check whether the page is active, try the labeled view controls, and verify sound is not simply muted. Reload only after considering the local-save limitations above. Leaving the route stops its rendering, listeners and audio. For a different style of local session, the linked Shattered Foil guide explains card controls and its separate preference storage.',
      ] },
    ],
  },
];
