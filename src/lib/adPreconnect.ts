/**
 * Connection hints for the ad iframe.
 *
 * The banner itself is a sandboxed iframe created after hydration, so the first
 * creative pays DNS + TLS to the delivery host inside the frame — roughly
 * 100–300 ms on a phone. These tags warm that handshake, and they are emitted
 * only on routes that really render an ad slot: ad-free Experience routes never
 * get them, in the prerendered head or at runtime.
 *
 * The delivery host is imported from the ad integration so there is one source
 * of truth; the two creative hosts are apex `dns-prefetch` hints because the
 * approved creative origins are wildcards and cannot be preconnected exactly.
 */
import { ADSTERRA_DELIVERY_HOST } from '../integrations/advertising';

/** Exact origin that deserves a full preconnect (the delivery script host). */
export const AD_PRECONNECT_ORIGIN = ADSTERRA_DELIVERY_HOST;

/** Apex hosts that serve creatives; browsers resolve the wildcard subdomains. */
export const AD_DNS_PREFETCH_HOSTS: readonly string[] = ['//adsterra.com', '//highperformanceformat.com'];

/** The `<link>` tags a page with an ad slot should carry in its head. */
export function adPreconnectHeadTags(): string {
  return [
    `<link rel="preconnect" href="${AD_PRECONNECT_ORIGIN}" crossorigin />`,
    ...AD_DNS_PREFETCH_HOSTS.map((host) => `<link rel="dns-prefetch" href="${host}" />`),
  ].join('\n    ');
}

const ATTRIBUTE = 'data-ad-preconnect';
let holders = 0;

/**
 * Ensures the hint tags exist in this document. Reference-counted because a page
 * can mount several slots; the layout releases them when the last slot unmounts,
 * so a later ad-free route does not inherit them.
 */
export function acquireAdPreconnect(doc: Document = document): () => void {
  if (holders === 0 && !doc.head.querySelector(`link[${ATTRIBUTE}]`)) {
    for (const [rel, href] of [
      ['preconnect', AD_PRECONNECT_ORIGIN],
      ...AD_DNS_PREFETCH_HOSTS.map((host) => ['dns-prefetch', host.replace(/^\/\//u, 'https://')] as const),
    ] as const) {
      const link = doc.createElement('link');
      link.rel = rel;
      link.href = href;
      if (rel === 'preconnect') link.crossOrigin = 'anonymous';
      link.setAttribute(ATTRIBUTE, '');
      doc.head.appendChild(link);
    }
  }
  holders += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holders = Math.max(0, holders - 1);
    if (holders === 0) doc.head.querySelectorAll(`link[${ATTRIBUTE}]`).forEach((node) => node.remove());
  };
}

/** Test helper: forget the counter between documents. */
export function resetAdPreconnect(): void {
  holders = 0;
}
