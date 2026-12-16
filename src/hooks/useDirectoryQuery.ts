import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

/** Keep SSR markup query-independent until hydration, then follow router history. */
export function useDirectoryQuery() {
  const location = useLocation();
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const params = new URLSearchParams(ready ? location.search : '');
  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (!value) next.delete(key); else next.set(key, value);
    }
    const search = next.toString();
    navigate({ pathname: location.pathname, search: search ? `?${search}` : '', hash: location.hash }, { preventScrollReset: true });
  };
  return { params, update, ready };
}
