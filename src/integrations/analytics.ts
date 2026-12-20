import { stripLocalePrefix } from '../i18n/config';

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
const trackedToolEmbedPages = new Set<string>();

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
      page_location: `${window.location.origin}${window.location.pathname}`,
      page_referrer: '',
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
  const normalizedPath = (pagePath || '/').split(/[?#]/, 1)[0] || '/';
  if (lastTrackedPath === normalizedPath) return;
  lastTrackedPath = normalizedPath;
  window.gtag?.('set', { page_location: `${window.location.origin}${normalizedPath}`, page_referrer: '' });
  window.gtag?.('event', 'page_view', {
    page_path: normalizedPath,
    page_location: `${window.location.origin}${normalizedPath}`,
    page_referrer: '',
    page_title: pageTitle ?? document.title,
  });
}

function isToolEmbedContext(): boolean {
  if (typeof window === 'undefined') return false;
  let framed = false;
  try {
    framed = window.self !== window.top;
  } catch {
    // Cross-origin access failures are evidence of a framed document.
    framed = true;
  }
  if (framed) return true;
  try {
    return new URLSearchParams(window.location.search).get('embed') === '1';
  } catch {
    return false;
  }
}

function safeEmbedHost(): string {
  if (typeof document === 'undefined') return 'unknown';
  try {
    const referrer = new URL(document.referrer);
    if (referrer.protocol !== 'http:' && referrer.protocol !== 'https:') return 'unknown';
    const hostname = referrer.hostname.toLowerCase();
    return /^[a-z0-9.-]{1,253}$/u.test(hostname) ? hostname : 'unknown';
  } catch {
    return 'unknown';
  }
}

/** Consent-gated event for actual embedded tool views; emits no layout or DOM. */
export function trackToolEmbedLoad(toolSlug: string): void {
  if (typeof window === 'undefined' || !isAnalyticsActive() || typeof window.gtag !== 'function') return;
  if (!isToolEmbedContext()) return;
  const pagePath = window.location.pathname || '/';
  if (trackedToolEmbedPages.has(pagePath)) return;
  const safeToolSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(toolSlug) ? toolSlug : 'unknown';
  trackedToolEmbedPages.add(pagePath);
  try {
    window.gtag('event', 'tool_embed_load', {
      tool_slug: safeToolSlug,
      embed_host: safeEmbedHost(),
    });
  } catch {
    // Analytics failures must never affect tool use.
  }
}

export function isAnalyticsActive(): boolean {
  return consentAccepted && gaInitialized;
}

/** Only fixed diagnostic fields reach GA; untrusted text, URLs and state are never accepted. */
export type DiagnosticEvent = 'game_start' | 'game_complete' | 'game_error' | 'site_error';
export type DiagnosticCategory = 'runtime' | 'promise' | 'render';
const diagnosticGames = new Set(['pattern-pairs', 'sum-sprint', 'simon', 'lights-out', 'last-token', 'hangman', 'tic-tac-toe', 'four-in-a-row', 'twenty-forty-eight', 'word-loom', 'warehouse-push', 'pipe-connect', 'mancala', 'slitherlink', 'beacon-lattice', 'checkers', 'color-flip', 'dots-and-boxes', 'freecell', 'gomoku', 'klondike', 'memory-match', 'minesweeper', 'mini-sudoku', 'nine-mens-morris', 'nonogram', 'pass-the-picture', 'reversi', 'sudoku-9x9', 'tile-garden', 'word-search', 'word-tile-rush']);
const diagnosticSections = new Set(['arcade', 'tools', 'experiences', 'printables', 'guides', 'articles', 'setup', 'discover', 'search']);
export function diagnosticRoute(pathname: string): { route: string; gameId?: string } {
  const parts = stripLocalePrefix(pathname).basePath.split('/').filter(Boolean);
  if (parts[0] === 'arcade' && parts.length === 2 && diagnosticGames.has(parts[1])) return { route: 'arcade_game', gameId: parts[1] };
  return { route: parts.length === 0 ? 'home' : diagnosticSections.has(parts[0]) ? parts[0] : 'other' };
}
function viewportBucket(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return 'unknown';
  return value < 400 ? 'under_400' : value < 700 ? '400_699' : value < 1000 ? '700_999' : '1000_plus';
}
let diagnosticErrors = 0;
export function trackDiagnostic(event: DiagnosticEvent, category?: DiagnosticCategory): void {
  if (typeof window === 'undefined' || !isAnalyticsActive() || typeof window.gtag !== 'function') return;
  if (!['game_start', 'game_complete', 'game_error', 'site_error'].includes(event)) return;
  if ((event === 'game_error' || event === 'site_error') && diagnosticErrors >= 10) return;
  const { route, gameId } = diagnosticRoute(window.location.pathname);
  if ((event === 'game_start' || event === 'game_complete' || event === 'game_error') && !gameId) return;
  if (event === 'game_error' || event === 'site_error') diagnosticErrors++;
  const safePath = gameId ? `/arcade/${gameId}/` : route === 'home' ? '/' : route === 'other' ? '/' : `/${route}/`;
  const payload: Record<string, string> = {
    route, viewport_width: viewportBucket(window.innerWidth), viewport_height: viewportBucket(window.innerHeight),
    build_id: __NOCHARGE_BUILD_ID__, page_path: safePath, page_location: `${window.location.origin}${safePath}`,
    page_referrer: '', page_title: 'NoCharge',
  };
  if (gameId) payload.game_id = gameId;
  if (category && ['runtime', 'promise', 'render'].includes(category)) payload.error_category = category;
  try { window.gtag('event', event, payload); } catch { /* Diagnostics must never affect play. */ }
}

export function resetAnalyticsStateForTesting(): void {
  consentAccepted = false;
  gaInitialized = false;
  gaScriptInjected = false;
  lastTrackedPath = null;
  trackedToolEmbedPages.clear();
  diagnosticErrors = 0;
}

export function trackNoChargeEvent(event: NoChargeEvent): void {
  if (typeof window === 'undefined') return;
  window.__NOCHARGE_ANALYTICS__?.track(event);
}

/** Outbound events stay inactive unless an adapter is explicitly attached. */
export function trackOutboundClick(event: OutboundClickEvent): void {
  trackNoChargeEvent(event);
}
