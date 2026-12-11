# Russian / Italian and recent-addition discovery audit

## Scope

This follows the established Hindi / Brazilian Portuguese release: add Russian (`ru`, Русский) and Italian (`it`, Italiano) to shared navigation and game/tool shells. Existing English editorial bodies and native Experience interfaces are not represented as fully translated. No language detection redirects, regional analytics-consent changes, new storage keys, gameplay changes, or ad-contract changes are introduced.

Both new locales carry the complete `chrome` and `tools` namespaces, with exact source-key and `{placeholder}` parity. The runtime uses the existing `_one` / `_other` contract. Russian count labels deliberately use invariant constructions such as “Результатов: {count}” instead of incorrectly forcing English singular/plural noun forms onto Russian counts. Regional tags such as `ru-KZ` and `it-CH` resolve through the existing base-language fallback.

## Canonicals, sitemap and crawler-facing inventories

Each new locale receives the same seven established locale-prefixed routes: home, Arcade, Tools, About, Advertising, Privacy, and Terms. Each is prerendered with translated shared chrome, a locale-specific canonical URL, and reciprocal `hreflang` links including `x-default`. These are interface-localized pages, not a claim that the full body copy has been translated. The sitemap and per-locale `llms.txt` are generated during the production build, rather than maintained as deployed static files by hand.

This release adds fourteen locale routes and two supporting guides, taking the built sitemap from 652 to 668 canonical URLs. Content-registry tests compare the complete sitemap against the published route inventory, verify all locale alternates, check metadata and structured data, and crawl internal links for missing destinations. Alias, embed, draft and private routes retain their existing indexing policies.

The main `llms.txt` and `llms-full.txt` identify both native Experiences and their new guides, and accurately describe the limits of language coverage. These files support machine discovery; they do not guarantee search rankings, generative-engine citations or indexing.

## Supporting-page coverage

### Native Experiences

- `/experiences/shattered-foil/` ↔ `/guides/shattered-foil-modes-controls-and-local-settings/`: mode selection, pointer and keyboard differences, source prototypes, illustrative progression, atmosphere settings, procedural audio and preference storage.
- `/experiences/yearglass-sanctuary/` ↔ `/guides/yearglass-sanctuary-care-journal-and-browser-saves/`: room/focus views, simulated care, local journal privacy, camera behavior, IndexedDB versus memory fallback, persistence checks, reset and display troubleshooting.

Each companion is a substantive registered guide with unique title/description, visible authorship, dates, Article/WebPage schema, directory discovery, canonical URL and reciprocal links. The Experience itself retains its existing application and visible-FAQ schema; guide pages do not duplicate the play page or invent ratings. Guide related-link validation now explicitly permits published Experiences, alongside its existing tools/guides/printables support.

### Instructional printables

The previous printable release already provided the printing and paper-puzzle companions with expanded math/reading/clock support sections through `src/content/printable-guides.ts`, with reciprocal links covered by the existing content checks. The 55 enhanced instructional sheets remain in that registry-driven system; this release does not clone them into thin language variants or claim curriculum validation. Existing printable discovery, guide links, canonical routes and sitemap inclusion are revalidated by `test:content`.

### Other recent tools and games

Existing published entries retain their documentation, FAQs where applicable, and registered supporting-resource links. The global content test continues to validate published-only related targets, unique metadata, structured-data agreement, published route generation and absence of internal 404s. This audit adds focused assertions for the two native Experience companions rather than bypassing those site-wide gates.

## Verification gates

- `npm run typecheck`
- `npm run build`
- `npm run test:content` (includes dictionary/runtime parity, current sitemap, internal links, printable support, metadata and schema)
- `npm run test:assets`
- `npm run test:i18n-browser`: selector/persistence, locale-prefixed routes, actual translated chrome, 320/390/1440 widths, fullscreen label geometry and Arcade controls
- Full PR verification must pass before merge; production Pages deployment must be checked after merge.

Test outcomes belong in the PR validation report; listing a gate here does not assert it has completed.
