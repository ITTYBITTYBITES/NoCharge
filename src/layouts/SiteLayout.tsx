import { Suspense, lazy, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { ConsentBanner } from '../components/ConsentBanner';
import { SiteFooter } from '../components/SiteFooter';
import { SiteHeader } from '../components/SiteHeader';
import { installRoutePrefetch } from '../lib/routePrefetch';
import { recordMainContentHeight } from '../lib/routePendingHeight';

/**
 * The progression toast is the only shell-level consumer of the 22 kB Arcade
 * progression module, and it renders on `/arcade/*` alone. Loading it lazily
 * keeps that module off every other page's critical path; the toast is a polite
 * status message, so a deferred mount cannot lose anything.
 */
const ArcadeProgressToast = lazy(() => import('../components/ArcadeProgressToast')
  .then(({ ArcadeProgressToast: Toast }) => ({ default: Toast })));

/**
 * The height hand-off must read the outgoing page before the next route paints,
 * but the effect has no server counterpart (React warns if `useLayoutEffect` is
 * called during static rendering), so the server pass falls back to `useEffect`.
 * It never contributes to markup, so the substitution cannot cause a mismatch.
 */
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function SiteLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const isToolEmbed = /^\/tools\/[^/]+\/embed\/$/u.test(pathname);
  const [clientReady, setClientReady] = useState(false);

  // Intent prefetch warms the route behind a hovered or focused link. It can
  // only run after hydration, which is exactly when a tap would otherwise pay
  // the whole route-chunk cost.
  useEffect(() => installRoutePrefetch(), []);
  useEffect(() => { setClientReady(true); }, []);

  // Hold the committed page height for the quiet pending state, so a suspended
  // route chunk cannot pull the footer up under the header.
  useIsomorphicLayoutEffect(() => {
    const main = document.getElementById('main-content');
    if (main) recordMainContentHeight(main.getBoundingClientRect().height);
  }, [pathname]);

  return (
    <div className={`site-shell${isToolEmbed ? ' site-shell--embed' : ''}`} id="top">
      {!isToolEmbed && <SiteHeader />}
      <main id="main-content" className="site-main" tabIndex={-1}>
        {children}
      </main>
      {clientReady && pathname.startsWith('/arcade/') && (
        <Suspense fallback={null}><ArcadeProgressToast /></Suspense>
      )}
      {!isToolEmbed && <SiteFooter />}
      {!isToolEmbed && <ConsentBanner />}
    </div>
  );
}
