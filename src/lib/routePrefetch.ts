/**
 * Intent prefetch for client-side navigation.
 *
 * The router is a plain `BrowserRouter`, so a `<Link>` press starts the route
 * chunk only at press time. Every content route also pulls the content registry
 * and its catalogs (275–325 kB gzip on printables, arcade and experience
 * details), which is what makes a tap feel slow. This module warms the route the
 * visitor is *about to* open, on pointer/focus intent, without changing routing.
 *
 * Policy:
 * - same-origin, plain navigational links only (no target/download/external);
 * - never the current path, never a hash-only change;
 * - `saveData` or an offline browser never prefetches;
 * - `slow-2g`/`2g`/`3g` skips the heavy `/arcade/*` and `/experiences/*` routes;
 * - at most two loads in flight, one per path, and failures are forgotten so a
 *   transient error can be retried on the next intent.
 */

export interface ConnectionHint {
  saveData: boolean;
  effectiveType: string;
  online: boolean;
}

const SLOW_EFFECTIVE_TYPES = new Set(['slow-2g', '2g', '3g']);
const HEAVY_ROUTE = /^\/(?:arcade|experiences)\//u;

/** Reads the browser's Network Information hints without requiring support. */
export function readConnectionHint(target: Navigator = navigator): ConnectionHint {
  const connection = (target as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  return {
    saveData: Boolean(connection?.saveData),
    effectiveType: connection?.effectiveType ?? '4g',
    online: target.onLine !== false,
  };
}

/** True when the route may be prefetched on this connection. */
export function shouldPrefetchPath(pathname: string, hint: ConnectionHint): boolean {
  if (!hint.online) return false;
  if (hint.saveData) return false;
  if (HEAVY_ROUTE.test(pathname) && SLOW_EFFECTIVE_TYPES.has(hint.effectiveType)) return false;
  return true;
}

/** Collapses `/a/b` and `/a/b/` to the same comparison key. */
export function normalizePrefetchPath(pathname: string): string {
  const path = pathname.split(/[?#]/u, 1)[0] || '/';
  if (path === '/') return '/';
  return `/${path.split('/').filter(Boolean).join('/')}`;
}

/**
 * Resolves the path a link would navigate to, or `null` when the link must not
 * be prefetched. Kept DOM-free apart from the anchor attributes it inspects so
 * the policy can be unit-tested.
 */
export function prefetchTarget(
  anchor: Pick<HTMLAnchorElement, 'getAttribute'>,
  currentHref: string,
  options: { origin: string },
): string | null {
  const href = anchor.getAttribute('href');
  if (!href) return null;
  const raw = href.trim();
  if (!raw || raw.startsWith('#')) return null;
  if (anchor.getAttribute('target') && anchor.getAttribute('target') !== '_self') return null;
  if (anchor.getAttribute('download') !== null) return null;
  const rel = (anchor.getAttribute('rel') ?? '').toLowerCase();
  if (rel.split(/\s+/u).some((token) => token === 'external' || token === 'nofollow')) return null;
  let url: URL;
  try {
    url = new URL(raw, options.origin);
  } catch {
    return null;
  }
  if (url.origin !== new URL(options.origin).origin) return null;
  // Fragment-only navigation inside the current document is not a route load.
  if (url.pathname === '' ) return null;
  const target = normalizePrefetchPath(url.pathname);
  const current = normalizePrefetchPath(currentHref);
  if (target === current) return null;
  // A crumb pointing back up the current branch is navigation the browser can
  // serve from its own cache; warming it would only duplicate work.
  if (current.startsWith(`${target}/`)) return null;
  return target;
}

export interface RoutePrefetchRegistry {
  /** Route id for a path; `notFound` is never prefetched. */
  resolveRouteId: (pathname: string) => string;
  /** Starts (and shares) the module load for one path. Must be idempotent. */
  loadPath: (pathname: string) => Promise<unknown>;
}

let registry: RoutePrefetchRegistry | null = null;

/**
 * App registers its own page loaders here. Keeping the registry injected avoids
 * a SiteLayout → App import cycle while still sharing one module cache.
 */
export function registerRoutePrefetch(next: RoutePrefetchRegistry | null): void {
  registry = next;
}

const INTENT_DELAY_MS = 80;
const MAX_IN_FLIGHT = 2;

/**
 * Attaches the intent listeners once. Returns a cleanup function, so the layout
 * can install and remove it with a single effect.
 */
export function installRoutePrefetch(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !registry) return () => {};
  const owner = registry;
  const started = new Set<string>();
  const timers = new WeakMap<HTMLAnchorElement, number>();
  let inFlight = 0;

  const start = (pathname: string) => {
    if (started.has(pathname) || inFlight >= MAX_IN_FLIGHT) return;
    const routeId = owner.resolveRouteId(pathname);
    if (!routeId || routeId === 'notFound') return;
    started.add(pathname);
    inFlight += 1;
    try {
      void owner.loadPath(pathname).catch(() => {
        // Forget the failure so the next intent on this link can retry.
        started.delete(pathname);
      }).finally(() => {
        inFlight -= 1;
      });
    } catch {
      // A loader that throws synchronously must not poison the budget.
      started.delete(pathname);
      inFlight -= 1;
    }
  };

  const anchorFrom = (event: Event): HTMLAnchorElement | null => {
    const target = event.target;
    if (!(target instanceof Element)) return null;
    const anchor = target.closest('a[href]');
    return anchor instanceof HTMLAnchorElement ? anchor : null;
  };

  const onIntent = (event: Event, immediate: boolean) => {
    if (document.visibilityState === 'hidden') return;
    const anchor = anchorFrom(event);
    if (!anchor) return;
    const pathname = prefetchTarget(anchor, window.location.pathname, { origin: window.location.origin });
    if (!pathname) return;
    if (!shouldPrefetchPath(pathname, readConnectionHint())) return;
    if (immediate) {
      start(pathname);
      return;
    }
    const pending = timers.get(anchor);
    if (pending) window.clearTimeout(pending);
    timers.set(anchor, window.setTimeout(() => {
      timers.delete(anchor);
      start(pathname);
    }, INTENT_DELAY_MS));
  };

  const onLeave = (event: Event) => {
    const anchor = anchorFrom(event);
    if (!anchor) return;
    const pending = timers.get(anchor);
    if (pending) {
      window.clearTimeout(pending);
      timers.delete(anchor);
    }
  };

  const over = (event: Event) => onIntent(event, false);
  const focus = (event: Event) => onIntent(event, true);
  const down = (event: Event) => onIntent(event, true);
  const out = (event: Event) => onLeave(event);

  document.addEventListener('pointerover', over, { capture: true, passive: true });
  document.addEventListener('focusin', focus, { capture: true, passive: true });
  document.addEventListener('pointerdown', down, { capture: true, passive: true });
  document.addEventListener('pointerout', out, { capture: true, passive: true });
  document.addEventListener('focusout', out, { capture: true, passive: true });
  return () => {
    document.removeEventListener('pointerover', over, { capture: true });
    document.removeEventListener('focusin', focus, { capture: true });
    document.removeEventListener('pointerdown', down, { capture: true });
    document.removeEventListener('pointerout', out, { capture: true });
    document.removeEventListener('focusout', out, { capture: true });
  };
}
