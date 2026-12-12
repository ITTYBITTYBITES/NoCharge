# Arcade discovery and Ambient Mixer follow-up

## Scope

No new Arcade titles: the catalog remains 32 games. Word Ladder and Pyramid Solitaire are deferred at the user's request. No workflow edits, dependencies, advertising units, fullscreen spacing, analytics events or storage keys change.

- Arcade now defaults to **Newest first** by publication date, not last-edit date. Other sections retain featured/recently-updated behavior. The existing A–Z, featured, category and tag controls remain available. Reset restores Arcade's newest default. Same-day publication ties put the recent Mancala/Slitherlink pair first, then titles alphabetically; actual later publication dates always take priority. This explicit tie-break avoids inventing dates or timestamps.
- Homepage has a compact two-card **New in the Arcade** feature below the hero. It uses the same published-only comparator, direct Play links and Browse all games; no carousel or duplicated full catalog. On phones the two cards stack.
- Arcade cards identify Single Player versus 2-Player Pass & Play from existing category/tag metadata. This is a discovery label, not a change to any game rules or the previously noted Pass the Picture turn design.
- New sort label is included in all eight chrome dictionaries, without repurposing the existing recently-updated translations.

## Mixer finding and fix

A simulated browser AudioContext suspension after successful startup reproduced a false “playing” state with Play still disabled. The new unit regression failed before the fix (`true !== false` for Play disabled). The component now observes state changes after startup, disposes an interrupted/closed graph and offers an explicit Play retry. It never resumes sound automatically. Starting/cancellation races retain the existing stale-graph guard; handlers are detached during disposal.

The mixer also initially read URL preferences during client render despite prerendering a default scene/volume. It now matches the prerender first, then applies validated scene/volume preferences in its mount effect. Controls stay disabled until ready. No audio context is created before a user gesture, and no preferences are persisted. Master/channel gains and synthetic sound design are unchanged. This is not a claim that every possible device-specific mixer symptom is resolved; the user has not supplied a more specific symptom.

## Verification

- Build/typecheck and full `test:content` passed; sitemap stays at 747 URLs.
- Existing mixer unit checks plus interruption/retry/cleanup regression passed.
- Existing real-Web-Audio browser regression passed, including nonzero audio samples, gains/mute, scene replacement and Stop. Extended it with actual `AudioContext.suspend()`, retry and clean shutdown, and a query-initialized scene/volume route with zero hydration page errors.
- Home discovery static tests verify 32 games, newest pair, publication-versus-update ordering, homepage links and player-mode classification including Four in a Row (whose tags omit pass-and-play).
- Extended home discovery browser test passed: 84 visits including 320/1440 homepage/directory checks, newest/A–Z/category selection, retained history/privacy/localization/theme/season coverage, unchanged 4.5:1 contrast checker and no overflow. Existing storage isolation and no new tracking remain verified.
- CI contract checks passed; full latest-head remote CI remains the merge gate, then deployment and live verification.
- Narrow screenshot inspected; decorative duplicate link arrows were removed and card player-mode labels separated from the genre.

Limits: browser waveform checks establish generated audio, not perceptual listening quality or physical iOS/Android behavior. The interrupt unit fake models suspension; the Chromium browser check separately exercises real context suspension. Physical hardware and audio-route changes remain unverified.
