import { CoosJointMerchArt } from '../components/CoosJointMerchLink';
import { PageIntro } from '../components/Primitives';

/** Informational handoff only: no storefront, redirect, embed or click handler. */
export function CoosJointShopPage() {
  return <article className="page-container destination-page" data-coos-merch-notice>
    <PageIntro eyebrow="A little something from the café" title="Coo's Joint merch · US shipping only" lead="Coo's Joint merch ships to the United States only. Items are made to order by Printful." status={false} />
    <section className="section-spacing" aria-labelledby="coos-merch-before-you-go">
      <h2 id="coos-merch-before-you-go">Before you visit the shop</h2>
      <p>This is a small Coo&apos;s Joint merch test, not the brand&apos;s main store.</p>
      <p>Printful handles checkout, fulfillment, and returns under its store policies. Please review the shipping and returns information there before placing an order.</p>
      <p>The shop opens on Printful in a new tab. US shipping only.</p>
      <figure className="coos-merch-collection">
        <CoosJointMerchArt scene="collection" />
        <figcaption>Coo&apos;s Joint collection artwork. US shipping only. See Printful for product details.</figcaption>
      </figure>
      <p><a className="button button--primary" href="https://coosjoint.printful.me/" target="_blank" rel="noopener noreferrer" data-coos-merch-outbound>Visit the merch shop · US shipping only ↗</a></p>
      <p><a className="button button--secondary" href="/experiences/coosjoint/" data-coos-merch-back>Go back to Coo&apos;s Joint · US shipping only</a></p>
    </section>
  </article>;
}
