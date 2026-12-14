/* Classic, dependency-free bootstrap: intentionally not a module or hashed asset. */
(() => {
  const key = 'nocharge:asset-recovery-at';
  const cooldown = 30000;
  let attempted = false;
  const asset = value => {
    try {
      const url = new URL(value, location.href);
      return url.origin === location.origin && /^\/(?:assets|_astro)\/[^/]+[-.][\w-]{8,}\.(?:js|css)$/.test(url.pathname);
    } catch { return false; }
  };
  const moduleFailure = error => /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading (?:CSS )?chunk .+ failed|Unable to preload CSS/i.test(String(error?.message || error || ''));
  function recover() {
    if (attempted) return;
    attempted = true;
    const fresh = new URL(location.href);
    fresh.searchParams.set('__nc_refresh', String(Date.now()));
    const show = () => {
      if (document.getElementById('nocharge-recovery-notice')) return;
      const notice = document.createElement('aside');
      notice.id = 'nocharge-recovery-notice';
      notice.setAttribute('role', 'alert');
      notice.style.cssText = 'position:fixed;inset:auto 12px 12px;z-index:2147483647;padding:16px;background:#fff;color:#17212b;border:2px solid #17212b;border-radius:12px;font:16px/1.5 system-ui;box-shadow:0 2px 12px #0003';
      const text = document.createElement('p');
      text.textContent = 'This page could not finish loading. Your saved progress has not been cleared. Check your connection, then reload the page.';
      const link = document.createElement('a');
      link.href = fresh.href;
      link.textContent = 'Reload page';
      link.style.cssText = 'color:#0645ad;text-decoration:underline;font-weight:bold';
      notice.append(text, link);
      document.body.append(notice);
    };
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show, { once: true });
    // If storage is unavailable, do not risk a reload loop. Never touch localStorage.
    try {
      const last = Number(sessionStorage.getItem(key));
      const now = Date.now();
      if (navigator.onLine === false || (last && now - last < cooldown)) return;
      sessionStorage.setItem(key, String(now));
      if (sessionStorage.getItem(key) !== String(now)) return;
      location.replace(fresh.href);
    } catch { /* Visible static HTML + manual retry remain available. */ }
  }
  addEventListener('vite:preloadError', event => {
    if (!moduleFailure(event.payload)) return;
    event.preventDefault();
    recover();
  });
  addEventListener('error', event => {
    const target = event.target;
    if ((target instanceof HTMLScriptElement && asset(target.src)) ||
        (target instanceof HTMLLinkElement && target.rel === 'stylesheet' && asset(target.href)) || moduleFailure(event.error || event.message)) recover();
  }, true);
  addEventListener('unhandledrejection', event => { if (moduleFailure(event.reason)) recover(); });
  // Bootstrap catches locale/initial-page failures so it can retain prerendered HTML.
  addEventListener('nocharge:bootstrap-error', event => { if (moduleFailure(event.detail)) recover(); });
})();
