// Integrate into the existing owner-managed Worker; not a replacement Worker.
// Apply after fetching origin and after existing CSP/embed/security transforms.
export function deploymentCacheHeaders(input, pathname, status = 200) {
  const headers = new Headers(input);
  const hashed = /^\/(?:assets|_astro)\/[^/]+[-.][\w-]{8,}\.(?:js|css)$/u.test(pathname);
  if (hashed && status === 200) {
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  } else if ((headers.get('Content-Type') || '').includes('text/html') || hashed) {
    // Never cache an HTML error as an immutable missing asset response.
    headers.set('Cache-Control', 'no-cache, must-revalidate');
    headers.set('Cloudflare-CDN-Cache-Control', 'no-store');
    headers.set('CDN-Cache-Control', 'no-store');
    headers.delete('Age');
  }
  return headers;
}
