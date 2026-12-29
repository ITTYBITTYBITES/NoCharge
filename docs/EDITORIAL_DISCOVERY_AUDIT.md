# Editorial Discovery audit — Articles, Guides & Quiet Setup

**Scope:** `src/content/articles/` (48), `src/content/setup/` (210), Guides (27 in manifest), and the surfaces that feed Google Discover (per-page `og:image`, RSS, the `/discover/` directory, structured data).
**Goal:** Find what blocks these surfaces from performing in Google Discover, and what to do about it.
**Reading time:** ~6 min. Every claim below is backed by a file in this repo.

---

## 1. Headline findings (the blockers)

| # | Blocker | Evidence | Impact on Discover |
|---|---------|----------|--------------------|
| **B1** | **No per-article/guide/setup social image.** Every article, guide, and setup page renders the single default card `public/og-nocharge.png` (1200×630). | The only `ogImage` assignments in `src/site.ts` are the Color Studio artworks (lines 407–408). Article/guide/setup detail `seo` calls pass JSON-LD, never `ogImage`; `usePageSEO.ts:26` falls back to `DEFAULT_SOCIAL_IMAGE`. | **#1 Discover killer.** The Discover card is image-led; 48 articles all showing the same brand logo card get ignored. |
| **B2** | **Article bodies are text-only reference docs, not story hooks.** 43 of 48 articles have no inline image; average 425 words (286–580). Tone is "source-checked guide to `<game>` rules." | Word/image scan of all 48 `articles/*.json`; only 5 carry `<img>` (the "Platform" pieces). | Below the 400–700 curiosity-driven sweet spot and missing the psychology/nostalgia/craft angle that is pre-tested to travel in Discover. |
| **B3** | **Articles are invisible on-site.** None of the 48 articles appear in the `/discover/` directory manifest; the manifest sections are arcade/experiences/tools/guides/printables only. | `catalogManifest.json` section counts: `arcade 32, experiences 7, tools 23, guides 27, printables 659` — no `articles`. | No internal cross-traffic, no "related" lift, no featured slot. Discover rewards pages with real engagement signals. |
| **B4** | **Quiet Setup RSS feed carries no images.** The feed (`scripts/generate-setup-feed.mjs`) emits title/link/description/category only — no `media:content`/`enclosure`. | Feed generator maps items to `<title>/<link>/<guid>/<description>/<category>/<pubDate>` only. | Feed readers/syndication render text-only cards. (Hygiene fix only — RSS is not a Discover ranking rail; the RSS-based Follow experience in Discover was retired in late 2025. See §9.) |
| **B5** | **Setup content duplication risk.** 210 setup articles, many near-variants of the same keyboard/lamp/headphone question. | `setupCatalog.json` = 210 entries; `src/content/setup/*.json` = 210 files. | Micro-variation content does not win Discover impressions; the editorial policy itself already warns about counted vs. implied guide totals. |

---

## 2. Current-state snapshot

### Articles (48)
- **Word counts:** min 286, max 580, avg 425. All sit in the "terse explainer" band; none is a 400–700-word story piece.
- **Inline images:** 5 of 48 (`designing-browser-games-for-more-ways-to-play`, `how-nocharge-saves-scores-without-an-account`, `how-nocharge-tests-browser-games`, `pass-and-play-two-players-one-device`, `what-quiet-arcade-means-at-nocharge`). Each uses a 1600×900 `public/editorial-art/*-1600.jpg` hero — these are the right shape and already compliant with the no-faked-screenshot rule.
- **Metadata:** catalog fields are `slug, path, title, seoTitle, description, category, publishedAt, updatedAt`. **No `image`, `heroImage`, or `featured` field exists** on any article record.
- **Structured data:** the `Article` schema block (site.ts 440–458) has **no `image` property** — so even schema.org tells crawlers there is no picture.
- **Categories:** dominated by "Platform · trust" (11) plus one-per-game mechanics pieces (Memory Match ×3, Beacon Lattice ×3, Color Flip ×3, Word Tile Rush ×3, etc.).

### Guides (27 in manifest, 5 featured)
- Structured `sections[]` model with summaries, tags, `relatedSlugs`, and good `seo` blocks. Closer to Discover-friendly than articles, but still "practical how-to" reference tone.
- **Same B1 problem:** no `ogImage` set in `contentStructuredData`, so they also default to the brand card.

### Quiet Setup (210)
- Catalog carries `image` (`setup-art/<topic>-1200.jpg`) and inline `<img>` is present; structured data **does** include `image` (site.ts 891).
- **Discrepancy:** the individual `src/content/setup/*.json` files do **not** contain an `image` field (0 of 210). Prerender works because it reads the catalog; but client-side `loadSetupArticle` loses the image on hydration. Worth fixing for consistency.
- **Same B1 problem:** setup detail `seo` (site.ts 916) passes structured data, not `ogImage` → site card.
- **Feed (B4):** no per-item image.

---

## 3. The five Discover formats vs. what we already have

The user's brief lists five formats that travel well. Here is where each maps onto existing NoCharge content today.

| Format | Best existing fit | Gap today |
|--------|-------------------|-----------|
| **1. Brain Science / Psychology** | `memory-match-systematic-board-scan`, `keyboard-strategy-for-memory-match`, `understanding-the-four-color-cycle`, `timing-a-color-change-near-tile-boundaries` | Written as *rules*, not as "why your brain lies to you" hooks. No hero image on 43/48. No "test yourself in 2 seconds" play link high on the page. |
| **2. Design Autopsies** | `designing-browser-games-for-more-ways-to-play` (already has a 1600 hero) | Only one true "we changed our mind" piece. The Quiet Arcade's deliberate minimalism is a natural autopsy subject ("why we removed everything but the board"). |
| **3. Bite-Sized How-It-Works** | `how-move-counting-works-in-matching-games`, `how-exact-coverage-works-in-beacon-lattice`, `how-diagonal-letter-paths-work`, `puzzle-generation-method` | Closest to the format already — just needs a curiosity headline, a hero, and a top + bottom play link. |
| **4. Challenge & Strategy** | `twenty-forty-eight-on-nocharge-merge-strategy`, `memory-match-move-count-vs-timed-memory`, `klondike-on-nocharge-rules-and-rhythm` | Framed as "here are the rules" not "can you beat the average?" No benchmark/score tease, no 3-tip scaffold, no prominent jump-in button. |
| **5. Curated Micro-Updates** | `five-new-single-player-games-for-quiet-arcade` (the lone announcement) | Only used once. Milestones (new game mode, a locale launch, a new episode) are the legit place for "patch-note-shaped" news done right. |

**Takeaway:** the *mechanics knowledge* already exists. What's missing is (a) a picture on every card, (b) a curiosity/conflict hook in the first two sentences, and (c) a visible play link near the top and the end.

---

## 4. Why the image fix is the highest-leverage change

Google Discover is overwhelmingly an image-led surface. A feed of 48 articles that each render the identical `og-nocharge.png` card is, from the crawler's and reader's perspective, one repeated item. Fixing this alone moves the needle more than any rewrite.

The repo already has the asset pattern that works:
- `public/editorial-art/*-1600.jpg` (1600×900, 16:9) for the 5 platform articles — reuse as their `og:image` today.
- `public/setup-art/<topic>-1200.jpg` (1200-wide) for setup — reuse as setup `og:image`.
- A `public/og-nocharge.png` at 1200×630 as the safe fallback (already used).

The change is small and contained:

1. Extend `PageSEO` usage so article/guide/setup detail pages pass `ogImage` + `ogImageAlt`.
2. Add an `image` field to the article catalog + individual JSON (mirror what setup already does) and an optional `featured` flag.
3. Emit `ogImage` in the article/guide/setup `seo` calls in `site.ts`, sourced from that field, falling back to `og-nocharge.png`.
4. Add `image` to the `Article` schema for articles/guides (setup already has it).

This is a code + metadata change, not a content rewrite, and it unblocks every later step.

---

## 5. The "quiet setup" specifics

- **Fix the image-field drift (B5-adjacent):** add `image` to each `src/content/setup/*.json` so client-side hydration keeps the hero. Low effort, prevents a visible image pop/blank on navigation.
- **Add images to the RSS feed (B4):** emit `<media:content url="https://nocharge.net/setup-art/<topic>-1200.jpg" medium="image" />` (with the `xmlns:media` namespace) per item. **Done in P0** — framed as feed/syndication hygiene, not a Discover ingestion unlock (see §9).
- **Volume strategy:** 210 granular, low-differentiation entries will not each earn Discover impressions. Recommend a "best of Quiet Setup" hub or a smaller set of higher-craft, story-led pieces (e.g., "I tested 9 quiet keyboards so you don't have to") rather than per-variant pages competing with each other. Keep all 210 published (they serve search), but lead Discover with a curated few.
- **Affiliate compliance is already solid:** disclosure, `(paid link)`, `rel="sponsored"`, `nochargenet-20` tag, and `showAds={false}` all match `QUIET_SETUP_EDITORIAL_POLICY.md`. No change needed there.

---

## 6. Prioritized improvement roadmap

### P0 — Unblock the card (code + metadata) — SHIPPED
- [x] `ogImage` on article/guide/setup detail `seo` in `site.ts`; `image` + `featured` fields on the article catalog and every article JSON. Articles use their existing editorial art (5 today); guides are wired and awaiting art; all 210 Quiet Setup pages use their catalog image.
- [x] `image` in `Article` JSON-LD for articles/guides (setup already had it).
- [x] `media:content` images in the Quiet Setup RSS feed (hygiene — see §9).
- [x] `image` parity in all 210 setup JSONs.
- [x] `max-image-preview:large` emitted (separate robots meta — see §9) and the page-SEO manifest now carries `ogImage` so client-side navigation cannot clobber the prerendered card back to the site default; the prerenderer drops the default PNG's `og:image:type/width/height` for JPG cards.

### P1 — Pilot 6–8 Discover-native articles (~1 week)
Pick the best existing mechanics pieces and re-cut them into the five formats using the template below. Each gets: a 1200×675+ hero (reuse `editorial-art` or generate compliant illustration art — **never a faked screenshot**, per `EDITORIAL_STANDARDS.md` / `ART_DIRECTION.md`), 400–700 words, a hook in the first two sentences, 3–4 short subheads, and a play link near the top **and** the end.
- Brain Science: "Why your brain hesitates on a color change — test it in 2 seconds" (from `timing-a-color-change-near-tile-boundaries`).
- How-It-Works: "The one rule that makes Memory Match fair" (from `how-move-counting-works-in-matching-games`).
- Challenge: "Can you beat the average Memory Match scan? 3 tips" (from `memory-match-systematic-board-scan`).
- Design Autopsy: "Why we stripped the Quiet Arcade down to the board" (from `designing-browser-games-for-more-ways-to-play`).
- Micro-Update: "Five quiet single-player games we just added" refresh (from `five-new-single-player-games-for-quiet-arcade`).

### P2 — On-site discoverability (~0.5 day)
- [ ] Surface articles (and a curated subset of setup/guides) in the `/discover/` manifest so they earn internal traffic and related-links.
- [ ] Add a `featured` + thumbnail concept to the `/articles/` hub so the best pieces get a visual lede.

### P3 — Consolidate Quiet Setup for Discover (~ongoing)
- [ ] Identify 8–12 high-craft "story" setup pieces to lead Discover; let the remaining 200 serve long-tail search.
- [ ] Optional: a "Quiet Setup best-of" hub page with hero images.

---

## 7. Reusable post template (from the brief)

- **Hero image:** 1200×675+ (clean screenshot, before/after split, or character art, almost no text).
- **Hook (2–3 sentences):** the surprising takeaway/problem/challenge, immediately.
- **Story (3–4 subheads):** punchy 2–3 line paragraphs, phone-scannable.
- **Play link:** visible, non-popup, near the top and at the very end.

---

## 8. What was implemented from this audit
P0 (above) plus the pilot wiring — featured rail on `/discover/` and `/articles/` with 3 flagged pilots (`designing-browser-games-for-more-ways-to-play`, `timing-a-color-change-near-tile-boundaries`, `five-new-single-player-games-for-quiet-arcade`) — landed on branch `arena/ed487f15-nocharge`.

**P1 sequencing (adopted):** `designing-browser-games-for-more-ways-to-play` shipped first — it already had a compliant 1600×900 editorial hero, so it was rewritten into Discover format (immediate try-it hook, three story subheads grounded in the verified Four in a Row / Gomoku / Checkers control strings, play links at the top and end, honest limits retained) without waiting on new art. Still pending art commission (compliant illustration, never a faked screenshot): `timing-a-color-change-near-tile-boundaries` and `five-new-single-player-games-for-quiet-arcade`; rewrite those once their heroes exist. Also remaining: P2 manifest-level surfacing if the pilot rail proves insufficient, and P3 Quiet Setup consolidation.

---

## 9. Corrections & 2025–26 Discover notes

- **RSS is hygiene, not a Discover rail.** Discover primarily discovers/ranks indexed pages (using `og:image`/schema hints); the RSS-based Follow experience in Discover was retired in late 2025. `<media:content>` was still added to the Quiet Setup feed for feed-reader/syndication quality — just not as a Discover ingestion unlock. (Corrects the original B4 framing.)
- **`max-image-preview:large` verified and added.** It was absent everywhere. Because the internal `robots` value (`index,follow`) is asserted verbatim across the test suite, the preview directive ships as a second robots meta in `index.html` (`<meta name="robots" content="max-image-preview:large" />`), which crawlers combine with the main directive — on prerendered HTML and after client-side navigation alike.
- **Headline honesty over clickbait.** The February 2026 Discover Core Update pushed originality/expertise and penalizes headline–content mismatch. Pilot hooks (e.g. "Why your brain hesitates…", "Can you beat the average…") are only legitimate when the opening immediately delivers the concrete test or benchmark — no withholding key information, no over-promising.
- **Word count is not a gate.** 400–700 words suits tight craft/explainer pieces with real depth and a clear angle; do not pad thin ~300-word pieces just to hit a range.
- **Track properly.** Once impressions cross Search Console's reporting threshold, judge pilots in the Discover report (not just Search), and check whether a creator/Search profile applies for this region/setup.
