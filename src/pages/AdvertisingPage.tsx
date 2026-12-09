import { PageIntro, SectionHeading } from '../components/Primitives';

/**
 * This page describes the current V2 configuration: Adsterra display banners in
 * sandboxed frames. It does not activate AdSense, H5 Games Ads, Amazon Associates,
 * or any affiliate program.
 */
export function AdvertisingPage() {
  return (
    <div className="page-container destination-page legal-page advertising-page" data-advertising-status="current-v2-adsterra-display">
      <PageIntro
        eyebrow="Current V2 disclosure"
        title="Advertising Disclosure"
        lead="NoCharge serves standard display banners through Adsterra inside sandboxed frames. AdSense and H5 Games Ads stay dormant, and NoCharge does not participate in Amazon Associates or any affiliate link program."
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
          title="Affiliate activity"
        />
        <div className="advertising-policy__body">
          <p>NoCharge has no active affiliate links, Amazon Associates participation, replacement tracking, or merchant-referral activity.</p>
        </div>
      </section>

      <p className="legal-scope-note">This disclosure describes the current V2 implementation. Any new advertising provider, publisher ID, affiliate relationship, or tracking change requires separate review and approval; this page does not activate one.</p>
    </div>
  );
}
