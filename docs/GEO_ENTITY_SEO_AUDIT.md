# NoCharge (`nocharge.net`) — Technical GEO & Entity SEO Audit

**Audit Scope:** Individual Experience pages under `/experiences/`, standalone subdomains, metadata, above-the-fold copy, JSON-LD structured data, headings/FAQs, internal linking, `sitemap.xml`, `robots.txt`, and AI crawler signals (`llms.txt`).

---

## 1. Inventory of Experience Pages & Subdomains

### A. Routes & Templates under `/experiences/`

All Experience pages are registered in `src/content/registry.ts`, routed in `src/App.tsx` via `src/pages/ContentPageRoute.tsx`, and rendered through `src/templates/DetailPageTemplate.tsx` (with `/experiences/` rendered via `src/pages/ExperiencesPage.tsx` → `src/templates/SectionLandingTemplate.tsx` + `src/components/ExperienceProductDirectory.tsx`).

| Route | Title | Presentation / Template | Source & Asset Files |
| :--- | :--- | :--- | :--- |
| `/experiences/` | App Experiences | Hub (`SectionLandingTemplate.tsx` + `ExperienceProductDirectory.tsx`) | `src/pages/ExperiencesPage.tsx`, `src/content/experienceProducts.ts` |
| `/experiences/coosjoint/` | Coo's Joint: Coffee Idle | `showcase` (`ExperienceShowcase.tsx`) | `src/content/registry.ts`, `src/content/experienceThemes.ts` |
| `/experiences/twosecondwitness/` | The 2-Second Witness | `showcase` (`ExperienceShowcase.tsx`) | `src/content/registry.ts`, `src/content/experienceThemes.ts` |
| `/experiences/barn-road-chronicles/` | Barn Road Chronicles: Act 1 | `interactive-demo` (`BarnRoadChronicles.tsx`) | `src/modules/experiences/BarnRoadChronicles.tsx`, `barnRoadGameMarkup.ts`, `initBarnRoadGame.js`, `public/experiences/barn-road-chronicles/game/assets/` |
| `/experiences/profivue/` | ProfiVue | `editorial-mini-site` (`ExperienceMiniSite.tsx`) | `src/content/registry.ts`, `src/assets/applicationIdentityRegistry.ts`, `public/assets/application-identities/profivue/` |
| `/experiences/rideside/` | RideSide | `editorial-mini-site` (`ExperienceMiniSite.tsx`) | `src/content/registry.ts`, `src/assets/applicationIdentityRegistry.ts`, `public/assets/application-identities/rideside/` |

**Related App-Specific & Unused Experience Files:**
* **App Legal Routes (`src/pages/AppLegalPage.tsx`, `src/content/appLegalPolicies.ts`):** `/privacy/coosjoint/`, `/terms/coosjoint/`, `/privacy/twosecondwitness/`, `/terms/twosecondwitness/`, `/privacy/profivue/`, `/terms/profivue/`, `/privacy/rideside/`, `/terms/rideside/` (all 8 have `status: 'source-provided'` and `robots: 'index,follow'`).
* **Unmounted Legacy Preview Modules:** `src/modules/experiences/CoffeeIdlePreview.tsx` (`src/assets/experienceIdentityRegistry.ts`) and `src/modules/experiences/TwoSecondWitnessPreview.tsx` (`src/assets/twoSecondWitnessIdentityRegistry.ts`) remain in the repository for asset provenance/tests, but are explicitly blocked from loading on `/experiences/coosjoint/` and `/experiences/twosecondwitness/` by `scripts/asset-registry-test.mjs` and `scripts/experience-shop-test.mjs`.

### B. Subdomains, Redirects & Canonical Configuration

* **Declared Subdomains (`src/content/experienceProducts.ts` & `src/content/registry.ts` `productWebsiteUrl`):**
  * `https://coosjoint.nocharge.net/`
  * `https://twosecondwitness.nocharge.net/`
  * `https://profivue.nocharge.net/`
  * `https://rideside.nocharge.net/`
  * *(Also referenced in code/comments: `store.nocharge.net` in `src/pages/ShopPage.tsx` / `scripts/experience-shop-test.mjs`, and example aliases `witness.nocharge.net` / `coos.nocharge.net` in `src/integrations/storefronts.ts`.)*
* **Hosting & Redirect Config in Repo:**
  * `public/CNAME` only defines `nocharge.net`.
  * There is **no** Cloudflare Pages `_redirects`, Worker/Wrangler config, or edge redirect rule in the repository. `docs/CLOUDFLARE_OWNER_CHECKLIST.md` notes dashboard settings live outside the repo, and `scripts/fixtures/content-audit/redirect-plan.json` (`planStatus: "approved-plan-not-applied"`) only specifies 59 legacy path redirects on `nocharge.net` (`/games/*`, `/guides/*`, `/learn/*`, `/daily/`) with **zero subdomain rules**.
* **Canonical Tags (`src/site.ts` & `scripts/prerender.mjs`):**
  * Every `/experiences/{slug}/` route outputs `<link rel="canonical" href="https://nocharge.net/experiences/{slug}/" />` and `<meta name="robots" content="index,follow" />`.
* **Consolidation / Split-Entity Gap:**
  * `src/components/ExperienceProductDirectory.tsx` renders `data-experience-hostname="{slug}.nocharge.net"` on the `/experiences/` bento cards, and `src/content/registry.ts` stores `productWebsiteUrl: 'https://{slug}.nocharge.net/'`. However, `scripts/experience-shop-test.mjs` and `scripts/content-registry-test.mjs` enforce that **no outbound `<a href>` links and no JSON-LD `sameAs` entries** point to `*.nocharge.net` subdomains.
  * Because there are no repo-managed redirects or cross-domain canonicals for `coosjoint.nocharge.net`, `twosecondwitness.nocharge.net`, `profivue.nocharge.net`, or `rideside.nocharge.net`, if any of those four subdomains still resolve via Cloudflare/DNS and serve standalone pages, **all four experiences exist in two places without canonical consolidation**.
  * Additionally, on `coosjoint` and `twosecondwitness`, `<link rel="canonical">` points to `https://nocharge.net/experiences/{slug}/`, while JSON-LD `SoftwareApplication.url` points to `https://play.google.com/store/apps/details?id=...`.

---

## 2. Above-the-Fold Copy & Entity Definitions (First 150 Words)

All five pages share the `DetailPageTemplate.tsx` header block (breadcrumbs, theme stamp, `ITTYBITTYBITES · {mastheadBadge} · {category}`, `<h1>`, summary, dates, tags), followed immediately by the first template section.

### `/experiences/coosjoint/`
* **`<title>`:** `Coo's Joint: Coffee Idle — official app showcase | NoCharge Experiences`
* **`<meta name="description">`:** `Explore Coo's Joint's cozy-noir café progression, its 18+ audience note, official Android listing, separate itch.io prototype, and click-to-load trailer.`
* **`<h1>`:** `Coo's Joint: Coffee Idle`
* **First 150 Words of Visible Body Copy:**
  > Home App Experiences Coo's Joint: Coffee Idle EST. NIGHT ROAST · ESPRESSO SPEAKEASY Art-Deco Café Noir ITTYBITTYBITES · Android Game · Official Micro-Site · Games & Interactive Releases Coo's Joint: Coffee Idle Coo's Joint is an Android idle café game from ITTYBITTYBITES, pairing cozy-noir storytelling with café progression. This showcase links its official listings and click-to-load trailer; intended for adults 18+. Published Nov 16, 2026 Updated Nov 16, 2026 idle game cozy noir café progression Android itch.io prototype 18+ House Release & Screening An Android app showcase This NoCharge page is a static product showcase. It does not reproduce the Android app or load a gameplay module. Privacy policy Terms NOW SHOWING · OFFICIAL SCREENING Feature Trailer · Click to Load Play Coo's Joint official trailer Curated poster stage · YouTube loads only on play House Notes · Context Overview The Google Play listing presents Coo's Joint: Idle Coffee as a portrait-format...
* **Opening Copy Flag:** **Mixed / Meta-Heavy.** The header summary gives a 1-sentence factual definition, *but* the very first `<h2>` section leads with a negative site-meta disclaimer (*"An Android app showcase / This NoCharge page is a static product showcase. It does not reproduce the Android app or load a gameplay module."*) and trailer-loading mechanics before reaching `Overview`.
* **Unpunctuated Variants Flag:** **Missing.** Neither `"Coos Joint"` (no apostrophe) nor `"Coos Joint: Coffee Idle"` appears anywhere in metadata, headings, tags, or body copy (only the concatenated slug `coosjoint` in URLs/attributes, and `cooscafe` in the Play package ID). Also note the title mismatch between `Coo's Joint: Coffee Idle` (NoCharge), `Coo's Joint: Idle Coffee` (Overview copy), and `Coo's Joint — Idle Coffee Syndicate` (legal pages / itch.io slug).

### `/experiences/twosecondwitness/`
* **`<title>`:** `The 2-Second Witness — official app showcase | NoCharge Experiences`
* **`<meta name="description">`:** `Explore The 2-Second Witness observation and reflex modes, with timed pattern tasks, official Android and itch.io links, and a click-to-load trailer.`
* **`<h1>`:** `The 2-Second Witness`
* **First 150 Words of Visible Body Copy:**
  > Home App Experiences The 2-Second Witness CASE FILE // 2-SECOND RECALL Forensic Recall Dossier ITTYBITTYBITES · Android Game · Official Micro-Site · Games & Interactive Releases The 2-Second Witness The 2-Second Witness is an Android observation-and-reflex game from ITTYBITTYBITES, with short memory challenges that turn pattern recognition into a timed response. This showcase links its official releases and trailer. Published Nov 16, 2026 Updated Nov 16, 2026 memory game reflex modes observation Android itch.io project official trailer Dossier // Official Release Destinations An Android app showcase This NoCharge page is a static product showcase. It does not reproduce the Android app or load a gameplay module. STATUS // STATIC DOSSIER RUNTIME // NONE HOSTED Privacy policy Terms EXHIBIT A // OFFICIAL FOOTAGE Evidence Monitor · Click to Load Play The 2-Second Witness official trailer Locked offline · YouTube loads only on play Section 01 // Case Brief Overview The Google Play app-details page describes...
* **Opening Copy Flag:** **Mixed / Meta-Heavy.** The header summary defines the game, then the first `<h2>` immediately pivots to the generic negative disclaimer (*"An Android app showcase / This NoCharge page is a static product showcase..."* + `STATUS // STATIC DOSSIER`, `RUNTIME // NONE HOSTED`).
* **Unpunctuated Variants Flag:** **Missing.** Neither `"Two Second Witness"` nor `"2 Second Witness"` (unhyphenated) appears in metadata, headings, tags, or prose (only `twosecondwitness` in URLs/attributes and `2-second-witness` in the itch.io URL).

### `/experiences/barn-road-chronicles/`
* **`<title>`:** `Barn Road Chronicles: Act 1 — play the local HTML5 mystery | NoCharge Experiences`
* **`<meta name="description">`:** `Play Barn Road Chronicles locally: explore five scenes, solve the 1958 lock, restore the barn circuit and Apex Atom, and follow Silas’s trail. No live ads or external game embed.`
* **`<h1>`:** `Barn Road Chronicles: Act 1`
* **First 150 Words of Visible Body Copy:**
  > Home App Experiences Barn Road Chronicles: Act 1 ACT I · LOCAL FIELD JOURNAL Lantern Field Journal ITTYBITTYBITES · Playable HTML5 · Local Build · Games & Interactive Releases Barn Road Chronicles: Act 1 Play the locally hosted HTML5 point-and-click mystery from ITTYBITTYBITES. Explore five connected scenes, solve the 1958 lock and barn-circuit puzzles, and restore the Apex Atom. Published Nov 16, 2026 Updated Nov 16, 2026 mystery point-and-click touch controls five scenes HTML5 local browser save How it works Try it in your browser. Explore the five connected scenes by inspecting highlighted objects, collecting useful items, and combining what you find with the barn’s locks and machinery. The game saves your progress in this browser and keeps its images, effects, and narration local to NoCharge. Tap a glowing hotspot on touch screens, or click it with a mouse, to inspect a scene object. Tap or click an inventory item...
* **Opening Copy Flag:** **Direct & Factual.** Leads immediately with genre (`HTML5 point-and-click mystery`), creator (`ITTYBITTYBITES`), core mechanics/scenes, and playable instructions—no static-showcase disclaimer. (In SSR HTML, `InteractiveModuleSlot` outputs `Loading Barn Road Chronicles: Act 1…` before hydration, and `Overview` appears below the game viewport.)
* **Unpunctuated Variants Flag:** **Low risk / Mostly covered.** `"Barn Road Chronicles"` has no apostrophes or hyphens; both `Act 1` and `Act I` appear in visible text.

### `/experiences/profivue/`
* **`<title>`:** `ProfiVue — reseller profit and fee calculator | NoCharge Experiences`
* **`<meta name="description">`:** `Learn how ProfiVue describes marketplace fee, profit, ROI, margin, break-even, and tax-reserve estimates for resellers. Verify current coverage before relying on an estimate.`
* **`<h1>`:** `ProfiVue`
* **First 150 Words of Visible Body Copy:**
  > Home App Experiences ProfiVue MARGIN COCKPIT // RESELLER FEE LEDGER Precision Margin Ledger ITTYBITTYBITES · Android Utility · Official Overview · Practical Utilities ProfiVue ProfiVue is an Android reseller calculator for marketplace fees, estimated profit, ROI, margin, and break-even price; this NoCharge overview summarizes its described workflows and limitations. Published Nov 16, 2026 Updated Nov 16, 2026 reselling profit calculator marketplace fees pricing ROI tax reserve Android Direct answer What is ProfiVue? ProfiVue is an Android calculator for resale pricing: select a marketplace profile, enter an item cost, expected selling price, and related expenses, then review estimated profit, ROI, margin, and break-even price. Its public description also lists a tax reserve and custom profiles. Privacy policy Terms LEDGER NOTICE This NoCharge page is an independent editorial overview. Described features are publisher statements, not independently tested guarantees; verify current product details before relying on them. METRIC 01 Net Profit...
* **Opening Copy Flag:** **Strong Direct Definition (with secondary editorial hedge).** Leads with `What is ProfiVue?` and a crisp entity definition (`directAnswer`), though accompanied by an adjacent `LEDGER NOTICE` disclaimer and meta-hedging in the `summary` and `<meta name="description">`.
* **Unpunctuated Variants Flag:** **N/A / Single token.** Uses `ProfiVue` consistently (no spaced `"Profi Vue"` variant present).

### `/experiences/rideside/`
* **`<title>`:** `RideSide — boat and personal-watercraft checklists | NoCharge Experiences`
* **`<meta name="description">`:** `Explore RideSide’s described checklists, watercraft details, trip notes, templates, and weather snapshot for boat and PWC rides. Verify current behavior before using the app.`
* **`<h1>`:** `RideSide`
* **First 150 Words of Visible Body Copy:**
  > Home App Experiences RideSide CAPTAIN’S LOG // BOAT & PWC DECK Nautical Deck Logbook ITTYBITTYBITES · Android Utility · Official Overview · Practical Utilities RideSide RideSide is an Android boat and personal-watercraft organizer for before, during, and after-ride checklists, craft specifications, reusable templates, and trip notes. Published Nov 16, 2026 Updated Nov 16, 2026 watercraft boating personal watercraft ride checklists craft specifications ride notes Android Direct answer What is RideSide? RideSide is a boat and personal-watercraft organizer that keeps reusable checklists, watercraft details, and ride notes together. Its current public description also mentions a weather snapshot when available and says ride information can be kept on-device without an account. CRAFT // BOAT & PWC DECK // BEFORE · DURING · AFTER RECORDS // ON-DEVICE NOTEBOOK Privacy policy Terms HARBOR ADVISORY This NoCharge page is an independent editorial overview. Described features are publisher statements, not independently tested guarantees...
* **Opening Copy Flag:** **Strong Direct Definition (with secondary editorial hedge).** Leads with `What is RideSide?` and `directAnswer` clearly defining the Android boat & PWC app, followed by the `HARBOR ADVISORY` disclaimer.
* **Unpunctuated Variants Flag:** **Missing secondary product terms.** Uses `RideSide` and `RideSide: Checklist` (in Overview), while `RideSide: Jet Ski & PWC Checklist` (from `appLegalPolicies.ts`) and `"jet ski"` / `"Ride Side"` do not appear on `/experiences/rideside/`.

---

## 3. Structured Data (JSON-LD) Audit

All JSON-LD is generated in `src/site.ts` and injected into `<script id="structured-data" type="application/ld+json">`.

### A. Homepage (`https://nocharge.net/`)
Source: `src/site.ts:121-137`
```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://nocharge.net/#organization",
      "name": "NoCharge",
      "url": "https://nocharge.net/",
      "description": "NoCharge brings together browser games, product and game showcases, practical local-first tools, and useful guides."
    },
    {
      "@type": "WebSite",
      "@id": "https://nocharge.net/#website",
      "name": "NoCharge",
      "url": "https://nocharge.net/",
      "description": "A home for browser games, Android release showcases, local-first tools, and useful guides.",
      "inLanguage": "en",
      "publisher": { "@id": "https://nocharge.net/#organization" }
    }
  ]
}
```
*Note: `Organization` has no `sameAs`, no `logo`, and no `owns`/`subOrganization`/relationship to `ITTYBITTYBITES`.*

### B. Experiences Hub (`https://nocharge.net/experiences/`)
Source: `src/site.ts:62-73` (lines 70–71 explicitly skip `ItemList` for `arcade` and `experiences`):
```json
{
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "name": "App Experiences",
  "url": "https://nocharge.net/experiences/",
  "description": "Play a local HTML5 mystery, explore Android game releases, and browse Practical Utilities for resellers and boat or PWC riders."
}
```
*No `ItemList`, `mainEntity`, or `isPartOf` linking to the 5 Experience entities.*

### C. Experience Detail Pages (`src/site.ts:388-446`)
All five pages emit a `@graph` with `[WebPage, AppEntity, FAQPage]`. Below is the rendered structure for each:

#### 1. `/experiences/coosjoint/`
```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "https://nocharge.net/experiences/coosjoint/#webpage",
      "url": "https://nocharge.net/experiences/coosjoint/",
      "name": "Coo's Joint: Coffee Idle",
      "description": "Coo's Joint is an Android idle café game from ITTYBITTYBITES, pairing cozy-noir storytelling with café progression. This showcase links its official listings and click-to-load trailer; intended for adults 18+.",
      "datePublished": "2026-11-16",
      "dateModified": "2026-11-16",
      "inLanguage": "en",
      "isPartOf": { "@id": "https://nocharge.net/#website" },
      "mainEntity": { "@id": "https://nocharge.net/experiences/coosjoint/#application" }
    },
    {
      "@type": ["SoftwareApplication", "VideoGame"],
      "@id": "https://nocharge.net/experiences/coosjoint/#application",
      "name": "Coo's Joint: Coffee Idle",
      "description": "Coo's Joint is an Android idle café game from ITTYBITTYBITES, pairing cozy-noir storytelling with café progression. This showcase links its official listings and click-to-load trailer; intended for adults 18+.",
      "applicationCategory": "Games & Interactive Releases",
      "operatingSystem": "Android",
      "url": "https://play.google.com/store/apps/details?id=com.ittybittybites.cooscafe",
      "sameAs": [
        "https://play.google.com/store/apps/details?id=com.ittybittybites.cooscafe",
        "https://ittybittybites.itch.io/coos-joint-idle-coffee-syndicate",
        "https://www.facebook.com/p/Coos-Joint-Idle-Coffee-Syndicate-61596369614569/"
      ],
      "datePublished": "2026-11-16",
      "dateModified": "2026-11-16",
      "keywords": ["idle game", "cozy noir", "café progression", "Android", "itch.io prototype", "18+"],
      "featureList": [ "...4 keyFeatures strings..." ],
      "inLanguage": "en",
      "mainEntityOfPage": { "@id": "https://nocharge.net/experiences/coosjoint/#webpage" },
      "isPartOf": { "@id": "https://nocharge.net/#website" },
      "publisher": { "@type": "Organization", "name": "ITTYBITTYBITES" }
    },
    {
      "@type": "FAQPage",
      "@id": "https://nocharge.net/experiences/coosjoint/#faq",
      "url": "https://nocharge.net/experiences/coosjoint/",
      "isPartOf": { "@id": "https://nocharge.net/#website" },
      "mainEntity": [ "...4 Question/Answer items..." ]
    }
  ]
}
```

#### 2. `/experiences/twosecondwitness/`
* **`@type`:** `"SoftwareApplication"` (**Missing `"VideoGame"`**)
* **`url`:** `"https://play.google.com/store/apps/details?id=com.ittybittybites.the2secondwitness"`
* **`operatingSystem`:** `"Android"`
* **`applicationCategory`:** `"Games & Interactive Releases"`
* **`sameAs`:** `["https://play.google.com/store/apps/details?id=com.ittybittybites.the2secondwitness", "https://ittybittybites.itch.io/2-second-witness"]`
* **`publisher`:** `{ "@type": "Organization", "name": "ITTYBITTYBITES" }`
* *(`WebPage` and `FAQPage` follow the same structure as `coosjoint`.)*

#### 3. `/experiences/barn-road-chronicles/`
* **`@type`:** `["WebApplication", "VideoGame"]`
* **`url`:** `"https://nocharge.net/experiences/barn-road-chronicles/"`
* **`operatingSystem`:** `"Web browser"`
* **`applicationCategory`:** `"Games & Interactive Releases"`
* **`sameAs`:** `["https://ittybittybites.itch.io/barn-road-chronicles-act-1/"]`
* **`publisher`:** `{ "@type": "Organization", "name": "ITTYBITTYBITES" }`

#### 4. `/experiences/profivue/` & `/experiences/rideside/`
* **`@type`:** `"SoftwareApplication"`
* **`url`:** `"https://nocharge.net/experiences/profivue/"` / `"https://nocharge.net/experiences/rideside/"`
* **`operatingSystem`:** `"Android"`
* **`applicationCategory`:** `"Practical Utilities"`
* **`sameAs`:** `undefined` (omitted from JSON)
* **`publisher`:** `{ "@type": "Organization", "name": "ITTYBITTYBITES" }`
* *Note:* Because `editorial === true`, `datePublished` and `dateModified` are omitted on the `SoftwareApplication` node (`...(!editorial ? { datePublished, dateModified } : {})`), though present on `WebPage`.

### D. Schema Gaps Summary (Across All 5 Pages)
1. **`alternateName`:** **Absent on all 5 pages** (no `"Coos Joint"`, `"Two Second Witness"`, `"2 Second Witness"`, `"Coo's Joint: Idle Coffee"`, etc.).
2. **`@type`:** `twosecondwitness` lacks `"VideoGame"`; none of the 4 Android apps include `"MobileApplication"` alongside `"SoftwareApplication"`.
3. **`applicationCategory`:** Uses internal NoCharge section labels (`"Games & Interactive Releases"`, `"Practical Utilities"`) instead of recognized Schema.org/Google Rich Results categories (e.g., `"GameApplication"`, `"UtilitiesApplication"`, `"FinanceApplication"`).
4. **`author` / `publisher`:** `author` is omitted; `publisher` is an inline `{ "@type": "Organization", "name": "ITTYBITTYBITES" }` without `@id`, `url`, or `sameAs` connecting `ITTYBITTYBITES` to Google Play developer pages, itch.io, TikTok (`@ittybittybites`), or `nocharge.net`.
5. **`sameAs`:**
   * Missing YouTube `@CoosJoint` / trailer URLs (`bNMkbd4iv-g`, `tOFySpe6yt0`) and `VideoObject` schema.
   * Missing TikTok `@ittybittybites` across all apps.
   * `profivue` and `rideside` have **no `sameAs` at all** (no Google Play URLs are present in `registry.ts`, and `productWebsiteUrl` is withheld).
6. **Canonical `url` conflict:** On `coosjoint` and `twosecondwitness`, `SoftwareApplication.url` is set to the external Google Play URL rather than `https://nocharge.net/experiences/{slug}/`.

---

## 4. On-Page FAQ & Heading Structure

*(Note: Every page also includes a final `<h2>` `"Related Experiences & Tools"` or `"Companion Guides & Tools"` with `<h3>` card titles, plus `SiteFooter` `<h2>Explore</h2>` and `<h2>NoCharge</h2>`. Content headings inside the main experience body are listed below.)*

### `/experiences/coosjoint/`
* **Headings:**
  * `<h2>` `An Android app showcase`
  * `<h2>` `Overview`
  * `<h2>` `What the publisher describes`
  * `<h2>` `Platform & Availability`
  * `<h2>` `FAQ`
* **FAQs:**
  1. **Q:** `Can I play a Coo’s Joint demo on this NoCharge page?`
     **A:** `No. This route is an app showcase with outbound links. The Android app and the separate itch.io prototype remain on their official destinations; no local game demo or remote game embed is provided here.`
     → **Site-Meta**
  2. **Q:** `Where can I check the Android release?`
     **A:** `Use the Google Play app-details link on this page for the current Android listing, supported-device information, publisher disclosures, and availability.`
     → **Product-Intent** *(partially phrased around page link)*
  3. **Q:** `Does the trailer load automatically?`
     **A:** `No. The page first shows a local poster with a Play button. A YouTube player is created only after you select that button.`
     → **Site-Meta**
  4. **Q:** `Who is Coo’s Joint intended for?`
     **A:** `The publisher supplies an 18+ audience note for this release. Check the current Google Play listing and the game’s own notices for up-to-date age and content information.`
     → **Product-Intent**
* *(Summary: 2 Site-Meta, 2 Product-Intent; zero FAQs on how the game is played, pricing/monetization, or core coffee-idle mechanics.)*

### `/experiences/twosecondwitness/`
* **Headings:**
  * `<h2>` `An Android app showcase`
  * `<h2>` `Overview`
  * `<h2>` `What the publisher describes`
  * `<h2>` `Platform & Availability`
  * `<h2>` `FAQ`
* **FAQs:**
  1. **Q:** `Is there a 2-Second Witness browser demo here?`
     **A:** `No. This route is a static showcase with official links. It does not recreate the Android game, embed the itch.io project, or load any gameplay module.`
     → **Site-Meta**
  2. **Q:** `Where are the Android and browser project pages?`
     **A:** `The Google Play app-details page and the separate creator-owned itch.io project are linked in the Platform and Availability section. Check each for current release information.`
     → **Product-Intent**
  3. **Q:** `Will the YouTube trailer contact Google when this page opens?`
     **A:** `No. The initial poster is local markup. The privacy-enhanced YouTube player is added only after the visitor presses Play.`
     → **Site-Meta**
  4. **Q:** `Which reflex modes are described?`
     **A:** `The reviewed Play listing names reverse-sequence, odd-one-out, and pattern-matching tasks. The live listing is the source for the current mode set, timing, and rules.`
     → **Product-Intent**
* *(Summary: 2 Site-Meta, 2 Product-Intent.)*

### `/experiences/barn-road-chronicles/`
* **Headings:**
  * `<h2>` `Try it in your browser.`
  * `<h2>` `Pine Valley field console` *(rendered inside `BarnRoadChronicles.tsx` after hydration; modal `<h2>` elements `Breaker Box`, `Tractor Flywheel`, `Covered Platform`, `Reset Demo?`, `Call Sign` also exist in the game DOM)*
  * `<h2>` `Overview`
  * `<h2>` `Key Features`
  * `<h2>` `How Act I Works`
  * `<h2>` `Platform & Availability`
  * `<h2>` `FAQ`
* **FAQs:**
  1. **Q:** `Can I play Barn Road Chronicles on this NoCharge page?`
     **A:** `Yes. The supplied Act 1 HTML5 build runs locally here with its scene art and narration stored on this site. The itch.io listing is a separate optional destination; this page does not embed its remote player.`
     → **Site-Meta**
  2. **Q:** `What scenes and puzzles are in Act 1?`
     **A:** `Explore Barn Gate, Outer Barn, Zen Chamber, Restoration Bay, and Open Road. The story includes the 1958 lock, a barn-circuit repair, a tarp and flywheel sequence, and restoring the Apex Atom.`
     → **Product-Intent**
  3. **Q:** `What controls work on phones and desktops?`
     **A:** `Tap or click highlighted objects, select inventory items, and use the on-screen controls. Drag-and-drop, swipes, dial buttons, a clockwise flywheel gesture, and pointer-based restoration support the puzzles on touch screens and desktop.`
     → **Product-Intent**
  4. **Q:** `Does the optional clue button show a live ad?`
     **A:** `No live ad provider is enabled. The development build can simulate a reward view; production remains inactive and grants no clue unless a provider later reports a completed adViewed event. The button is always player-triggered.`
     → **Site-Meta**
  5. **Q:** `Does Barn Road Chronicles create app-specific legal pages?`
     **A:** `No. BRC is an HTML5 browser experience, not an Android app. The footer links to the general NoCharge Privacy and Terms pages; the four existing Android privacy and terms route pairs remain unchanged.`
     → **Site-Meta**
* *(Summary: 3 Site-Meta, 2 Product-Intent.)*

### `/experiences/profivue/`
* **Headings:**
  * `<h2>` `What is ProfiVue?`
  * `<h2>` `Overview`
  * `<h2>` `Described features`
  * `<h2>` `Workflows and decisions`
    * `<h3>` `Set a purchase ceiling before sourcing`
    * `<h3>` `Check a target price before listing`
    * `<h3>` `Compare marketplace assumptions`
  * `<h2>` `Use cases`
    * `<h3>` `Resale sourcing`
    * `<h3>` `Pre-listing price review`
    * `<h3>` `Channel comparison`
    * `<h3>` `Recordkeeping options`
  * `<h2>` `A look at the product`
  * `<h2>` `Platform, availability, and what to verify`
    * `<h3>` `Questions to confirm with the current product`
  * `<h2>` `Frequently asked questions`
* **FAQs:**
  1. **Q:** `What does ProfiVue help a reseller estimate?`
     **A:** `Its described workflow combines an item cost and expected sale price with marketplace fees and other expenses, then presents estimated profit, ROI, margin, and break-even information.`
     → **Product-Intent**
  2. **Q:** `Which selling channels are named in the current description?`
     **A:** `It names eBay, Amazon, Poshmark, Mercari, Etsy, Depop, and Facebook Marketplace, and mentions custom marketplace profiles. Confirm current support and fee assumptions before using an estimate.`
     → **Product-Intent**
  3. **Q:** `Does a tax-reserve percentage make the result tax advice?`
     **A:** `No. The described tax reserve is an input for estimating a set-aside; it does not establish a user’s tax liability, replace professional advice, or guarantee that a calculation fits a specific jurisdiction.`
     → **Product-Intent**
  4. **Q:** `Are marketplace fees guaranteed to be current?`
     **A:** `No fee schedule should be treated as permanent. Check the applicable marketplace rules and profile assumptions for the transaction you are considering, then confirm the current product behavior before relying on an estimate.`
     → **Product-Intent**
  5. **Q:** `Can Sell For or Pay Max determine a safe purchase price or required sale price?`
     **A:** `The public feature list names both controls, but this overview has not independently verified their current inputs, outputs, or calculation rules. Confirm the current behavior and assumptions before using either result for a decision.`
     → **Product-Intent** *(contains Site-Meta disclaimer phrasing)*
* *(Summary: 0 purely Site-Meta, 5 Product-Intent; missing direct platform/pricing/Google Play availability FAQ.)*

### `/experiences/rideside/`
* **Headings:**
  * `<h2>` `What is RideSide?`
  * `<h2>` `Overview`
  * `<h2>` `Described features`
  * `<h2>` `Workflows and decisions`
    * `<h3>` `Prepare a repeatable watercraft checklist`
    * `<h3>` `Keep watercraft details close to trip notes`
    * `<h3>` `Review weather and ride history carefully`
  * `<h2>` `Use cases`
    * `<h3>` `Routine launch preparation`
    * `<h3>` `More than one watercraft`
    * `<h3>` `Personal ride journal`
    * `<h3>` `Weather context`
  * `<h2>` `A look at the product`
  * `<h2>` `Platform, availability, and what to verify`
    * `<h3>` `Questions to confirm with the current product`
  * `<h2>` `Frequently asked questions`
* **FAQs:**
  1. **Q:** `Is RideSide intended for boats or personal watercraft?`
     **A:** `Yes. Its current product description frames RideSide: Checklist as a digital notebook for boats and PWCs, with checklists, watercraft details, and ride notes.`
     → **Product-Intent**
  2. **Q:** `Can checklists cover more than preparation?`
     **A:** `The description says lists can be used for things to have ready before, during, or after a ride and mentions reusable templates. Confirm the exact categories and controls in the current product.`
     → **Product-Intent**
  3. **Q:** `Does RideSide provide live navigation or driver dispatch?`
     **A:** `Those capabilities are not established by the product description reviewed for this overview. Do not infer route tracking, navigation, or driver dispatch from the product name; verify the current product scope before relying on it.`
     → **Product-Intent**
  4. **Q:** `Is the weather snapshot always available?`
     **A:** `No such guarantee is stated. The description qualifies weather information as available when possible, so check its location coverage, source, and freshness and use a current marine forecast for safety decisions.`
     → **Product-Intent**
  5. **Q:** `Does RideSide need an account, and what about privacy?`
     **A:** `The product description says ride information is stored on-device and an account is not required. A separate published data disclosure mentions device or other identifiers; confirm the current privacy, backup, and deletion behavior before entering sensitive records.`
     → **Product-Intent**
* *(Summary: 0 Site-Meta, 5 Product-Intent; missing direct platform/pricing/Google Play availability FAQ.)*

---

## 5. Internal Linking, Sitemap & `llms.txt` / AI Crawler Signals

### A. `robots.txt`, `sitemap.xml`, and `llms.txt`
* **`public/robots.txt`:**
  ```txt
  User-agent: *
  Allow: /
  Sitemap: https://nocharge.net/sitemap.xml
  ```
  Permissive for all crawlers and AI bots.
* **`sitemap.xml` (generated by `scripts/prerender.mjs`):**
  * Generated from `site.indexablePaths` (all prerendered routes with `robots === 'index,follow'`).
  * **All 6 Experience URLs are included and indexable:**
    * `https://nocharge.net/experiences/`
    * `https://nocharge.net/experiences/coosjoint/`
    * `https://nocharge.net/experiences/twosecondwitness/`
    * `https://nocharge.net/experiences/barn-road-chronicles/`
    * `https://nocharge.net/experiences/profivue/`
    * `https://nocharge.net/experiences/rideside/`
  * All 8 `/privacy/{slug}/` and `/terms/{slug}/` pages for the 4 Android apps are also included in `sitemap.xml`.
  * Outputs `<loc>` only (no `<lastmod>`). The counts were reconciled on 2026-12-08: `src/content/articles/registry-facts.json` now records the current inventory (392 prerendered routes, 363 canonical sitemap paths), matching the `363` live-path accounting asserted in `scripts/content-registry-test.mjs`.
* **`llms.txt` / `llms-full.txt`:**
  * **Present** (shipped with the Printables expansion, PR #73): `public/llms.txt` and `public/llms-full.txt` are copied into the build root. They describe the site for AI/consumer crawlers, including ITTYBITTYBITES app entity names, spelling variants (`Cooze Joint`, `cooze joint`, `coozejoint`), and the official Facebook URL for Coo's Joint. Google has stated it does not use `llms.txt` for Search rankings (see `docs/tool-discovery-research.md`); the files are for other consumers.

### B. Homepage (`nocharge.net`), Navigation & Site-Wide Internal Linking
* **Primary Header & Footer Navigation (`src/siteNavigation.ts`):**
  * Links only to `/experiences/` with anchor text **`App Experiences`**.
* **Homepage (`src/pages/HomePage.tsx`):**
  * **Destinations list (`#destinations`):** Links to `/experiences/` with title **`App Experiences`**, badge `5 published`, and description: *"Play a local HTML5 mystery, explore Android game releases, and browse Practical Utilities for resellers and boat or PWC riders."* (No individual app/game names appear here.)
  * **Featured shelf (`A good place to begin.`):** Selects `getFeaturedEntries('experiences')[0]`. Because **only `coosjoint` has `featured: true`**, the homepage links directly to **only 1 of the 5 experiences**:
    * Link: `/experiences/coosjoint/`
    * Anchor text: `Coo's Joint: Coffee Idle`
    * Context (`summary`): *"Coo's Joint is an Android idle café game from ITTYBITTYBITES, pairing cozy-noir storytelling with café progression. This showcase links its official listings and click-to-load trailer; intended for adults 18+."*
  * **Orphaned from Homepage:** `The 2-Second Witness`, `Barn Road Chronicles: Act 1`, `ProfiVue`, and `RideSide` have **zero direct links from the homepage**.
* **Experiences Hub (`src/pages/ExperiencesPage.tsx` + `src/components/ExperienceProductDirectory.tsx`):**
  * Each experience is linked twice:
    1. **Top Studio Gallery Bento Cards:**
       * `/experiences/coosjoint/` → CTA `Explore café release` (`aria-label="Explore café release: Coo's Joint: Coffee Idle"`) + card heading `Coo's Joint: Coffee Idle` + `Privacy Policy` / `Terms of Service`.
       * `/experiences/twosecondwitness/` → CTA `See reflex modes` (`aria-label="See reflex modes: The 2-Second Witness"`) + card heading `The 2-Second Witness` + `Privacy Policy` / `Terms of Service`.
       * `/experiences/barn-road-chronicles/` → CTA `Play Act 1` (`aria-label="Play Barn Road Chronicles: Act 1"`) + card heading `Barn Road Chronicles: Act 1`.
       * `/experiences/profivue/` → CTA `Review reseller metrics` (`aria-label="Review reseller metrics: ProfiVue"`) + card heading `ProfiVue` + `Privacy Policy` / `Terms of Service`.
       * `/experiences/rideside/` → CTA `Explore riding checklists` (`aria-label="Explore riding checklists: RideSide"`) + card heading `RideSide` + `Privacy Policy` / `Terms of Service`.
    2. **Bottom Catalog Grid (`Explore the Experience library.`):** `ContentCard`s linking to `/experiences/{slug}/` using the exact title as anchor text (`Coo's Joint: Coffee Idle`, `The 2-Second Witness`, `Barn Road Chronicles: Act 1`, `ProfiVue`, `RideSide`).
* **Cross-Site Editorial / Tool Links:**
  * Aside from `/experiences/`, `/discover/`, `/search/`, and `/privacy|terms/{slug}/`, **zero** articles, guides, Quiet Setup pages, or tools link to any `/experiences/{slug}/` route. Links currently flow one way outward from each experience page to Tools/Guides via `relatedSlugs`.

---

## 6. Page-by-Page Summary Matrix

| Page | Entity Clarity & Opening Copy | Unpunctuated Variants | JSON-LD Gaps | FAQ Balance (Meta vs. Product) | Internal Linking & Consolidation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`/` (Homepage)** | Defines NoCharge well; omits 4 of 5 apps | None | `Organization` + `WebSite`; no `sameAs` or `ITTYBITTYBITES` link | N/A | Only links to `/experiences/` and `coosjoint` |
| **`/experiences/`** | Good studio summary; lists all 5 | Missing (`coosjoint` / `twosecondwitness` only in `data-*`) | Bare `CollectionPage`; **no `ItemList` of apps** | N/A | Strong hub linking; `data-experience-hostname` hints unlinked subdomains |
| **`/experiences/coosjoint/`** | `summary` defines game, but first `<h2>` is static-showcase disclaimer | Missing `"Coos Joint"` | Missing `alternateName`, YouTube/TikTok `sameAs`, `VideoObject`; `url` points to Play Store | 2 Site-Meta / 2 Product-Intent | Linked from `/`, `/experiences/`, legal; `coosjoint.nocharge.net` unconsolidated |
| **`/experiences/twosecondwitness/`** | `summary` defines game, but first `<h2>` is static-showcase disclaimer | Missing `"Two Second Witness"`, `"2 Second Witness"` | Missing `"VideoGame"` `@type`, `alternateName`, YouTube/TikTok `sameAs`; `url` points to Play Store | 2 Site-Meta / 2 Product-Intent | Not linked from `/`; `twosecondwitness.nocharge.net` unconsolidated |
| **`/experiences/barn-road-chronicles/`** | Direct playable framing; strong factual lead | Low risk (`Act 1` & `Act I` present) | Missing `alternateName`, `image`/`screenshot` | 3 Site-Meta / 2 Product-Intent | Not linked from `/`; no legal/subdomain split |
| **`/experiences/profivue/`** | Strong `What is ProfiVue?` direct answer; editorial disclaimer aside | Single token (`ProfiVue`) | Missing `alternateName`, `sameAs` (no Play link), `image` | 0 Site-Meta / 5 Product-Intent | Not linked from `/`; `profivue.nocharge.net` unconsolidated |
| **`/experiences/rideside/`** | Strong `What is RideSide?` direct answer; editorial disclaimer aside | Missing `"Jet Ski"` / `"Ride Side"` on page | Missing `alternateName`, `sameAs` (no Play link), `image` | 0 Site-Meta / 5 Product-Intent | Not linked from `/`; `rideside.nocharge.net` unconsolidated |
