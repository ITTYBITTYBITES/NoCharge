import type { GuideArticle } from './schemas';

export const barnRoadGuide: GuideArticle = {
  id: 'guide-barn-road-first-session',
  slug: 'barn-road-chronicles-controls-saves-and-first-session',
  status: 'published',
  title: 'Barn Road Chronicles: controls, browser saves, and a spoiler-light first session',
  summary: 'Learn the Barn Road Chronicles Act 1 & Act 2 controls, inventory interactions, glass menus, narration settings, browser-save limits, and expanded view without a puzzle walkthrough.',
  section: 'guides', kind: 'guide', category: 'Browser experiences',
  tags: ['Barn Road Chronicles', 'point-and-click', 'browser saves', 'controls'],
  featured: false, publishedAt: '2026-12-09', updatedAt: '2026-12-09',
  seo: {
    title: 'Barn Road Chronicles controls & browser saves | NoCharge Guides',
    description: 'Start Barn Road Chronicles Act 1 & Act 2 with a spoiler-light guide to hotspots, inventory, glass menus, narration, expanded view, browser saves and returning from Recently played.',
  },
  relatedSlugs: ['barn-road-chronicles', 'shattered-foil-modes-controls-and-local-settings', 'yearglass-sanctuary-care-journal-and-browser-saves'],
  sections: [
    { heading: 'What can you play on this page?', paragraphs: [
      'Barn Road Chronicles: Act 1 & Act 2 is a locally hosted HTML5 point-and-click mystery by ITTYBITTYBITES. The NoCharge Experience runs the supplied game inside the page, using bundled scene artwork, sound effects and narration rather than sending you to a remote player. Act I follows the trail across the five barn scenes, and Act II continues in Pine Valley across five more scenes after the Act I finale. This guide explains how to operate it and return to it; it deliberately avoids a step-by-step puzzle solution.',
      'The game contains ten connected scenes: Act I’s Barn Gate, Outer Barn, Zen Chamber, Restoration Bay and Open Road, followed by Act II’s Pine Valley Main Street, Rosie’s Diner, Clock Tower, Town Archive and Silas’s Cabin. Progress comes from inspecting objects, collecting useful items and applying them to the environment. You do not need to race an Arcade countdown or create an account. Read scene descriptions and dialogue before trying another control, because a short observation may explain what an unfamiliar object does.',
    ] },
    { heading: 'Begin with a call sign and inspect a scene', paragraphs: [
      'On a fresh browser save, the game asks for an optional call sign and offers a standard designation. Use a nickname rather than sensitive personal information, or choose the default. The call sign belongs to the local game record, not a NoCharge account or public profile. An arrival sequence introduces the setting before you step out into the first scene.',
      'On a touch device, tap a highlighted hotspot to inspect its object. With a mouse, click the same scene targets. Wait for the resulting panel, dialogue or animation before repeating the input; repeatedly tapping during a transition is not a substitute for finding the next clue. Close an inspection when you have read it so that the underlying scene can receive input again.',
      'The glass Field Menu (top right) pauses the scene and opens menus for Resume, Save & Quit to Title, Chapter Select, Gallery and Settings. The title menu offers New Game, Continue, Chapter Select, Gallery and Settings. Chapter Select unlocks Act II chapters as the Pine Valley story is reached, so returning later does not mean replaying Act I from the gate.',
      'The page provides instructions outside the game as well as labels inside it. If an interaction seems unclear, compare those instructions with the currently visible scene. A story object can be descriptive rather than immediately usable. Trying to combine every item with every hotspot can obscure the relationship between the clue, the item and the obstacle you are working on.',
    ] },
    { heading: 'Use inventory and the appropriate gesture', paragraphs: [
      'Select an inventory item to use it, then interact with a matching scene target. Desktop users can also drag items onto appropriate hotspots. A failed combination does not mean that a browser save is broken; it may simply be the wrong item or a puzzle condition that has not been met. Inspect the environment again before resetting anything.',
      'Some objects use controls beyond a single tap. The lock has on-screen dial controls and supports swiping the tumblers. The flywheel uses a clockwise drag, and tarp ropes use a downward swipe. In the Restoration Bay, choose the intended tool before scrubbing or spraying with a pointer or touch gesture. Keep the gesture within the interactive surface rather than dragging the whole browser page.',
      'This guide does not reveal the lock combination or order of later solutions. If you want a spoiler-light approach, write down what each inspection establishes, identify the object that blocks progress, and choose one plausible next action. The game evaluates the supplied puzzle rules; the site does not grade your reasoning or record a public completion ranking.',
    ] },
    { heading: 'Use the shared immersive presentation', paragraphs: [
      'Choose Enter Experience above the game to use the available browser viewport without restarting the current instance. Exit Experience returns to the surrounding page. Browser fullscreen is a separate optional control where supported; rejection leaves immersive mode available. The Help control explains exit and layout behavior. Rotate manually if it gives you a better view. Long solitaire columns can scroll within the board rather than compressing their exposed ranks indefinitely. Presentation changes do not create a cloud save or guarantee progress survives a page reload.',
    ] },
    { heading: 'Give the game room and manage sound', paragraphs: [
      'The current game offers an expanded presentation and a fullscreen control where the browser supports it. Expanded view and browser fullscreen are different: one changes the page layout, while the other asks the browser to dedicate the screen to the game container. Browser controls and mobile support vary, so ordinary embedded play remains a valid option.',
      'Choose the view that makes scene targets, inventory and dialogue easiest to read. On a small phone, landscape can provide more horizontal room, but check that the controls remain visible after rotating. Exit the expanded presentation to return to the surrounding guide or site navigation. These presentation controls should not be confused with an in-game reset or a new story.',
      'Use the in-game Audio button to mute or unmute the supplied sound and narration. A browser may require a click or tap before sound can start, and a muted device cannot be fixed by repeatedly opening an object. Start at a comfortable volume. Optional clue controls may be unavailable in the production build; this guide does not promise an enabled rewarded-ad flow or suggest that viewing an ad is required to play. The Settings panel in the glass menus also offers a volume slider and a subtitles toggle for the narration lines shown at the bottom of the screen.',
    ] },
    { heading: 'Understand saves before clearing browser data', paragraphs: [
      'Act I and Act II progress, the Pine Valley unlock, chapter states and the optional call sign are stored locally under brc_act1_state. The mute preference uses brc_act1_mute. These are browser-profile records, not cloud saves. Returning on another device, in a different browser profile or in a private window need not restore the same story. Clearing site data can erase both progress and preferences.',
      'The homepage Recently played section is a separate return-link list. It can help you find Barn Road Chronicles after you have entered or interacted with the game, but it does not contain the save itself. Clearing Recently played removes that list only. Opening its link returns to the Experience; restoration still depends on the game record being available in the same browser.',
      'Before relying on a longer session, make a harmless early interaction and revisit the same page in the same profile to check persistence. That check is not a permanent backup guarantee. Browser storage restrictions or later cleanup can still remove data. Avoid clearing site data as the first troubleshooting step, because it can destroy the very progress you are trying to recover.',
    ] },
    { heading: 'Troubleshoot without losing the story', paragraphs: [
      'If a scene seems unresponsive, first close any open inspection panel, check that the game is not paused because the page lost focus, and select the intended item or tool again. If the layout changed after rotation, recheck the target position rather than repeating a gesture at its old location. Use the labeled page controls to return to a comfortable view.',
      'Reload only after considering the save limitations above. If the browser cannot store site data, returning may start a fresh session even though the page itself loads correctly. For a different kind of local activity, the linked Shattered Foil and Yearglass Sanctuary guides explain their own controls and storage systems. Their records are separate: opening another Experience does not transfer inventory, restore this story or synchronize progress across games.',
    ] },
  ],
};
