import assert from 'node:assert/strict';

// This checks deployed Cloudflare responses, not Vite or GitHub Pages. The
// Worker is managed outside this repository; this script does not deploy it.
const origin = process.env.EDGE_ORIGIN || 'https://nocharge.net';
const cases = [
  { path: '/tools/word-counter/embed/', embed: true },
  { path: '/tools/contrast-checker/embed/', embed: true },
  { path: '/tools/word-counter/', embed: false },
  { path: '/tools/', embed: false },
  { path: '/guides/', embed: false },
  { path: '/', embed: false },
];
for (const { path, embed } of cases) {
  const response = await fetch(new URL(path, origin), { redirect: 'manual', signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200, `${path} must be a successful direct response`);
  const xfo = response.headers.get('x-frame-options');
  const csp = response.headers.get('content-security-policy') || '';
  if (embed) {
    assert.equal(xfo, null, `${path} must omit X-Frame-Options`);
    // Comma-joined policies are independently enforced; any frame-ancestors
    // directive must be exactly https:, and at least one must be present.
    const policies = csp.split(','); let found = false;
    for (const policy of policies) {
      for (const directive of policy.split(';')) {
        const tokens = directive.trim().split(/\s+/u);
        if (tokens[0].toLowerCase() === 'frame-ancestors') {
          found = true;
          assert.deepEqual(tokens.slice(1), ['https:'], `${path} must permit any HTTPS parent without an allowlist`);
        }
      }
    }
    assert.ok(found, `${path} must enforce frame-ancestors https:`);
  } else assert.equal(xfo?.trim().toUpperCase(), 'DENY', `${path} must retain X-Frame-Options DENY`);
  const permissions = response.headers.get('permissions-policy') || '';
  assert.doesNotMatch(permissions, /(?:^|,)\s*usb\s*=/iu, `${path} must not include a usb Permissions-Policy directive`);
  console.log(`Edge headers verified: ${path}`);
}
