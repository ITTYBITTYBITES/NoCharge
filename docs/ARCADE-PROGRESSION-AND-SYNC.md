# Local Arcade progression and manual sync

## Boundaries

This is metadata for NoCharge's local HTML5 Arcade only, not App Experiences or Android save transfer. There are no accounts, public profiles, money, credits, balances, vaults, purchases, spending or backend services. Site attribution to ITTYBITTYBITES and existing legal/privacy notes remain in the shared chrome. The disabled H5 advertising provider, configuration and initialization hooks are unchanged. Game modules use a separate reporting wrapper; natural-end calls still reach the existing provider unchanged.

## Engine and extension contract

`arcadeProgression.ts` owns schema 1 and the ergonomic `beginArcadeSession`, `recordArcadeSession`, and `recordDailyCompletion` APIs. Session tokens identify one run, not a person. Starts, finished sessions and wins are interval sets under random per-page writer IDs; duplicate outcomes and repeated backups cannot increment them twice. Starts alone earn no session XP. Shared-device outcomes are browser statistics, not individual wins.

Append game slugs to `arcadeProgressRegistry.ts`; **never reorder, recycle or change an existing numeric ID**. New games must be registered deliberately, rather than assigning IDs from catalog ordering. A configurable per-game metric (`sessions` or `wins`) and four or five thresholds/labels supports different future ladders. Current five session thresholds are 1/5/15/40/100, with optional exact-mode skill routes. See [pacing audit and simulations](ARCADE-PROGRESSION-PACING.md). Integration tests should require catalog/registry parity whenever a game ships. New badge IDs are also append-only. There are 100 named rank steps, with a bounded, piecewise-linear per-rank cost ramp (Rank 10: 1,300 XP; Rank 100: 186,350 XP).

XP is derived, not incremented: 10 per finished session, 5 per win, 25 per distinct game/date daily completion, 100 per earned tier and 50 per unlocked badge. Distinct-date daily badges use 1/3/7/14/30/60/100/180/365/500/730/1000 dates across games, not streaks. Anniversary rules use the earliest first-seen date and observed activity dates. Calendar stamps use the device-local calendar; dated puzzles retain their existing local/UTC puzzle conventions. These are personal, editable browser records, not cheat-resistant competition.

The wrapper records active elapsed time for win outcomes, excluding runtime pauses; only games with meaningful scores report score PBs. Times are not comparable across different puzzle sizes/modes and are not leaderboards. Tier and badge notices are static polite live-region messages without focus movement or animation. Pins are local organization, limited to 12 unlocked badges. First-seen metadata begins with this system; it cannot reconstruct unrecorded past sessions. Existing daily metadata is unioned during reads; dates already discarded by the old 800-entry daily cap cannot be recovered. Progression itself retains the cumulative daily union.

## Merge and transport

`mergeArcadeProgress` is pure and transport independent. It unions writer interval sets, badge IDs, dated completions and activity dates; takes tier/score maxima, time minima, recent timestamp maxima and earliest firstSeen. Pins are deliberately taken from the local argument. No sender's writer identity is adopted for new sessions. No duplicate sessions/XP on repeated or out-of-order imports. Local writes read and merge the latest stored snapshot before writing; localStorage is not an atomic multi-tab database, so simultaneous writes in separate tabs can race. Export snapshots before clearing storage; use one active play tab for dependable recording.

`arcadeProgressTransport.ts` packs three-bit tiers by stable game ID, badge bitsets, compact tuples and browser-native deflate-raw. Unsupported compression falls back to URL-safe uncompressed payloads. Prefix `d` identifies compressed and `u` uncompressed. A browser unable to decompress should use the JSON transport. The bounded decoder rejects malformed schema/ranges/dates/IDs and oversized payloads/decompressed data (2 MB). JSON backups are named `nocharge-arcade-progress.json`.

`/arcade/sync/#sync=…` carries a snapshot in the fragment, never an HTTP query. Links/QRs are private data, **not encryption**. Anyone holding one can read it. QR generation uses the local `qrcode` dependency, no remote QR service; QR is hidden above 1,000 link characters while copy and JSON remain. Neither opening a link nor choosing a file writes progress: a preview and explicit confirmation are required. Current local progress is reread at confirmation. Storage failures are surfaced rather than claiming success. Unknown/corrupt existing schemas are not overwritten by normal saves.

Analytics page-location/config payloads strip fragments, including sync metadata. No progress fields are analytics events. No signaling, pairing endpoints or network transfer is implemented.

## Future optional peer pairing (not implemented)

A future `RTCDataChannel` adapter can exchange the same schema snapshots and invoke the pure merge on both peers after user confirmation. An optional Trystero-compatible rendezvous or Cloudflare Worker signaling service could exchange ephemeral SDP/ICE information; that would be an explicit new network/privacy feature, not a dependency today. Separate transport, authentication/verification, confirmation, merge and persistence. Do not send progress through signaling; account for TURN relay costs/privacy, connection failure, pairing-code entropy and offer expiration before shipping.

## Verification

- `npm run test:arcade-progression`: rules, 100 ranks, daily date thresholds, 250 simulated games, 3-bit packing, badge bitsets, codec round trips, merge conflicts and duplicate imports.
- `npm run test:arcade-progression-browser`: Trophy Case, real QR/link, no-write preview, keyboard confirmation, cancellation, malformed schema, reduced-motion 320/1440 reflow, browser errors.
- Existing daily browser tests solve a real dated Word Loom puzzle and verify persistence.
- Build/content and analytics suites remain release gates. These checks provide specific accessibility evidence, not comprehensive WCAG certification or a substitute for assistive-technology review.

### Local verification evidence (this branch)

Production build generated 751 localized indexable URLs. The new browser suite passed with reduced-motion enabled at 320px and 1440px; the existing daily solve suite also verified a real completed session reaches progression storage. Analytics/consent unit checks passed against 780 prerendered HTML files. The new unit suite additionally covers unknown/corrupt schema preservation, blocked writes, legacy daily union, start-only events and repeated outcome deduplication. These are automated checks, not certification.

Full `test:content` passed after updating the route ledger and detail-only test selectors for the two new metadata pages: 402 published entries, 751 canonical URLs, 728 base prerender routes, zero internal 404s, H5 disabled-no-op lifecycle checks and bundle budgets. Existing Arcade audit browser checks passed across 32 games / 96 viewport visits. The batch-one browser suite passed 16 visits including complete Mancala/Slitherlink outcomes, restarts, contrast and fullscreen. The CI inventory contract includes the new tests in both the local full suite and parallel CI groups. Full seasonal/accessibility matrices remain CI work; no comprehensive compliance claim is made.

## Outcome reporting API and game wiring follow-up

```ts
// One token per real run. Keep it for duplicate completion callbacks.
const session = beginArcadeSession('word-loom');
recordArcadeSession({
  session,
  gameId: 'word-loom', // append-only numeric ID also accepted
  outcome: 'win', // 'complete' for non-win completion, or 'loss'
  durationMs: 42000,
  mode: 'daily',
  daily: { date: '2026-12-09', challengeId: 'dated-word' },
});
// Standalone daily metadata, e.g. existing daily-history flows:
recordDailyCompletion({ gameId: 'nonogram', date: '2026-12-09' });
```

`recordArcadeSession(token, result)` and `recordDailyCompletion(slug, date)` remain compatible. The helpers return `false`, never throw, for unknown/non-Arcade game IDs, malformed payloads, mismatched tokens, invalid metrics/scopes, or failed persistence. A failed outcome cannot award a daily completion or fastest successful time. Start-only callbacks never count as finished sessions. Challenge identifiers are validated metadata; the canonical daily identity is still game/date, so replaying under another identifier cannot award duplicate daily XP.

The game-side `useProgressRuntime` is separate from the unchanged H5 runtime/provider. It stages optional metrics, records one combined outcome at the existing natural exit point, and passes the original lifecycle event through unchanged. It excludes runtime pauses from elapsed win time. Generic win/complete/loss reporting covers all 32 Arcade games through their shared wrappers. Sum Sprint, 2048, Simon and the relevant Phase4C score games supply real score metrics; other games are not assigned invented scores. Word Loom separates practice/daily PBs; grid sizes and spatial puzzle levels get scoped PBs where supplied. Scoped score maxima/time minima are saved, displayed and synced independently, never compared across supplied modes/difficulties. Older schema-1 links remain readable; the optional thirteenth compact tuple field carries scoped PBs.

Simon intermediate sequence boundaries do not finish a run or award a win. Continuing preserves its original session token and active clock; reset/restart creates a fresh token. Actual run completion or loss reports its completed-round score. Existing Tic Tac Toe round endings still count as completed games. Existing daily-history behavior remains; progression can project successful Word Loom/Nonogram daily reports back into the legacy daily shelf without recursive reporting.

The first PR CI run completed with two failures: a spatial browser test used an ambiguous global status selector after the new polite toast was added, and the seasonal matrix found insufficient dark-palette contrast on unstyled Trophy Case/sync buttons. The selector now targets the game's own status; the buttons use the existing themed action styles. No accessibility threshold was lowered. A local smoke test passed 56 representative visits before this follow-up. Extended tests exercise actual Simon continuation/loss, Sum Sprint scores and lower-score preservation, real daily Word Loom **and Nonogram** solves, mode-scoped PBs and codec compatibility, malformed inputs, blocked-storage gameplay/restart, and the previously failing seasonal contrasts.

Follow-up local verification passed: production build; full `test:content`; progression units; progression/daily browsers (including real Nonogram solve); spatial, batch-one and 32-game audit browsers; broader content browser (244 visits, 107 interactions, 76 pass-and-play layout assertions); analytics and CI inventory contracts; and the 56-visit release smoke. The H5 provider remains byte-for-byte unchanged from the branch base. Previously failing seasonal palettes are checked explicitly in the progression browser suite; the complete remote matrix must still pass before merge.
