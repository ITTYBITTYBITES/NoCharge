/**
 * Shared request-noise filter for the browser suites.
 *
 * `src/lib/routePrefetch.ts` starts a same-origin route chunk on pointer/focus
 * intent. When the visitor (or a Playwright matrix that walks route after route)
 * navigates before that chunk finishes, Chromium cancels it and reports
 * `net::ERR_ABORTED`. That is the expected outcome of speculative loading, not a
 * broken asset: a genuinely missing or blocked chunk fails with a status >= 400,
 * which the suites' response listeners still catch, and any other error text is
 * still reported.
 */

/** True only for a cancelled same-origin `/assets/*.js` fetch. */
export function isSpeculativePrefetchAbort(request, origin) {
  if (request.failure()?.errorText !== 'net::ERR_ABORTED') return false;
  if (request.resourceType() !== 'script') return false;
  let url;
  try {
    url = new URL(request.url());
  } catch {
    return false;
  }
  return url.origin === new URL(origin).origin && url.pathname.startsWith('/assets/') && url.pathname.endsWith('.js');
}
