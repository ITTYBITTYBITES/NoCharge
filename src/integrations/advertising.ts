/**
 * Central monetization policy for NOCHARGE V2.
 *
 * Adsterra standard display banners (`728×90`, `468×60`, `300×250`, `320×50`) are the only
 * active display network. Each banner is rendered inside an isolated, strictly
 * sandboxed `<iframe>` so a creative can never navigate, replace, or hijack the
 * top-level document (notably on iOS Safari). This module never writes an
 * `atOptions` object or an Adsterra script tag into the host document: only the
 * frame's `srcdoc` document contains them.
 *
 * AdSense and H5 Games Ads remain inactive regardless of environment flags.
 */

export interface MonetizationEnvironment {
  VITE_ADSENSE_CLIENT_ID?: string;
  VITE_ADS_ENABLED?: string;
  VITE_H5_ADS_ENABLED?: string;
}

export type AdsterraUnitId = 'leaderboard-728x90' | 'rectangle-300x250' | 'mobile-leaderboard-320x50' | 'banner-468x60';
export type AdsterraUnitSize = '728x90' | '300x250' | '320x50' | '468x60';

export interface AdsterraUnit {
  readonly provider: 'adsterra';
  readonly size: AdsterraUnitSize;
  readonly width: number;
  readonly height: number;
  /** Adsterra unit key exactly as issued by the network. */
  readonly key: string;
  /** Delivery script; it is only ever referenced from an isolated frame. */
  readonly scriptUrl: string;
  readonly label: string;
}

/** Adsterra delivery host for every approved display unit. */
export const ADSTERRA_DELIVERY_HOST = 'https://bauval.org';

/**
 * Creative hosts that Adsterra banner subframes and assets may contact. They are
 * documented for the edge CSP and are never allow-listed for top-level loads.
 */
export const ADSTERRA_CREATIVE_HOSTS = Object.freeze([
  'https://*.adsterra.com',
  'https://*.highperformanceformat.com',
]);

/**
 * The one approved frame sandbox. `allow-top-navigation` and
 * `allow-top-navigation-by-user-activation` are deliberately absent so no ad
 * script can redirect `window.top.location` or open a hijacked iOS Safari tab.
 * An ad click opens a new tab/window and leaves nocharge.net intact.
 */
export const AD_IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox';

export const AD_IFRAME_REFERRER_POLICY = 'no-referrer-when-downgrade';

const ADSTERRA_KEY_PATTERN = /^[a-f0-9]{32}$/u;

function createAdsterraUnit(
  size: AdsterraUnitSize,
  width: number,
  height: number,
  key: string,
  label: string,
): AdsterraUnit {
  if (!ADSTERRA_KEY_PATTERN.test(key)) {
    throw new Error(`Refusing to register a malformed Adsterra unit key for ${size}.`);
  }
  return Object.freeze({
    provider: 'adsterra' as const,
    size,
    width,
    height,
    key,
    scriptUrl: `${ADSTERRA_DELIVERY_HOST}/22/${key}`,
    label,
  });
}

/** The four approved Adsterra display units. Nothing else may be rendered. */
export const ADSTERRA_UNITS = Object.freeze({
  'leaderboard-728x90': createAdsterraUnit('728x90', 728, 90, 'a199226578c2c0b962341e6036074857', '728×90 leaderboard'),
  'rectangle-300x250': createAdsterraUnit('300x250', 300, 250, 'bbf27229842bc99d26b859e45478df34', '300×250 medium rectangle'),
  'mobile-leaderboard-320x50': createAdsterraUnit('320x50', 320, 50, '40e152263863504f784358cd6dba0c2b', '320×50 mobile leaderboard'),
  // 468×60 fills the 599–747px container band (large-phone landscape, small
  // tablet portrait) where a 728px leaderboard does not fit and a 320px
  // creative would sit undersized in the middle of the stage footer.
  'banner-468x60': createAdsterraUnit('468x60', 468, 60, '05341facdbdd1fd01334371a4430eb5b', '468×60 banner'),
}) satisfies Record<AdsterraUnitId, AdsterraUnit>;

export function getAdsterraUnit(unitId: AdsterraUnitId): AdsterraUnit {
  return ADSTERRA_UNITS[unitId];
}

/**
 * The exact `atOptions` object required by Adsterra's iframe delivery format.
 * It is written as a literal so the framed document matches the network's
 * documented snippet character for character.
 */
export function buildAdsterraAtOptionsScript(unit: AdsterraUnit): string {
  return `atOptions = { 'key' : '${unit.key}', 'format' : 'iframe', 'height' : ${unit.height}, 'width' : ${unit.width}, 'params' : {} };`;
}

/**
 * Builds the complete document for one sandboxed banner. The frame is sized to
 * the creative, cannot scroll, and loads the delivery script with
 * `data-cfasync="false"` exactly once. Keep the vendor snippet parser-ordered
 * inside this fixed-size, lazy-loaded iframe: async/defer can break vendors
 * that use document.write. No delivery script is inserted into the host page.
 */
export function buildAdsterraIframeDocument(unit: AdsterraUnit): string {
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8" />',
    `<meta name="viewport" content="width=${unit.width}, initial-scale=1" />`,
    '<style>',
    `html,body{margin:0;padding:0;width:${unit.width}px;height:${unit.height}px;overflow:hidden;background:transparent;}`,
    'iframe{display:block;border:0;max-width:100%;}',
    'img{max-width:100%;}',
    '</style>',
    '</head>',
    '<body>',
    `<script type="text/javascript">${buildAdsterraAtOptionsScript(unit)}</script>`,
    `<script type="text/javascript" data-cfasync="false" src="${unit.scriptUrl}"></script>`,
    '</body>',
    '</html>',
  ].join('');
}

export interface MonetizationConfig {
  /** Display banners are served through Adsterra. */
  enabled: boolean;
  /** Adsterra is the only provider allowed to make third-party requests. */
  networkRequestsAllowed: boolean;
  adsense: Readonly<{
    enabled: false;
    requestedEnabled: boolean;
    publisherIdValid: boolean;
  }>;
  h5GamesAds: Readonly<{
    enabled: false;
    requestedEnabled: boolean;
  }>;
  adsterra: Readonly<{
    enabled: boolean;
    provider: 'adsterra';
    deliveryHost: string;
    creativeHosts: readonly string[];
    frameSandbox: string;
    units: typeof ADSTERRA_UNITS;
  }>;
}

function envFlag(value: string | undefined): boolean {
  // Build/deploy environment flags are ASCII tokens; pin the fold so a
  // Turkish-dotless-i host locale cannot misread VITE_ADS_ENABLED.
  return value?.trim().toLocaleLowerCase('en') === 'true';
}

/**
 * Reads future-intent variables for the retired networks but always keeps
 * AdSense and H5 Games Ads locked off. Adsterra display is the approved
 * provider, and its units are fixed in this module rather than in the
 * environment so a deployment cannot swap in an unreviewed key.
 */
export function createMonetizationConfig(environment: MonetizationEnvironment): MonetizationConfig {
  const publisherId = environment.VITE_ADSENSE_CLIENT_ID?.trim() ?? '';
  const publisherIdValid = /^ca-pub-\d{16}$/u.test(publisherId);
  return Object.freeze({
    enabled: true,
    networkRequestsAllowed: true,
    adsense: Object.freeze({
      enabled: false as const,
      requestedEnabled: envFlag(environment.VITE_ADS_ENABLED),
      publisherIdValid,
    }),
    h5GamesAds: Object.freeze({
      enabled: false as const,
      requestedEnabled: envFlag(environment.VITE_H5_ADS_ENABLED),
    }),
    adsterra: Object.freeze({
      enabled: true,
      provider: 'adsterra' as const,
      deliveryHost: ADSTERRA_DELIVERY_HOST,
      creativeHosts: ADSTERRA_CREATIVE_HOSTS,
      frameSandbox: AD_IFRAME_SANDBOX,
      units: ADSTERRA_UNITS,
    }),
  });
}

export const MONETIZATION_CONFIG = createMonetizationConfig(import.meta.env);

export type AdPageType =
  | 'home'
  | 'arcade-hub'
  | 'experiences-hub'
  | 'tools-hub'
  | 'guides-hub'
  | 'articles-hub'
  | 'setup-hub'
  | 'printables-hub'
  | 'printables-category'
  | 'printables-detail'
  | 'discover'
  | 'arcade-detail'
  | 'experience-detail'
  | 'tools-detail'
  | 'guides-detail'
  | 'articles-detail'
  | 'setup-detail';

export type AdSlotZone =
  | 'page-footer'
  | 'directory-top'
  | 'directory-footer'
  | 'gameplay-stage-footer'
  | 'experience-after-interaction'
  | 'post-documentation-footer'
  | 'mid-editorial'
  | 'below-printable-sheet'
  | 'related-footer';

export interface AdSlotLayout {
  pageType: AdPageType;
  zone: AdSlotZone;
  sizeClass: 'compact' | 'editorial' | 'game-companion';
  /** Unit rendered when the container is at least 728px wide. */
  wideUnit: AdsterraUnitId;
  /** Unit rendered when the wide unit does not fit the measured container. */
  mediumUnit: AdsterraUnitId;
  /**
   * Optional third tier for slots that span three useful widths. Evaluated last,
   * after `mediumUnit`, and only when it is declared.
   */
  narrowUnit?: AdsterraUnitId;
  /** Reserved height so the banner never shifts the surrounding content. */
  desktopMinHeight: number;
  mobileMinHeight: number;
}

/** Label line, padding, and gap reserved around the measured creative. */
const AD_LABEL_ALLOWANCE_PX = 46;

function reservedHeightPx(unitId: AdsterraUnitId): number {
  return ADSTERRA_UNITS[unitId].height + AD_LABEL_ALLOWANCE_PX;
}

/**
 * Reserve every eligible creative before measurement, not just the unit at a
 * single QA viewport. Narrow columns can select a tall rectangle on desktop.
 * Keep the desktop target argument for the existing placement configuration.
 */
function adSlotLayout(
  pageType: AdPageType,
  zone: AdSlotZone,
  sizeClass: AdSlotLayout['sizeClass'],
  wideUnit: AdsterraUnitId,
  mediumUnit: AdsterraUnitId,
  desktopUnit: AdsterraUnitId = wideUnit,
  narrowUnit?: AdsterraUnitId,
): AdSlotLayout {
  return Object.freeze({
    pageType,
    zone,
    sizeClass,
    wideUnit,
    mediumUnit,
    ...(narrowUnit ? { narrowUnit } : {}),
    desktopMinHeight: Math.max(...[wideUnit, mediumUnit, desktopUnit, ...(narrowUnit ? [narrowUnit] : [])].map(reservedHeightPx)),
    // Reserve for the tallest unit the narrow breakpoints can still select, so
    // a 468x60-to-320x50 swap never collapses the reserved space underneath.
    mobileMinHeight: Math.max(...[mediumUnit, ...(narrowUnit ? [narrowUnit] : [])].map(reservedHeightPx)),
  });
}

/**
 * Reserved dimensions and banner units for every approved placement.
 * QA covers desktop at 1440px and phones at 360px/412px. Editorial slots use
 * the medium rectangle once the 728px leaderboard no longer fits.
 */
export const AD_SLOT_LAYOUTS = {
  'home-footer': adSlotLayout('home', 'page-footer', 'compact', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'arcade-hub-footer': adSlotLayout('arcade-hub', 'directory-footer', 'compact', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'experiences-hub-footer': adSlotLayout('experiences-hub', 'directory-footer', 'compact', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'tools-hub-top': adSlotLayout('tools-hub', 'directory-top', 'compact', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'articles-hub-top': adSlotLayout('articles-hub', 'directory-top', 'compact', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  // Quiet Setup is a reference library: one directory banner on the hub and one
  // in-content banner per guide, sharing the article ladder so a phone still
  // reserves a single compact creative.
  'setup-hub-top': adSlotLayout('setup-hub', 'directory-top', 'compact', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'setup-detail-inline': adSlotLayout('setup-detail', 'mid-editorial', 'compact', 'leaderboard-728x90', 'banner-468x60', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'printables-hub-top': adSlotLayout('printables-hub', 'directory-top', 'compact', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'guides-hub-top': adSlotLayout('guides-hub', 'directory-top', 'compact', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'guides-hub-footer': adSlotLayout('guides-hub', 'directory-footer', 'compact', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'discover-footer': adSlotLayout('discover', 'directory-footer', 'compact', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  // Directly below the playable stage and above the guide. Width tiers:
  // >= 728 leaderboard, >= 468 banner, >= 320 mobile leaderboard, else empty
  // (reserved, never cropped) — which is the <= 360px phone case.
  'arcade-gameplay-leaderboard': adSlotLayout('arcade-detail', 'gameplay-stage-footer', 'game-companion', 'leaderboard-728x90', 'banner-468x60', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'experience-detail-after-interaction': adSlotLayout('experience-detail', 'experience-after-interaction', 'game-companion', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'tools-detail-mid-documentation': adSlotLayout('tools-detail', 'mid-editorial', 'compact', 'leaderboard-728x90', 'banner-468x60', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'tools-detail-post-documentation': adSlotLayout('tools-detail', 'post-documentation-footer', 'editorial', 'leaderboard-728x90', 'rectangle-300x250', 'rectangle-300x250'),
  'guides-detail-mid-editorial': adSlotLayout('guides-detail', 'mid-editorial', 'editorial', 'leaderboard-728x90', 'rectangle-300x250', 'rectangle-300x250'),
  'guides-detail-late-editorial': adSlotLayout('guides-detail', 'mid-editorial', 'editorial', 'leaderboard-728x90', 'rectangle-300x250', 'rectangle-300x250'),
  'guides-detail-footer': adSlotLayout('guides-detail', 'page-footer', 'compact', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  // Article pages are long-form reading. The inline unit is the compact
  // 728→468→320 ladder so a phone still gets one creative and the reading
  // column never reserves a 300x250 block.
  'articles-detail-inline': adSlotLayout('articles-detail', 'mid-editorial', 'compact', 'leaderboard-728x90', 'banner-468x60', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'articles-detail-late-inline': adSlotLayout('articles-detail', 'mid-editorial', 'compact', 'leaderboard-728x90', 'banner-468x60', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'printables-hub-footer': adSlotLayout('printables-hub', 'directory-footer', 'compact', 'leaderboard-728x90', 'banner-468x60', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'printables-category-footer': adSlotLayout('printables-category', 'directory-footer', 'compact', 'leaderboard-728x90', 'banner-468x60', 'leaderboard-728x90', 'mobile-leaderboard-320x50'),
  'printables-detail-related-footer': adSlotLayout('printables-detail', 'related-footer', 'editorial', 'leaderboard-728x90', 'rectangle-300x250', 'rectangle-300x250'),
  'printables-detail-below-sheet': adSlotLayout('printables-detail', 'below-printable-sheet', 'editorial', 'leaderboard-728x90', 'rectangle-300x250', 'rectangle-300x250'),
} as const satisfies Record<string, AdSlotLayout>;

export type AdSlotId = keyof typeof AD_SLOT_LAYOUTS;
export type AdSlotStatus = 'active' | 'inactive';

export function getAdSlotStatus(config: MonetizationConfig = MONETIZATION_CONFIG): AdSlotStatus {
  return config.enabled
    && config.networkRequestsAllowed
    && config.adsterra.enabled
    ? 'active'
    : 'inactive';
}

/**
 * Chooses the largest approved unit that fits the measured container. Returning
 * `null` keeps a too-narrow container empty rather than cropping a creative or
 * forcing horizontal overflow.
 */
export function resolveAdsterraUnit(layout: AdSlotLayout, containerWidth: number): AdsterraUnitId | null {
  const candidates: AdsterraUnitId[] = layout.narrowUnit
    ? [layout.wideUnit, layout.mediumUnit, layout.narrowUnit]
    : [layout.wideUnit, layout.mediumUnit];
  for (const unitId of candidates) {
    const unit = ADSTERRA_UNITS[unitId];
    if (containerWidth >= unit.width) return unitId;
  }
  return null;
}

export interface GameAdEligibility {
  contentId: string;
  contentType: 'game' | 'tool' | 'guide' | 'experience' | 'shop';
  published: boolean;
  h5AdsEligible: boolean;
}

export type H5GameBreakType = 'preroll' | 'next' | 'reward';

export interface H5GameAdBreakResult {
  status: 'inactive';
  type: H5GameBreakType;
}

export interface H5GameAdCallbacks {
  /** Pause gameplay and mute audio synchronously immediately before an actual ad. */
  onBeforeAd?: () => void;
  /** Restore the previous pause/audio state after an actual ad ends. */
  onAfterAd?: () => void;
  /** A dismissed rewarded ad must not grant the game reward. */
  onAdDismissed?: () => void;
  /** Called only when a rewarded view has completed. */
  onAdViewed?: () => void;
  /** Always advance a preroll caller; it also runs when this adapter is inactive. */
  onBreakDone?: (result: H5GameAdBreakResult) => void;
}

export interface H5GameAdBreakRequest extends H5GameAdCallbacks {
  type: H5GameBreakType;
  name?: string;
}

export interface H5GamesAdsAdapter {
  init(context: GameAdEligibility): Promise<{ status: 'inactive' }>;
  requestBreak(request: H5GameAdBreakRequest): Promise<H5GameAdBreakResult>;
  /** Provider lifecycle entry points; all are inert while H5 ads stay disabled. */
  onBeforeAd(): void;
  onAfterAd(): void;
  onAdDismissed(): void;
}

export const H5_GAMES_ADS_ENABLED = MONETIZATION_CONFIG.enabled
  && MONETIZATION_CONFIG.networkRequestsAllowed
  && MONETIZATION_CONFIG.h5GamesAds.enabled;

export function canInitializeH5GamesAds(context: GameAdEligibility): boolean {
  return H5_GAMES_ADS_ENABLED
    && MONETIZATION_CONFIG.networkRequestsAllowed
    && context.contentType === 'game'
    && context.published
    && context.h5AdsEligible;
}

/**
 * Dormant, typed H5 lifecycle seam. The inactive adapter never pauses or mutes
 * a game and never requests a break; it resolves immediately so the game can
 * continue. Adsterra display banners do not use this seam.
 */
export const h5GamesAdsAdapter: H5GamesAdsAdapter = Object.freeze({
  init(_context: GameAdEligibility): Promise<{ status: 'inactive' }> {
    return Promise.resolve({ status: 'inactive' });
  },
  requestBreak(request: H5GameAdBreakRequest): Promise<H5GameAdBreakResult> {
    const result: H5GameAdBreakResult = { status: 'inactive', type: request.type };
    return Promise.resolve().then(() => {
      request.onBreakDone?.(result);
      return result;
    });
  },
  onBeforeAd() {
    // No ad is running, so gameplay must never be paused or muted here.
  },
  onAfterAd() {
    // No ad is running, so there is no game state to restore here.
  },
  onAdDismissed() {
    // No rewarded ad is running, so a dismissal cannot grant game progress.
  },
});

/** Backwards-compatible named entry point; this remains a safe inactive no-op. */
export function initializeH5GamesAds(context: GameAdEligibility): Promise<{ status: 'inactive' }> {
  return h5GamesAdsAdapter.init(context);
}

/** Development-only simulation; never loads a network provider or represents a real ad. */
export const previewRewardAdapter: Pick<H5GamesAdsAdapter, 'requestBreak'> = {
  async requestBreak(request) {
    if (!import.meta.env.DEV || request.type !== 'reward') return { status: 'inactive', type: request.type };
    request.onBeforeAd?.();
    try {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 600));
      request.onAdViewed?.();
    } finally {
      request.onAfterAd?.();
    }
    return { status: 'inactive', type: request.type };
  },
};
