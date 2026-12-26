import type { ReactNode } from 'react';
import { Link } from 'react-router';
import './studio.css';

/**
 * Standalone Studio shell (docs/studio/architecture.md §2.1).
 *
 * Studio routes render here instead of the main site layout: no main
 * header, footer rail, or site chrome, and no stylesheet imports beyond
 * the scoped Studio sheet. The only outward links are plain navigation
 * to real routes.
 */
export function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <div className="studio-shell" id="top" data-studio-shell="">
      <a className="studio-skip-link" href="#main-content">
        Skip to studio content
      </a>
      <header className="studio-header">
        <div className="studio-header__inner">
          <Link className="studio-brand" to="/studio/">
            NoCharge Studio
          </Link>
          <nav className="studio-nav" aria-label="Studio">
            <Link className="studio-nav__link" to="/studio/color-studio/">
              Color Studio
            </Link>
            <Link className="studio-nav__link" to="/">
              NoCharge home
            </Link>
          </nav>
        </div>
      </header>
      <main id="main-content" className="studio-main" tabIndex={-1}>
        <div className="studio-main__inner">{children}</div>
      </main>
      <footer className="studio-footer">
        <div className="studio-footer__inner">
          <p className="studio-footer__note">
            A quiet desk for coloring in — saves stay on this device.
          </p>
          <ul className="studio-footer__links">
            <li>
              <Link to="/printables/">Printables</Link>
            </li>
            <li>
              <Link to="/about/">About</Link>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
