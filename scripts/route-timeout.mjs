// Playwright route handlers do not inherit page action timeouts. Bound each
// interception so a stalled fulfill/continue cannot silently hang the suite.
export function boundedRoute(handler, timeoutMs = 15_000) {
  return async (route) => {
    let timer;
    try {
      await Promise.race([
        handler(route),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error(`Route handler timed out after ${timeoutMs}ms: ${route.request().url()}`)), timeoutMs);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  };
}
