import './coosJointMerch.css';

export function CoosJointMerchArt({ scene }: { scene: 'cafe' | 'collection' }) {
  return <img className="coos-merch-art"
    src={`/images/coosjoint/merch/${scene}-1280.webp`}
    srcSet={`/images/coosjoint/merch/${scene}-640.webp 640w, /images/coosjoint/merch/${scene}-1280.webp 1280w, /images/coosjoint/merch/${scene}-1568.webp 1568w`}
    sizes={scene === 'cafe' ? '(max-width: 800px) 92vw, 600px' : '(max-width: 1100px) 92vw, 1000px'}
    width={1568} height={882} loading="lazy" decoding="async"
    alt={scene === 'cafe' ? 'Illustrated Coo’s Joint café scene with pigeon characters wearing branded clothing beside mugs, a cap and stickers.' : 'Illustrated Coo’s Joint merchandise collection with shirts, sweatshirts, a hoodie, caps, mugs and stickers at a café counter.'} />;
}

/** The external shop is linked only from the shipping notice, never here. */
export function CoosJointMerchLink({ illustrated = false }: { illustrated?: boolean }) {
  return <a className={`experience-showcase__cta coos-merch-cta${illustrated ? ' coos-merch-cta--illustrated' : ''}`} href="/coos-joint-shop/" data-coos-merch-link>
    {illustrated && <CoosJointMerchArt scene="cafe" />}
    <span className="coos-merch-cta__body">
      <span className="experience-showcase__cta-copy">
        <strong>Coo&apos;s Joint merch · US shipping only</strong>
        <span>Hats, tees, mugs, and more. US shipping only.</span>
      </span>
      <span className="experience-showcase__cta-arrow" aria-hidden="true">→</span>
    </span>
  </a>;
}
