import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { deploymentCacheHeaders } from '../infra/cloudflare/cache-policy.mjs';
for (const path of ['/', '/arcade/', '/arcade/index.html', '/experiences/shattered-foil/']) {
  const headers = deploymentCacheHeaders({ 'content-type': 'text/html', 'x-frame-options': 'DENY', 'age': '900' }, path);
  assert.equal(headers.get('cache-control'), 'no-cache, must-revalidate');
  assert.equal(headers.get('cloudflare-cdn-cache-control'), 'no-store');
  assert.equal(headers.get('age'), null);
  assert.equal(headers.get('x-frame-options'), 'DENY');
}
for (const path of ['/assets/index-12345678.js', '/assets/home-AbCd_123.css', '/_astro/page.12345678.js']) {
  assert.match(deploymentCacheHeaders({}, path).get('cache-control'), /immutable/);
  assert.doesNotMatch(deploymentCacheHeaders({ 'content-type': 'text/html' }, path, 404).get('cache-control'), /immutable/);
}
assert.equal(deploymentCacheHeaders({}, '/assets/logo.png').get('cache-control'), null);
const html = await readFile('dist/arcade/index.html', 'utf8');
assert.ok(html.includes('nocharge:asset-recovery-at'), 'early recovery is inlined into built HTML');
assert.ok(!html.includes('__NOCHARGE_DEPLOYMENT_RECOVERY__'));
assert.ok(html.indexOf('nocharge:asset-recovery-at') < html.indexOf('type="module"'));
assert.ok(html.includes('<h1') && html.includes('data-prerendered-path="/arcade/"'));
const source = await readFile('scripts/deployment-recovery-browser.js', 'utf8');
assert.doesNotMatch(source, /localStorage\.(?:get|set|remove)|\.clear\(|serviceWorker\.register/);
console.log('PASS deployment freshness contracts: early inline guard, prerender, HTML revalidation, hashed asset immutability, uncacheable missing assets, unchanged security headers. Edge deployment remains owner-managed.');

const testHookSource = await readFile('src/modules/experiences/initShatteredFoil.js', 'utf8');
assert.match(testHookSource, /import\.meta\.env\.DEV\s*&&\s*\/\[\?&\]sfTest/u, 'sfTest hook requires a Vite development build');
const productionBundles = await Promise.all((await readdir('dist/assets')).filter(file => file.endsWith('.js')).map(file => readFile(`dist/assets/${file}`, 'utf8')));
assert.ok(!productionBundles.some(bundle => bundle.includes('__shatteredFoilTest')), 'production bundles do not include the test-only API');
console.log('PASS Shattered Foil test-hook isolation: sfTest requires DEV and is absent from production bundles.');

// Bounded bundle retention never imports or overwrites old code.
const { mkdtemp, mkdir, writeFile, rm } = await import('node:fs/promises');
const { tmpdir } = await import('node:os');
const { join } = await import('node:path');
const { copyHashedAssets, isSuccessfulMainDeployment } = await import('./retain-release-assets.mjs');
const temp = await mkdtemp(join(tmpdir(), 'nocharge-retention-'));
try {
  await mkdir(join(temp, 'old'));
  await mkdir(join(temp, 'new'));
  await writeFile(join(temp, 'old', 'old-12345678.js'), 'previous');
  await writeFile(join(temp, 'old', 'current-12345678.css'), 'old css');
  await writeFile(join(temp, 'old', 'index.html'), 'must not copy');
  await writeFile(join(temp, 'new', 'current-12345678.css'), 'current css');
  await copyHashedAssets(join(temp, 'old'), join(temp, 'new'));
  assert.equal(await readFile(join(temp, 'new', 'old-12345678.js'), 'utf8'), 'previous');
  assert.equal(await readFile(join(temp, 'new', 'current-12345678.css'), 'utf8'), 'current css');
  await assert.rejects(readFile(join(temp, 'new', 'index.html')));
} finally { await rm(temp, { recursive: true, force: true }); }
console.log('PASS previous-release asset copy: hashed files only, no HTML, current files win.');

const successfulDeploy = [{ name: 'deploy', conclusion: 'success' }];
assert.equal(isSuccessfulMainDeployment({ headBranch: 'main', conclusion: 'success', event: 'push' }, successfulDeploy), true);
assert.equal(isSuccessfulMainDeployment({ headBranch: 'main', conclusion: 'success', event: 'workflow_dispatch' }, successfulDeploy), true);
assert.equal(isSuccessfulMainDeployment({ headBranch: 'main', conclusion: 'success', event: 'schedule' }, successfulDeploy), false);
assert.equal(isSuccessfulMainDeployment({ headBranch: 'main', conclusion: 'success', event: 'workflow_dispatch' }, []), false, 'fast manual runs have no successful deploy job');
assert.equal(isSuccessfulMainDeployment({ headBranch: 'feature', conclusion: 'success', event: 'push' }, successfulDeploy), false);
assert.equal(isSuccessfulMainDeployment({ headBranch: 'main', conclusion: 'failure', event: 'push' }, successfulDeploy), false);
assert.equal(isSuccessfulMainDeployment({ headBranch: 'main', conclusion: 'success', event: 'push' }, [{ name: 'deploy', conclusion: 'skipped' }]), false);
console.log('PASS previous-release selection: successful deploy job on a successful main push/full manual run only.');
