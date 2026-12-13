/**
 * Consent-gated Google Analytics 4 (GA4) integration for NOCHARGE V2.
 * Completely decoupled from disabled AdSense / H5 Games Ads modules.
 */
export type NoChargeEvent =
  | { type: 'game_engagement'; action: 'start' | 'complete' | 'pause'; contentId: string }
  | { type: 'tool_usage'; toolId: string; action: 'use' }
  | { type: 'experience_engagement'; experienceId: string; action: 'start' | 'complete' }
  | { type: 'guide_engagement'; guideId: string; action: 'open' | 'complete' }
  | { type: 'google_play_outbound_click'; experienceId: string }
  | { type: 'shop_outbound_click'; destination: 'square-online'; brandSlug?: string; storeId?: string };

export type OutboundClickEvent = Extract<NoChargeEvent, { type: 'google_play_outbound_click' | 'shop_outbound_click' }>;

export interface AnalyticsAdapter {
  track(event: NoChargeEvent): void;
}

export const DEFAULT_GA_MEASUREMENT_ID = 'G-GYQ8TEM6DS';

export function resolveGaMeasurementId(rawId?: string): string {
  const trimmed = rawId?.trim() ?? '';
  // Measurement ids are ASCII (`G-` + A-Z0-9); fold them locale-independently.
  return /^G-[A-Z0-9]+$/iu.test(trimmed) ? trimmed.toLocaleUpperCase('en') : DEFAULT_GA_MEASUREMENT_ID;
}

export const GA_MEASUREMENT_ID = resolveGaMeasurementId(import.meta.env?.VITE_GA_ID);

type GtagFunction = (...args: unknown[]) => void;

declare global {
  interface Window {
    __NOCHARGE_ANALYTICS__?: AnalyticsAdapter;
    dataLayer?: unknown[];
    gtag?: GtagFunction;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

let consentAccepted = false;
let gaInitialized = false;
let gaScriptInjected = false;
let lastTrackedPath: string | null = null;

function removeAnalyticsCookies(): void {
  if (typeof document === 'undefined' || typeof location === 'undefined') return;
  try {
    document.cookie.split(';').forEach((cookie) => {
      const name = cookie.split('=')[0]?.trim();
      if (!name?.startsWith('_ga')) return;
      document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
      document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${location.hostname}; SameSite=Lax`;
    });
  } catch {
    // Ignore cookie clearing errors in restricted contexts.
  }
}

function ensureGaLoaded(measurementId: string = GA_MEASUREMENT_ID): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  window[`ga-disable-${measurementId}`] = false;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }

  if (!gaInitialized) {
    gaInitialized = true;
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      send_page_view: false,
      anonymize_ip: true,
      page_location: window.location.href.split('#')[0],
    });
  } else {
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
    });
  }

  const expectedSrc = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  const existingScript = document.querySelector<HTMLScriptElement>(
    `script[data-nocharge-ga="${measurementId}"], script[src="${expectedSrc}"]`,
  );
  if (!gaScriptInjected && !existingScript) {
    gaScriptInjected = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = expectedSrc;
    script.dataset.nochargeGa = measurementId;
    document.head.appendChild(script);
  }
}

function disableGa(measurementId: string = GA_MEASUREMENT_ID): void {
  lastTrackedPath = null;
  if (typeof window === 'undefined') return;
  window[`ga-disable-${measurementId}`] = true;
  if (gaInitialized) {
    window.gtag?.('consent', 'update', {
      analytics_storage: 'denied',
    });
  }
  removeAnalyticsCookies();
}

export function syncAnalyticsConsent(accepted: boolean, measurementId: string = GA_MEASUREMENT_ID): void {
  consentAccepted = accepted;
  if (accepted) {
    ensureGaLoaded(measurementId);
  } else {
    disableGa(measurementId);
  }
}

export function trackPageView(pagePath: string, pageTitle?: string): void {
  if (typeof window === 'undefined' || !consentAccepted || !gaInitialized) return;
  const normalizedPath = pagePath || '/';
  if (lastTrackedPath === normalizedPath) return;
  lastTrackedPath = normalizedPath;
  window.gtag?.('event', 'page_view', {
    page_path: normalizedPath,
    page_location: window.location.href.split('#')[0],
    page_title: pageTitle ?? document.title,
  });
}

export function isAnalyticsActive(): boolean {
  return consentAccepted && gaInitialized;
}

export function resetAnalyticsStateForTesting(): void {
  consentAccepted = false;
  gaInitialized = false;
  gaScriptInjected = false;
  lastTrackedPath = null;
}

export function trackNoChargeEvent(event: NoChargeEvent): void {
  if (typeof window === 'undefined') return;
  window.__NOCHARGE_ANALYTICS__?.track(event);
}

/** Outbound events stay inactive unless an adapter is explicitly attached. */
export function trackOutboundClick(event: OutboundClickEvent): void {
  trackNoChargeEvent(event);
}
