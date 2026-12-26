import { DiagnosticErrorBoundary } from './components/DiagnosticErrorBoundary';
import { installDiagnostics } from './integrations/diagnostics';
import { InitialLocaleContext } from './i18n/useT';
import { readStoredLocale, stripLocalePrefix } from './i18n/config';
import { loadLocale } from './i18n/t';
import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App, preloadPageForPath } from './App';
import type { PageComponents } from './App';
import { ThemeProvider } from './theme/ThemeProvider';
import { SeasonalThemeProvider } from './theme/SeasonalThemeProvider';
import { ConsentProvider } from './theme/ConsentProvider';
import './design-system/tokens.css';
import './theme/event-palettes.css';
import './styles.css';
import './editorial.css';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('NoCharge root element was not found.');
const root: HTMLElement = rootElement;

function normalizePath(pathname: string): string {
  const pathOnly = pathname.split(/[?#]/, 1)[0] || '/';
  if (pathOnly === '/') return '/';
  return `/${pathOnly.split('/').filter(Boolean).join('/')}/`;
}

function applicationTree(pageComponents?: PageComponents) {
  return (
    <React.StrictMode>
      <InitialLocaleContext.Provider value={stripLocalePrefix(window.location.pathname).locale}>
        <ThemeProvider>
          <SeasonalThemeProvider>
            <ConsentProvider>
              <BrowserRouter basename={import.meta.env.BASE_URL}>
                <DiagnosticErrorBoundary><App pageComponents={pageComponents} /></DiagnosticErrorBoundary>
              </BrowserRouter>
            </ConsentProvider>
          </SeasonalThemeProvider>
        </ThemeProvider>
      </InitialLocaleContext.Provider>
    </React.StrictMode>
  );
}

// Hydrate only when the static HTML was rendered for this route. A static-host
// 404 or an SPA fallback can serve a different page shell for a deep URL.
const basePath = import.meta.env.BASE_URL.replace(/\/+$/, '');
const path = window.location.pathname;
const appPath = basePath && path.startsWith(`${basePath}/`)
  ? path.slice(basePath.length)
  : basePath && path === basePath
    ? '/'
    : path;
const renderedPath = root.dataset.prerenderedPath;
const hasMatchingPrerender = Boolean(
  renderedPath
  && root.querySelector('.site-shell, .studio-shell')
  && normalizePath(renderedPath) === normalizePath(appPath),
);

async function mountApplication(): Promise<void> {
  const routeLocale = stripLocalePrefix(appPath).locale;
  // Keep the prerender visible until the exact hydration dictionary is ready.
  // Preload a stored preference too, so its layout-effect adoption is atomic.
  await loadLocale(routeLocale);
  const storedLocale = readStoredLocale();
  if (storedLocale && storedLocale !== routeLocale) {
    await loadLocale(storedLocale).catch(() => undefined);
  }
  if (root.querySelector('.site-shell, .studio-shell') && hasMatchingPrerender) {
    // Resolve the initial route chunk before hydration. The static HTML remains
    // visible during this request, and the matching component avoids a lazy
    // Suspense boundary suspending against already-rendered server markup.
    const initialPage = await preloadPageForPath(appPath);
    hydrateRoot(root, applicationTree({ [initialPage.routeId]: initialPage.component }));
    return;
  }
  createRoot(root).render(applicationTree());
}

installDiagnostics();

void mountApplication().catch(error => {
  // Never erase a readable prerender to retry the same missing lazy chunk.
  // The early, inline guard handles stale assets with a bounded fresh request.
  window.dispatchEvent(new CustomEvent('nocharge:bootstrap-error', { detail: error }));
  if (!root.querySelector('.site-shell, .studio-shell')) {
    const message = document.createElement('p');
    message.setAttribute('role', 'alert');
    message.textContent = 'NoCharge could not load this page. Please check your connection and reload.';
    const retry = document.createElement('a');
    retry.href = window.location.href;
    retry.textContent = 'Reload page';
    root.replaceChildren(message, retry);
  }
});
