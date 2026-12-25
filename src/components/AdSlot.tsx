import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  AD_IFRAME_REFERRER_POLICY,
  AD_IFRAME_SANDBOX,
  AD_SLOT_LAYOUTS,
  buildAdsterraIframeDocument,
  getAdSlotStatus,
  getAdsterraUnit,
  MONETIZATION_CONFIG,
  resolveAdsterraUnit,
} from '../integrations/advertising';
import type { AdSlotId, AdsterraUnitId } from '../integrations/advertising';
import { acquireAdPreconnect } from '../lib/adPreconnect';

export function AdSlot({ slotId }: { slotId: AdSlotId }) {
  const layout = AD_SLOT_LAYOUTS[slotId];
  const status = getAdSlotStatus();
  const isActive = status === 'active';
  const slotRef = useRef<HTMLElement | null>(null);
  const [unitId, setUnitId] = useState<AdsterraUnitId | null>(null);
  const dimensions = {
    '--ad-slot-height-desktop': `${layout.desktopMinHeight}px`,
    '--ad-slot-height-mobile': `${layout.mobileMinHeight}px`,
  } as CSSProperties;

  // Warm the delivery host while this slot is on screen; the tags are removed
  // again when the last slot unmounts, so an ad-free route never inherits them.
  useEffect(() => {
    if (!isActive) return;
    return acquireAdPreconnect();
  }, [isActive]);

  useEffect(() => {
    if (!isActive) return;
    const slot = slotRef.current;
    if (!slot || typeof ResizeObserver === 'undefined') return;
    let measuredUnit: AdsterraUnitId | null = null;
    const measure = () => {
      // Measure the real inner box instead of assuming a gutter: phones drop the
      // horizontal padding so the only mobile unit (320x50) still fits a 360px
      // screen, while desktop keeps its 16px inset. Reading the computed padding
      // keeps one source of truth for both the fit decision and the CSS.
      const styles = getComputedStyle(slot);
      const horizontalPadding = (Number.parseFloat(styles.paddingLeft) || 0)
        + (Number.parseFloat(styles.paddingRight) || 0);
      const available = slot.clientWidth - horizontalPadding;
      // Keep a phone Experience's banner creative stable through rotation.
      // Switching 320px to a leaderboard recreates the iframe and loses the
      // already-loaded ad just when browser chrome is changing dimensions.
      // A short landscape stage needs the same treatment on a fine pointer:
      // a 90px leaderboard plus its label would take a third of the screen
      // above the play buffer, and the rail is only ~100px tall there.
      const compactLandscapeStage = window.matchMedia('(orientation: landscape) and (max-height: 620px)').matches;
      const stablePhoneBanner = slotId === 'experience-detail-after-interaction'
        && (window.matchMedia('(pointer: coarse)').matches || compactLandscapeStage);
      const nextUnit = resolveAdsterraUnit(layout, stablePhoneBanner ? Math.min(available, 320) : available);
      if (nextUnit === measuredUnit) return;
      measuredUnit = nextUnit;
      setUnitId(nextUnit);
    };
    measure();
    // Observe the container, not the window, so a sidebar or column layout
    // selects the largest creative that actually fits without overflow.
    const observer = new ResizeObserver(measure);
    observer.observe(slot);
    return () => observer.disconnect();
  }, [isActive, layout, slotId]);

  const unit = isActive && unitId ? getAdsterraUnit(unitId) : null;
  // The reserved box exists from the server render; until the measured creative
  // arrives it shows a quiet block instead of looking broken. Absolute inside
  // the slot, so it cannot change the reserved height (CLS stays 0.0000).
  const awaitingCreative = isActive && !unit;
  const labelId = `ad-slot-label-${slotId}`;

  return (
    <aside
      ref={slotRef}
      className={`ad-slot ad-slot--${layout.sizeClass} ad-slot--${slotId}`}
      role="group"
      aria-labelledby={labelId}
      data-ad-slot={slotId}
      data-ad-zone={layout.zone}
      data-ad-page-type={layout.pageType}
      data-ad-status={isActive ? 'active' : 'inactive'}
      data-ad-enabled={String(isActive)}
      data-ad-network-requests={String(isActive && MONETIZATION_CONFIG.networkRequestsAllowed)}
      data-ad-provider={isActive ? 'adsterra' : 'none'}
      data-ad-unit={unit?.size}
      data-ad-frame-sandbox={unit ? AD_IFRAME_SANDBOX : undefined}
      data-ad-label="Advertisement"
      data-ad-loading={awaitingCreative ? 'true' : 'false'}
      style={dimensions}
    >
      <span className="ad-slot__label" id={labelId}>Advertisement</span>
      {awaitingCreative && <span className="ad-slot__placeholder" aria-hidden="true" />}
      {unit && (
        <iframe
          key={unit.size}
          className="ad-slot__frame"
          title="Advertisement"
          width={unit.width}
          height={unit.height}
          srcDoc={buildAdsterraIframeDocument(unit)}
          sandbox={AD_IFRAME_SANDBOX}
          referrerPolicy={AD_IFRAME_REFERRER_POLICY}
          loading="lazy"
          scrolling="no"
          data-ad-frame={unit.size}
          data-ad-frame-host={MONETIZATION_CONFIG.adsterra.deliveryHost}
          data-ad-frame-top-navigation="denied"
          /* Never reachable by keyboard: focusing a creative would steal the
             player's arrow/letter keys mid-game (the Hangman window listener
             bug). Mouse users can still click through the frame normally. */
          tabIndex={-1}
        />
      )}
    </aside>
  );
}
