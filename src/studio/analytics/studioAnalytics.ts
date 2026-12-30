/**
 * Privacy-first Studio interaction analytics.
 *
 * Studio is a standalone shell with zero ads and no third-party scripts of
 * its own. It emits only typed, consent-gated events through the main site's
 * registered GA4 adapter (`window.__NOCHARGE_ANALYTICS__`, registered by
 * `syncAnalyticsConsent` in `src/integrations/analytics.ts`). Payloads are
 * limited to non-PII slugs, palette IDs, and the artwork revision.
 *
 * This module has no runtime import of the main-site analytics bundle, so
 * Studio's isolation contract (no external origins, no ad surface) holds.
 */
import type { NoChargeEvent } from '../../integrations/analytics';
import type { StudioMediumId } from '../engine/mediums';

type StudioInteraction = Extract<NoChargeEvent, { type: 'studio_sheet_interaction' }>;
export type StudioInteractionAction = StudioInteraction['action'];

type AnalyticsWindow = Window & {
  __NOCHARGE_ANALYTICS__?: { track(event: NoChargeEvent): void };
};

export function trackStudioInteraction(
  sheetSlug: string,
  action: StudioInteractionAction,
  paletteId?: StudioMediumId,
): void {
  if (typeof window === 'undefined') return;
  const adapter = (window as AnalyticsWindow).__NOCHARGE_ANALYTICS__;
  if (!adapter || typeof adapter.track !== 'function') return;
  try {
    adapter.track({
      type: 'studio_sheet_interaction',
      sheet_slug: sheetSlug,
      action,
      ...(paletteId ? { palette_id: paletteId } : {}),
    });
  } catch {
    // Analytics must never interrupt coloring or export.
  }
}
