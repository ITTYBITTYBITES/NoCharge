import { boundedRoute } from './route-timeout.mjs';

export async function stubGa4Network(context, onGaRequest) {
  await context.route(/^https:\/\/(?:www\.)?googletagmanager\.com\/gtag\/js/i, boundedRoute(async (route) => {
    const url = route.request().url();
    onGaRequest?.(url);
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript; charset=utf-8',
      body: 'window.dataLayer = window.dataLayer || [];',
    });
  }));

  await context.route(/^https:\/\/(?:[^/]+\.)?(?:google-analytics|analytics\.google)\.com\//i, boundedRoute(async (route) => {
    const url = route.request().url();
    onGaRequest?.(url);
    await route.fulfill({ status: 204, body: '' });
  }));
}
