import { boundedRoute } from './route-timeout.mjs';

/**
 * Stubs every Adsterra delivery request so browser tests never make a live
 * external ad call. The stub records the frame URL and returns a tiny, inert
 * document; it also stubs the creative subframe hosts so a real creative can
 * never load during CI.
 */
export const ADSTERRA_DELIVERY_PATTERN = /^https:\/\/(?:[^/]+\.)?bauval\.org\//i;
export const ADSTERRA_CREATIVE_PATTERN = /^https:\/\/(?:[^/]+\.)?(?:adsterra\.com|highperformanceformat\.com)\//i;

export async function stubAdsterraNetwork(context, onAdsterraRequest) {
  await context.route(ADSTERRA_DELIVERY_PATTERN, boundedRoute(async (route) => {
    const url = route.request().url();
    onAdsterraRequest?.(url);
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript; charset=utf-8',
      body: 'window.__nochargeAdsterraStub = true;',
    });
  }));

  await context.route(ADSTERRA_CREATIVE_PATTERN, boundedRoute(async (route) => {
    const url = route.request().url();
    onAdsterraRequest?.(url);
    const resourceType = route.request().resourceType();
    if (resourceType === 'image' || resourceType === 'media') {
      await route.fulfill({ status: 204, body: '' });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: '<!doctype html><title>Adsterra creative stub</title>',
    });
  }));
}

export function isAdsterraDeliveryUrl(url) {
  return ADSTERRA_DELIVERY_PATTERN.test(url);
}
