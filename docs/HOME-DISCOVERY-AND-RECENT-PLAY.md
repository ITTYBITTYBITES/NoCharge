# Pass 1: homepage discovery and return visits

## Scope and boundaries

This is the first of four planned passes. It adds editorial homepage features, local return links, and supporting documentation. It does not implement immersive presentation, new game-banner placements, provider switching, or Google HTML5 ad activation. Existing game rules, game-save keys, advertising slots/spacing and consent behavior remain unchanged. No new analytics events or backend history are introduced.

## Editorial features

`src/content/homeDiscovery.ts` holds a small editorial selection of published slugs, initially Shattered Foil, Yearglass Sanctuary and Barn Road Chronicles. Titles, descriptions and canonical links resolve from the published registry. The homepage renders a prominent lead with decorative card artwork and two supporting cards as static HTML, not a rotating carousel. The section is explicitly labeled as editorial selection, not paid advertising. The existing all-section recommendations and full Experience directory remain available.

Homepage Experience copy now includes all seven published entries rather than the outdated five-entry wording.

## Browser-local recent-play contract

The separate `nocharge-recent-play-v1` localStorage key contains only `{ version: 1, ids: string[] }`, capped at six unique game identifiers in most-recent-first order. There are no timestamps, scores, call signs, journal notes, URLs or game-state snapshots. Existing records such as `brc_act1_state`, `brc_act1_mute`, `shattered_foil_*`, `yearglass-sanctuary-save` and Arcade storage are not rewritten or deleted by this feature.

Entry hooks:

- Arcade records a game when its registered runtime actually executes `start`, not when the provider mounts or an article is viewed. Barn Road's mount-time runtime start is excluded.
- Shattered Foil records a new deal or resumption from its menu.
- Yearglass records the explicit Enter your sanctuary action.
- Barn Road records call-sign/default entry, stepping into the story, or a scene interaction for an existing save, not module initialization.

These hooks only call a small local helper and do not add an analytics or advertising dependency to the engines. Repeated play of the newest entry does not repeatedly rewrite storage.

The homepage resolves stored identifiers against current published playable entries; arbitrary paths, external URLs, unknown IDs and non-playable product showcases cannot become links. Malformed, oversized, unsupported-version or unavailable storage yields no recent section and does not prevent play. SSR and the first hydration render contain no private history. Same-page notifications and cross-tab storage events refresh the list; listeners are removed on unmount.

Clear recently played removes this key only, displays an accessible status, and leaves saves/preferences intact. If removal is denied, the list is not falsely reported as cleared. The Privacy page discloses the key and limitations. This is browser-local convenience, not an account-based activity log or a backup.

## Truthful return labels

Links say Open, not Continue. Barn Road and Yearglass may restore their own records if available, but this list does not inspect or validate saves. Shattered Foil is not represented as restoring the previous deal. Clearing history does not reset any game. Users cannot infer cloud synchronization from the list.

## Supporting pages and discovery

- Existing Shattered Foil and Yearglass guides now explain returning from Recently played and distinguish links from saves.
- A new spoiler-light Barn Road guide covers actual controls, inventory gestures, sound/narration, current expanded/fullscreen behavior, local saves and troubleshooting.
- Reciprocal related-resource links connect the game and guide. Existing guide/application schema comes from the registry templates, with unique descriptions and canonicals.
- The main crawler inventories include the new companion and explain recent-play limitations. Build-generated sitemap adds its canonical route (669 total URLs); private history generates no URLs or indexable variants.
- Shared new homepage labels and status messages have exact key/placeholder parity across eight interface locales. Editorial body descriptions and game titles retain the existing English-content scope.

## Verification

New checks are wired into the standard content and content-browser suites:

- `test:home-discovery`: MRU ordering/cap/deduplication, invalid/blocked storage, isolated clearing, published-target filtering, static feature links, privacy disclosure and SSR privacy.
- `test:home-discovery-browser`: description views versus real entry/start for all three Experiences and an Arcade game; recent ordering, reload and cross-tab clear; save preservation; blocked storage; feature/history layout across eight locales, two base themes and three widths; all sixteen seasonal palettes using the unchanged 4.5:1 contrast probe.

The production build, complete content/asset suites, existing language and native-game regression tests, full PR CI, and post-merge production deployment remain release gates. Test names here describe coverage, not a claim that a run has completed.
