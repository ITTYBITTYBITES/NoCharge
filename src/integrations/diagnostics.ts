import { diagnosticRoute, trackDiagnostic, type DiagnosticCategory } from './analytics';

/** Discard the thrown value entirely: it can contain player input, URLs or save data. */
export function captureDiagnostic(category: DiagnosticCategory): void {
  if (typeof window === 'undefined') return;
  const { gameId } = diagnosticRoute(window.location.pathname);
  trackDiagnostic(gameId ? 'game_error' : 'site_error', category);
}

/** Registration is idempotent and does not suppress the browser's default handling. */
let installed = false;
export function installDiagnostics(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener('error', () => captureDiagnostic('runtime'));
  window.addEventListener('unhandledrejection', () => captureDiagnostic('promise'));
}
