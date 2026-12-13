import { ArcadeProgressToast } from '../components/ArcadeProgressToast';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { ConsentBanner } from '../components/ConsentBanner';
import { SiteFooter } from '../components/SiteFooter';
import { SiteHeader } from '../components/SiteHeader';

export function SiteLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const isToolEmbed = /^\/tools\/[^/]+\/embed\/$/u.test(pathname);
  return (
    <div className={`site-shell${isToolEmbed ? ' site-shell--embed' : ''}`} id="top">
      {!isToolEmbed && <SiteHeader />}
      <main id="main-content" className="site-main" tabIndex={-1}>
        {children}
      </main>
      {pathname.startsWith('/arcade/') && <ArcadeProgressToast />}
      {!isToolEmbed && <SiteFooter />}
      {!isToolEmbed && <ConsentBanner />}
    </div>
  );
}
