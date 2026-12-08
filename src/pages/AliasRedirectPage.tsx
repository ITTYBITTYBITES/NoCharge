import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { getContentAlias, getContentAliasTarget } from '../content/aliases';

/**
 * Client half of a published-record alias.
 *
 * The prerenderer emits a real document at every alias path with a canonical
 * link and an inline `location.replace` that fires before React mounts. This
 * component covers the remaining route-entry cases (client-side navigation,
 * hydration after the inline script was skipped, and a reload that lands on the
 * alias document) and keeps the page usable when JavaScript cannot run.
 */
export function AliasRedirectPage() {
  const { pathname, search, hash } = useLocation();
  const alias = getContentAlias(pathname);
  const target = alias ? getContentAliasTarget(alias) : null;

  useEffect(() => {
    if (!target) return;
    window.location.replace(`${target}${search}${hash}`);
  }, [target, search, hash]);

  if (!target) return null;

  return (
    <div className="page-container alias-redirect" data-content-alias={pathname} role="status" aria-live="polite">
      <p className="eyebrow">Moved</p>
      <h1>This page has a permanent address.</h1>
      <p>
        The activity you asked for now lives at <code>{target}</code>. Redirecting now; if nothing happens, use the link below.
      </p>
      <p>
        <Link className="button button--primary" to={target} replace>
          Continue to the tool
        </Link>
      </p>
    </div>
  );
}
