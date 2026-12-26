import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import './studio.css';
import { StudioThemeProvider, useStudioTheme } from './studioTheme';

/**
 * Standalone Studio shell (docs/studio/architecture.md §2.1).
 *
 * Studio routes render here instead of the main site layout: no main
 * header, footer rail, or site chrome, and no stylesheet imports beyond
 * the scoped Studio sheet. The only outward links are plain navigation
 * to real routes.
 *
 * Polish pass: the shell carries the Studio-scoped theme attribute
 * (`data-st-theme`, see studioTheme.tsx) and a Light/Dark toggle in the
 * header. The artwork desk route renders header/footer-free so the
 * workspace can lock to the viewport (`100dvh`, no page scrolling);
 * its own slim top bar carries the same theme toggle.
 */

function StudioThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useStudioTheme();
  const target = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      className={className ?? 'studio-nav__link studio-theme-toggle'}
      onClick={toggleTheme}
      aria-pressed={theme === 'dark'}
      aria-label={`Switch Studio to ${target} theme`}
      title={`Studio theme: ${theme}`}
    >
      {target === 'dark' ? 'Dark' : 'Light'}
    </button>
  );
}

function StudioShellFrame({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { theme } = useStudioTheme();
  const isDesk = pathname.startsWith('/studio/color-studio/art/');

  return (
    <div
      className={isDesk ? 'studio-shell studio-shell--desk' : 'studio-shell'}
      id="top"
      data-studio-shell=""
      data-st-theme={theme}
    >
      <a className="studio-skip-link" href="#main-content">
        Skip to studio content
      </a>
      {isDesk ? null : (
        <header className="studio-header">
          <div className="studio-header__inner">
            <Link className="studio-brand" to="/studio/">
              NoCharge Studio
            </Link>
            <nav className="studio-nav" aria-label="Studio">
              <Link className="studio-nav__link" to="/studio/color-studio/">
                Color Studio
              </Link>
              <StudioThemeToggle />
              <Link className="studio-nav__link" to="/">
                NoCharge home
              </Link>
            </nav>
          </div>
        </header>
      )}
      <main
        id="main-content"
        className={isDesk ? 'studio-main studio-main--desk' : 'studio-main'}
        tabIndex={-1}
      >
        <div
          className={
            isDesk ? 'studio-main__inner studio-main__inner--desk' : 'studio-main__inner'
          }
        >
          {children}
        </div>
      </main>
      {isDesk ? null : (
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
      )}
    </div>
  );
}

export function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <StudioThemeProvider>
      <StudioShellFrame>{children}</StudioShellFrame>
    </StudioThemeProvider>
  );
}
