import { isSupportedLocale, stripLocalePrefix } from '../i18n/config';

/**
 * Consent-gated Google Analytics 4 (GA4) integration for NOCHARGE V2.
 * Completely decoupled from disabled AdSense / H5 Games Ads modules.
 */
export type NoChargeEvent =
  | { type: 'printable_print' | 'printable_download'; item_id: string; printable_slug: string; category: string; locale: string }
  | { type: 'game_start'; game_slug: string; mode: string }
  | { type: 'game_level_complete'; game_slug: string; mode: string; level?: number }
  | { type: 'game_complete' | 'game_over'; game_slug: string; mode: string }
  | { type: 'tool_run'; tool_name: string; action?: string }
  | { type: 'experience_engagement'; experience_id: string; action: 'start' | 'complete' }
  | { type: 'guide_engagement'; guide_id: string; action: 'open' | 'complete' }
  | { type: 'studio_sheet_interaction'; sheet_slug: string; action: 'open' | 'first_fill' | 'palette_switch' | 'save' | 'print' | 'export'; palette_id?: string }
  | { type: 'google_play_outbound_click'; experience_id: string }
  | { type: 'shop_outbound_click'; destination: 'square-online'; brand_slug?: string; store_id?: string };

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

function safeEventSlug(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(normalized) ? normalized : null;
}

function safeEventToken(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  return /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/u.test(normalized) ? normalized : null;
}

function safeEventCategory(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().replace(/\s+/gu, ' ');
  return /^[\p{L}\p{N}][\p{L}\p{N} &'-]{0,79}$/u.test(normalized) ? normalized : null;
}

function ga4EventParams(event: NoChargeEvent): Record<string, string | number> | null {
  switch (event.type) {
    case 'printable_print':
    case 'printable_download': {
      const itemId = safeEventSlug(event.item_id);
      const printableSlug = safeEventSlug(event.printable_slug);
      const category = safeEventCategory(event.category);
      const locale = isSupportedLocale(event.locale) ? event.locale : null;
      return itemId && printableSlug && category && locale
        ? { item_id: itemId, printable_slug: printableSlug, category, locale }
        : null;
    }
    case 'game_start':
    case 'game_complete':
    case 'game_over': {
      const gameSlug = safeEventSlug(event.game_slug);
      const mode = safeEventToken(event.mode);
      return gameSlug && mode ? { game_slug: gameSlug, mode } : null;
    }
    case 'game_level_complete': {
      const gameSlug = safeEventSlug(event.game_slug);
      const mode = safeEventToken(event.mode);
      if (!gameSlug || !mode) return null;
      const level = Number.isSafeInteger(event.level) && (event.level ?? 0) > 0 ? event.level : undefined;
      return { game_slug: gameSlug, mode, ...(level ? { level } : {}) };
    }
    case 'tool_run': {
      const toolName = safeEventSlug(event.tool_name);
      if (!toolName) return null;
      const action = event.action === undefined ? null : safeEventToken(event.action);
      if (event.action !== undefined && !action) return null;
      return { tool_name: toolName, ...(action ? { action } : {}) };
    }
    case 'experience_engagement': {
      const experienceId = safeEventSlug(event.experience_id);
      return experienceId && ['start', 'complete'].includes(event.action)
        ? { experience_id: experienceId, action: event.action }
        : null;
    }
    case 'guide_engagement': {
      const guideId = safeEventSlug(event.guide_id);
      return guideId && ['open', 'complete'].includes(event.action)
        ? { guide_id: guideId, action: event.action }
        : null;
    }
    case 'studio_sheet_interaction': {
      const sheetSlug = safeEventSlug(event.sheet_slug);
      const paletteId = event.palette_id === undefined ? null : safeEventSlug(event.palette_id);
      const allowedActions = ['open', 'first_fill', 'palette_switch', 'save', 'print', 'export'];
      return sheetSlug && allowedActions.includes(event.action) && (event.palette_id === undefined || paletteId)
        ? { sheet_slug: sheetSlug, action: event.action, ...(paletteId ? { palette_id: paletteId } : {}) }
        : null;
    }
    case 'google_play_outbound_click': {
      const experienceId = safeEventSlug(event.experience_id);
      return experienceId ? { experience_id: experienceId } : null;
    }
    case 'shop_outbound_click': {
      const brandSlug = event.brand_slug === undefined ? null : safeEventSlug(event.brand_slug);
      const storeId = event.store_id === undefined ? null : safeEventSlug(event.store_id);
      return {
        destination: 'square-online',
        ...(brandSlug ? { brand_slug: brandSlug } : {}),
        ...(storeId ? { store_id: storeId } : {}),
      };
    }
    default:
      return null;
  }
}

const ga4AnalyticsAdapter: AnalyticsAdapter = Object.freeze({
  track(event: NoChargeEvent): void {
    if (typeof window === 'undefined' || !isAnalyticsActive() || typeof window.gtag !== 'function') return;
    const params = ga4EventParams(event);
    if (!params) return;
    try {
      window.gtag('event', event.type, params);
    } catch {
      // Analytics failures must never interrupt a game, tool, or print action.
    }
  },
});

function registerAnalyticsAdapter(): void {
  if (typeof window !== 'undefined') window.__NOCHARGE_ANALYTICS__ = ga4AnalyticsAdapter;
}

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
  registerAnalyticsAdapter();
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
export type DiagnosticEvent = 'game_error' | 'site_error';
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
  if (!['game_error', 'site_error'].includes(event)) return;
  if (diagnosticErrors >= 10) return;
  const { route, gameId } = diagnosticRoute(window.location.pathname);
  if (event === 'game_error' && !gameId) return;
  diagnosticErrors++;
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
  if (typeof window !== 'undefined' && window.__NOCHARGE_ANALYTICS__ === ga4AnalyticsAdapter) {
    delete window.__NOCHARGE_ANALYTICS__;
  }
}

/** Central consent gate; the registered adapter independently checks consent too. */
export function trackNoChargeEvent(event: NoChargeEvent): void {
  if (typeof window === 'undefined' || !isAnalyticsActive()) return;
  registerAnalyticsAdapter();
  window.__NOCHARGE_ANALYTICS__?.track(event);
}

/** Outbound events remain typed and now pass through the consent-gated GA4 adapter. */
export function trackOutboundClick(event: OutboundClickEvent): void {
  trackNoChargeEvent(event);
}
