import { PageIntro, SectionHeading } from '../components/Primitives';

function PrivacyPolicy() {
  return (
    <>
      <section className="section-spacing" aria-labelledby="privacy-information-title">
        <SectionHeading id="privacy-information-title" eyebrow="First-party site information" title="Information and processing" />
        <div className="prose">
          <p>NoCharge V2 does not require a user account and does not operate a server-side database for Arcade play or tool entries. The site is delivered as static pages and local game assets, including the Barn Road Chronicles HTML5 build. The hosting provider necessarily handles page and asset requests and may process technical request information under its own policies; NoCharge does not receive a game score or tool input through a NoCharge account or game-service endpoint.</p>
          <p>Game and tool behavior varies by page. Current Arcade boards, scores, and most tool inputs are held in the open page and may reset when it is reloaded or closed. Twenty Forty-Eight stores its best score and highest tile, and Nonogram stores completed puzzle identifiers, locally in this browser. Barn Road Chronicles saves game progress and the optional call sign in this browser; it does not send those values to a NoCharge game service. Tools generally process entered values in the browser; the Singing Bowl Engine represents its shareable arrangement in the URL fragment rather than saving it to a NoCharge server.</p>
        </div>
      </section>

      <section className="section-spacing" aria-labelledby="privacy-storage-title">
        <SectionHeading id="privacy-storage-title" eyebrow="Your browser" title="Local storage and preferences" />
        <div className="prose">
          <p>The site uses this browser’s <code>localStorage</code> for interface preferences, analytics consent, and game records: <code>nocharge-theme</code> stores the selected base theme, <code>nocharge-seasonal-mode</code> stores the seasonal-theme preference, <code>nocharge-locale</code> stores the interface language you choose in the footer language selector, and <code>nocharge:consent</code> stores your analytics preference as <code>{'{ status, updatedAt }'}</code>. The key <code>nocharge:arcade-slice-v1</code> stores Twenty Forty-Eight records and Nonogram completion identifiers. Barn Road Chronicles stores Act I progress and the optional call sign in <code>brc_act1_state</code>, and its mute choice in <code>brc_act1_mute</code>. These values are local to the browser profile and are not account records. If browser settings block or clear local storage, a preference or game save may not persist.</p>
          <p>Daily Arcade completion badges store solved game/date pairs under nocharge-arcade-daily-v1, not saved boards or public results. Recently Played Arcade and Recently Opened Experiences store separate lists of up to six identifiers under <code>nocharge-recent-play-v1</code> and <code>nocharge-experience-history-v1</code>. Arcade records actual starts; Experiences record opening a detail page. Existing mixed history is read by section for compatibility. These browser-local lists contain no timestamps, game state, journal text or call sign and are not sent to a NoCharge service. Each directory has its own clear control, which leaves game saves and preferences untouched. Blocked storage may make history unavailable. Return links do not promise restored progress.</p>
          <p>Shattered Foil retains local sound, music, atmosphere and display preferences under its <code>shattered_foil_*</code> keys. Yearglass Sanctuary stores its ecosystem, settings and journal notes in the dedicated <code>yearglass-sanctuary-save</code> IndexedDB database. These records are not sent to a NoCharge backend or synchronized between devices. Its Settings reset control clears sanctuary records; browser site-data controls can remove the database and local preferences. When persistent storage is unavailable, Yearglass can run in memory and progress may be lost on reload. Avoid entering sensitive personal information in journal notes.</p>
          <p>The footer language selector changes only the language of the site interface (navigation, buttons, and shared chrome) and saves that choice in <code>nocharge-locale</code>. The site does not read <code>Accept-Language</code> or redirect you to a translated address, articles, guides, and page copy stay in English for now, and clearing the stored key returns the interface to English. Analytics consent defaults are determined separately by region, never by this language choice.</p>
          <p>The Storage Inspector is a user-initiated, read-only tool. After you press its scan button, it lists a narrow set of local-storage key names (excluding <code>nocharge:consent</code>); it does not read stored values or change browser data. Use the footer’s Analytics Settings control or your browser’s site-data controls to manage local preferences. NoCharge does not provide an account-based export or deletion feature because this site has no user accounts or server-side game database.</p>
        </div>
      </section>

      <section className="section-spacing" aria-labelledby="privacy-tracking-title">
        <SectionHeading id="privacy-tracking-title" eyebrow="Current V2 configuration" title="Cookies, analytics, and advertising" />
        <div className="prose">
          <p>NoCharge V2 uses consent-gated Google Analytics 4 (GA4, Measurement ID <code>G-GYQ8TEM6DS</code>) to understand aggregate page views and improve the site’s games and tools, configured with IP anonymization enabled and advertising storage signals denied. AdSense and H5 Games Ads placements and adapters remain dormant. The Barn Road Chronicles clue control can use a local development-only reward simulation after an explicit click; production runs the inactive adapter and grants no clue when it is inactive.</p>
          <p>When analytics is active, the site records printable print/download actions, client-side tool runs, and limited game starts, level completions, endings and error categories. Custom events use only published item/game/tool IDs or slugs, a printable category, supported interface locale, game mode/level, or a fixed tool action; diagnostic events use an allowlisted route/game identifier, broad viewport-size ranges and a build identifier. The existing embedded-tool event also includes the validated publisher hostname, not the referring page URL. These events do not include printable content, text entered into tools, player inputs or saves, names, error messages, or URL query strings and fragments. Property-level Enhanced Measurement or separately configured tags may collect additional fields; those settings are outside this repository and should be reviewed by the property owner. Google may process standard analytics and network information under its own policies. These counts do not establish why someone stopped playing.</p>
          <p>Analytics defaults are region-aware based on your browser timezone and locale when no <code>nocharge:consent</code> entry is stored yet. For visitors whose browser indicates the EEA, UK, or Switzerland (or when timezone detection is unavailable), analytics stays off (denied) by default until you choose Accept on the consent banner or turn on Analytics Settings in the footer; choosing Decline suppresses the banner for 180 days (6 months) before asking again. For visitors outside those regions (for example, in the US), <code>nocharge:consent</code> defaults to accepted without showing a banner, and you can opt out in one click anytime using the Analytics Settings toggle in the footer (which honors the same 180-day opt-out window before re-prompting, sets Google’s opt-out flag, and clears <code>_ga</code> cookies). A third-party destination may use its own cookies or similar technologies after you choose to open it; those practices are governed by that destination’s notices and controls.</p>
        </div>
      </section>

      <section className="section-spacing" aria-labelledby="privacy-display-ads-title">
        <SectionHeading id="privacy-display-ads-title" eyebrow="Third-party banners" title="Display ads served by Adsterra" />
        <div className="prose">
          <p>NoCharge serves standard display banner ads through Adsterra on pages that reserve an advertising space. Three banner sizes are used: a 728×90 leaderboard, a 300×250 medium rectangle, and a 320×50 mobile leaderboard. Each banner appears in its own area, away from game boards and tool controls, so it never covers playable content.</p>
          <p>Every Adsterra banner runs inside a separate, sandboxed frame. The frame’s sandbox does not include <code>allow-top-navigation</code> or <code>allow-top-navigation-by-user-activation</code>, so an ad script cannot redirect, replace, or otherwise take over this page or open a hijacked browser tab. Selecting an ad opens its destination in a new tab and leaves <code>nocharge.net</code> as it is. The ad frame is lazy-loaded and sends the <code>no-referrer-when-downgrade</code> referrer policy.</p>
          <p>Adsterra and its advertising partners may use cookies or similar local identifiers, and they may record standard non-personal device and browser telemetry such as truncated IP-derived region, browser type, viewport size, and ad impression or click events. That data is processed under Adsterra’s and its partners’ own privacy policies, not by a NoCharge account. NoCharge does not sell personal information and does not receive your name, email address, or payment details through a banner. Adsterra banners do not use the consent gate for GA4 analytics; the <code>nocharge:consent</code> record controls analytics only.</p>
          <p>You can manage or delete cookies and local storage for any site, including those set inside ad frames, in your browser’s settings or its per-site data controls. Blocking third-party cookies or installing an ad-blocking extension may prevent a banner from showing; games and tools keep working without it. Some browsers also let you block all third-party storage or reset site data when a tab closes.</p>
        </div>
      </section>

      <section className="section-spacing" aria-labelledby="privacy-outbound-title">
        <SectionHeading id="privacy-outbound-title" eyebrow="Optional links" title="Amazon, Experiences, and other services" />
        <div className="prose">
          <p>Some Quiet Setup articles contain optional Amazon Associates links. They are visibly labeled “(paid link)”; NoCharge may earn a commission from a qualifying purchase. Each link-bearing article includes an Amazon disclosure and the statement “As an Amazon Associate I earn from qualifying purchases.” Selecting a link takes you to Amazon, where Amazon handles the visit, any cookies, checkout, and its own privacy practices. NoCharge does not load an Amazon tracking script, and you do not need to buy anything to read Quiet Setup or use the Arcade.</p>
          <p><a href="/experiences/">Experiences</a> includes the locally hosted Barn Road Chronicles HTML5 game, plus static Android release showcases and editorial product overviews. The local game loads its scene art and narration from NoCharge and stores its progress in this browser. Its optional itch.io listing, the Android release links, and other publisher destinations are contacted only if you select them. YouTube trailers show a local poster first; the YouTube player is created only after you press its Play button. Once opened, those external services apply their own privacy practices.</p>
        </div>
      </section>

      <section className="section-spacing" aria-labelledby="privacy-choices-title">
        <SectionHeading id="privacy-choices-title" eyebrow="Your choices" title="Clearing data and getting in touch" />
        <div className="prose">
          <p>You can toggle anonymous analytics anytime with the one-click Analytics Settings control in the site footer, clear local theme and consent preferences through your browser’s site-data settings, or block local storage in your browser. The current site has no NoCharge account, cloud game history, or server-side game data to export or delete. Some page-session activity will also disappear when you close or reload the page.</p>
          <p>The <a href="/contact/">Contact</a> page does not provide a general contact form, support inbox, or privacy-request channel. It lists <a href="mailto:hello@nocharge.net">hello@nocharge.net</a> for accessibility-barrier reports only; no response time is promised. If you choose to email, you decide what information to include and send it through your email provider. For Amazon, the external store, Google Play, itch.io, or YouTube, use the privacy controls and contact information offered by that service.</p>
        </div>
      </section>
    </>
  );
}

function TermsOfUse() {
  return (
    <>
      <section className="section-spacing" aria-labelledby="terms-scope-title">
        <SectionHeading id="terms-scope-title" eyebrow="Website scope" title="Using NoCharge V2" />
        <div className="prose">
          <p>These terms describe the NoCharge V2 website: a browser Arcade, the locally hosted Barn Road Chronicles HTML5 Experience, client-side utilities, Quiet Setup articles, editorial guides, and static Android release showcases. The site requires a browser and network connection to load; it does not provide user accounts, cloud game saves, online matchmaking, or a promise that every page is available on every managed network.</p>
          <p>Game and tool controls, rules, and limitations vary by page. Read the instructions on the specific page before use. Active game and tool state is generally held in the open browser page and may reset when it is closed or reloaded. Barn Road Chronicles also stores its progress and optional call sign locally in this browser. Do not enter sensitive information into a tool unless its page clearly describes the processing and you have decided the use is appropriate.</p>
        </div>
      </section>

      <section className="section-spacing" aria-labelledby="terms-content-title">
        <SectionHeading id="terms-content-title" eyebrow="Editorial content" title="Games, tools, and Quiet Setup" />
        <div className="prose">
          <p>NoCharge games and client-side utilities are provided for general use as described on their pages. They are not a substitute for professional advice or a guarantee of a particular result. Quiet Setup is editorial information; measurements, compatibility, prices, availability, and product details can change. Check the current manufacturer or seller information before making a purchase.</p>
          <p>Quiet Setup may include optional direct Amazon Associates links marked “(paid link).” NoCharge may earn a commission from qualifying purchases. “As an Amazon Associate I earn from qualifying purchases.” No purchase is required to read Quiet Setup or use the site; Amazon is a separate service with its own listings, terms, privacy practices, checkout, and availability.</p>
        </div>
      </section>

      <section className="section-spacing" aria-labelledby="terms-display-ads-title">
        <SectionHeading id="terms-display-ads-title" eyebrow="Third-party advertising" title="Display banners and ad destinations" />
        <div className="prose">
          <p>Some NoCharge pages display banner advertisements served by a third-party advertising network, Adsterra. The banners are separated from gameplay and tool controls, and each one loads only inside a sandboxed frame. NoCharge does not create, review, or endorse the offers or destinations shown in those banners, and no purchase is ever required to play a game or use a tool.</p>
          <p>Adsterra and the advertisers behind each banner are responsible for the content of their ads, for the destinations they lead to, and for the way those destinations handle your information. Selecting an ad opens an external destination that is governed by that third party’s own terms, privacy policy, and availability. Review those terms before you interact with an offer. NoCharge is not a party to any transaction you enter into with an advertiser.</p>
          <p>Automated click-fraud, bot traffic, artificially generated impressions or clicks, and any attempt to bypass or remove the iframe sandbox protections around a banner are prohibited. Do not tamper with advertising code, inject scripts into an ad frame, or use the site in a way that creates invalid ad activity. NoCharge may block access or report abusive traffic to the advertising network.</p>
        </div>
      </section>

      <section className="section-spacing" aria-labelledby="terms-external-title">
        <SectionHeading id="terms-external-title" eyebrow="Separate destinations" title="Experience links" />
        <div className="prose">
          <p><a href="/experiences/">Experiences</a> includes one locally hosted game, Barn Road Chronicles: Act 1, alongside static Android release showcases and product overviews. The local game uses same-origin files, and site-wide banner advertising is kept outside its play area. Its optional itch.io listing and other official destinations open only when selected; YouTube trailers load only after an explicit Play action. Third-party sites and services have their own terms, privacy notices, and availability.</p>
        </div>
      </section>

      <section className="section-spacing" aria-labelledby="terms-apps-title">
        <SectionHeading id="terms-apps-title" eyebrow="Separate app policies" title="Android apps are not covered by these website terms" />
        <div className="prose">
          <p>Google Play listings lead to apps published separately from this website. Where available, the app-specific legal routes at <code>/privacy/{'{app}'}/</code> and <code>/terms/{'{app}'}/</code> are separate from these website terms and apply to the named app only. Review the publisher’s current app listing and policy before installing or using an app.</p>
          <p>These website terms describe the NoCharge V2 site; they do not claim to be the terms of an external store, app publisher, Google Play, itch.io, or YouTube.</p>
        </div>
      </section>
    </>
  );
}

export function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const isPrivacy = kind === 'privacy';
  const title = isPrivacy ? 'Privacy' : 'Terms of use';
  const lead = isPrivacy
    ? 'How the NoCharge V2 website handles browser preferences, game and tool activity, Adsterra display banners, optional Amazon Associates links in Quiet Setup, and other external services.'
    : 'Terms for the NoCharge V2 website, including its browser Arcade, local HTML5 Experience, client-side utilities, Quiet Setup articles with optional Amazon Associates links, static Android release showcases, and third-party display banners.';

  return (
    <div className="page-container destination-page legal-page">
      <PageIntro
        eyebrow={isPrivacy ? 'V2 site privacy' : 'V2 website terms'}
        title={title}
        lead={lead}
        breadcrumb={[{ label: title }]}
        status={false}
      />
      {isPrivacy ? <PrivacyPolicy /> : <TermsOfUse />}
      <p className="legal-scope-note">These pages cover the NoCharge website only. The separate app-specific policies are not site-wide policies.</p>
    </div>
  );
}
