import { PageIntro, SectionHeading } from '../components/Primitives';

/**
 * This page describes the current V2 configuration: Adsterra display banners
 * and optional Amazon Associates links in Quiet Setup. It does not activate
 * AdSense, H5 Games Ads, or the retired non-Amazon affiliate program.
 */
export function AdvertisingPage() {
  return (
    <div className="page-container destination-page legal-page advertising-page" data-advertising-status="current-v2-adsterra-display">
      <PageIntro
        eyebrow="Current V2 disclosure"
        title="Advertising Disclosure"
        lead="NoCharge serves standard display banners through Adsterra inside sandboxed frames. AdSense and H5 Games Ads stay dormant. Some Quiet Setup articles contain optional Amazon Associates links; the former non-Amazon affiliate program and its links are no longer used."
        breadcrumb={[{ label: 'Advertising Disclosure' }]}
        status={false}
      />

      <section className="section-spacing advertising-policy" aria-labelledby="advertising-display-title">
        <SectionHeading
          id="advertising-display-title"
          eyebrow="Current V2 state"
          title="Display advertising"
        />
        <div className="advertising-policy__body">
          <p>NoCharge serves standard display banners through Adsterra on pages that reserve an advertising space: a 728×90 leaderboard, a 300×250 medium rectangle, and a 320×50 mobile leaderboard. Each banner is placed below or beside the main content so game boards, tool inputs, and primary controls are never covered.</p>
          <p>Every Adsterra banner renders inside an isolated iframe with the sandbox tokens <code>allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox</code>. <code>allow-top-navigation</code> is deliberately omitted, so an ad script cannot redirect or replace this page. Banners are lazy-loaded, carry the <code>no-referrer-when-downgrade</code> referrer policy, and an ad click opens a new tab while leaving <code>nocharge.net</code> intact. NoCharge runs no popunders, social bars, or auto-interstitials.</p>
          <p>Adsterra and its advertising partners may set cookies or use standard non-personal device and browser telemetry under their own privacy policies. The full disclosure and the browser controls for managing cookies are in the <a href="/privacy/">Privacy Policy</a>. AdSense and H5 Games Ads placements and adapters remain dormant: no AdSense publisher ID, Google advertising SDK, or Google ad-network request is active.</p>
        </div>
      </section>

      <section className="section-spacing advertising-policy" aria-labelledby="advertising-retired-title">
        <SectionHeading
          id="advertising-retired-title"
          eyebrow="V2 scope"
          title="Non-Amazon affiliate activity"
        />
        <div className="advertising-policy__body">
          <p>The former non-Amazon affiliate program and its links are no longer used. V2 has no active non-Amazon affiliate links, replacement tracking, or merchant-referral activity.</p>
        </div>
      </section>

      <section className="section-spacing advertising-policy" aria-labelledby="advertising-amazon-title">
        <SectionHeading
          id="advertising-amazon-title"
          eyebrow="Optional paid links"
          title="Amazon Associates in Quiet Setup"
        >
          Some Quiet Setup articles contain optional, direct links to Amazon.com using the Associates tag <code>nochargenet-20</code>. NoCharge may earn a commission from qualifying purchases.
        </SectionHeading>
        <ul className="advertising-policy__list">
          <li>Each article with an Amazon link displays this disclosure before its first paid link:</li>
        </ul>
        <blockquote className="advertising-policy__quote">
          <p>“This article contains Amazon affiliate links. If you make a qualifying purchase through one of these links, NoCharge may earn a commission.”</p>
        </blockquote>
        <ul className="advertising-policy__list">
          <li>Each link-bearing article also includes the statement: “As an Amazon Associate I earn from qualifying purchases.”</li>
          <li>Amazon links are visibly labeled “(paid link)”, open in a new tab, and use <code>rel="sponsored noopener noreferrer"</code>.</li>
          <li>The links are optional. No purchase is needed to use NoCharge, and Quiet Setup articles retain no-purchase alternatives and relevant limitations.</li>
          <li>An Amazon link is followed only if you select it. Amazon then handles its own site, cookies, checkout, and privacy practices. NoCharge does not receive complete order details.</li>
          <li>NoCharge does not imply Amazon sponsorship or endorsement. Paid links are not placed in games, controls, results, or the Experiences section.</li>
        </ul>
      </section>

      <p className="legal-scope-note">This disclosure describes the current V2 implementation. Any new advertising provider, publisher ID, affiliate relationship, or tracking change requires separate review and approval; this page does not activate one.</p>
    </div>
  );
}
