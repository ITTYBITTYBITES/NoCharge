import { CoosJointMerchArt } from '../components/CoosJointMerchLink';
import { PageIntro } from '../components/Primitives';
import { coosJointMerch } from '../content/coosJointMerch';

/** Collection landing page; checkout remains a deliberate external handoff. */
export function CoosJointShopPage() {
  return <article className="page-container destination-page coos-merch-page" data-coos-merch-notice>
    <PageIntro eyebrow="A little something from the café" title={coosJointMerch.title} lead="Clothing, mugs and stickers from the world of Coo's Joint. Made to order. US shipping only." status={false} />
    <section className="section-spacing" aria-labelledby="coos-merch-collection-title">
      <h2 id="coos-merch-collection-title">A little café noir, beyond the counter</h2>
      <p>Coo&apos;s Joint pairs late-night coffee with a cast of pigeon characters, quiet humor and an espresso-speakeasy setting. This merch collection carries that world beyond the game and animated shorts, with illustrated characters and coffee-inspired designs for a mug on your desk or a layer for a cooler evening.</p>
      <p>Explore the collection in the shop when you want a closer look at a design. This page introduces the range; product choices and checkout are on the external store.</p>
      <figure className="coos-merch-collection">
        <CoosJointMerchArt scene="collection" />
        <figcaption>Coo&apos;s Joint collection artwork. US shipping only. Check the shop for individual product details.</figcaption>
      </figure>
    </section>
    <section className="section-spacing" aria-labelledby="coos-merch-range">
      <h2 id="coos-merch-range">Clothing, coffee mugs and small finishing touches</h2>
      <p>Hats and tees offer a way to wear the café&apos;s character artwork and coffee motifs. Crewnecks and hoodies bring the collection into a warmer layer. Check the shop&apos;s sizing and garment details rather than using the illustration as a fit or fabric reference.</p>
      <p>Mugs bring the coffee-counter theme to a desk or kitchen, while stickers offer a smaller way to enjoy the artwork. Read each item&apos;s specifications and care information in the shop before choosing it. Designs and options may differ between products.</p>
      <p>The collection scene is supporting artwork, not a catalog of every available variation. The shop has the item-specific images, options and ordering details.</p>
    </section>
    <section className="section-spacing" aria-labelledby="coos-merch-before-you-go">
      <h2 id="coos-merch-before-you-go">Before you visit the shop · US shipping only</h2>
      <p>Orders ship to the United States only. Items are made to order, so review the product details, sizing, shipping estimates and returns policy before completing checkout.</p>
      <p>The shop opens in a new tab. You can keep this page open while browsing. US shipping only.</p>
      <p><a className="button button--primary" href="https://coosjoint.printful.me/" target="_blank" rel="noopener noreferrer" data-coos-merch-outbound>Visit the merch shop · US shipping only ↗</a></p>
    </section>
    <section className="section-spacing" aria-labelledby="coos-merch-faq">
      <h2 id="coos-merch-faq">Collection questions</h2>
      {coosJointMerch.faq.map(item => <div key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></div>)}
    </section>
    <section className="section-spacing" aria-labelledby="coos-merch-world">
      <h2 id="coos-merch-world">Find your way back to the café</h2>
      <p>The Coo&apos;s Joint experience page introduces Coffee Idle, its Android release and the separate browser prototype, with the official trailer and a link to the animated theater. Return there to explore the world behind the collection.</p>
      <p><a className="button button--secondary" href="/experiences/coosjoint/" data-coos-merch-back>Go back to Coo&apos;s Joint · US shipping only</a></p>
    </section>
  </article>;
}
