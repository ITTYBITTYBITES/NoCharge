import { runInNewContext } from 'node:vm';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { verificationGroups, verificationMode } from './verification-groups.mjs';
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
function expand(command, seen = []) {
  return command.split(/\s*&&\s*/u).flatMap(part => {
    const match = part.match(/^npm run ([a-z0-9:-]+)$/u);
    if (!match) return [part];
    assert.ok(!seen.includes(match[1]), 'npm script graph has no cycle');
    assert.ok(pkg.scripts[match[1]], `script exists: ${match[1]}`);
    return expand(pkg.scripts[match[1]], [...seen, match[1]]);
  });
}
const original = [
  'node scripts/ci-contract-test.mjs', 'npm run build', 'npm run test:calendar', 'npm run test:ambient-mixer',
  'npm run test:vertical-slice', 'npm run test:analytics', 'npm run test:ambient-mixer-browser',
  'node scripts/smoke-test.mjs', 'npm run test:content', 'npm run test:assets',
  'npm run test:assets-browser', 'npm run test:content-browser', 'npm run test:edge-headers', 'npm run test:playwright', 'npm run test:arcade-preview-browser',
  'npm run test:footer-social-browser',
];
const full = Object.entries(verificationGroups).filter(([name]) => name !== 'smoke').flatMap(([, commands]) => commands);
const movedToSmoke = [
  'node scripts/playwright-experience-banner-rotation-test.mjs',
  'node scripts/playwright-experience-immersive-test.mjs',
  'node scripts/playwright-experience-rotation-test.mjs',
  'node scripts/playwright-shattered-foil-autocomplete-test.mjs',
];
assert.deepEqual(
  full.flatMap(command => expand(command)).sort(),
  original.flatMap(command => expand(command)).filter(command => !movedToSmoke.includes(command)).sort(),
  'parallel full groups retain all release checks except immersive checks moved to smoke',
);
assert.ok(verificationGroups.smoke.includes('npm run test:immersive-browser'), 'immersive browser coverage remains in smoke');
assert.ok(!verificationGroups.core.includes('npm run test:immersive-browser'), 'immersive browser suite is not duplicated in core');
assert.deepEqual(verificationGroups.smoke.flatMap(command => expand(command)).filter(command => movedToSmoke.includes(command)).sort(), movedToSmoke, 'smoke runs the complete immersive suite');
assert.match((await readFile('.github/workflows/deploy.yml', 'utf8')), /  smoke:\n    needs: prepare\n    if: needs\.prepare\.outputs\.mode != 'deploy'/u, 'fast and full verification modes run smoke');
assert.match((await readFile('.github/workflows/deploy.yml', 'utf8')), /  browser:\n    needs: prepare\n    if: needs\.prepare\.outputs\.mode == 'full'/u, 'full verification runs core separately from smoke');
assert.equal(verificationMode('pull_request', { pull_request: { draft: true } }), 'fast');
assert.equal(verificationMode('pull_request', { pull_request: { draft: false } }), 'full');
assert.equal(verificationMode('pull_request', {}), 'full', 'missing metadata fails toward full coverage');
assert.equal(verificationMode('workflow_dispatch', { inputs: { verification: 'fast' } }), 'fast');
assert.equal(verificationMode('workflow_dispatch', { inputs: { verification: 'full' } }), 'full');
assert.equal(verificationMode('workflow_dispatch', { inputs: { verification: 'unexpected' } }), 'full');
assert.equal(verificationMode('schedule'), 'full');
assert.equal(verificationMode('push'), 'full');
// Exercise the exact existing batch boundaries, including uneven inventories.
for (const total of [6, 7, 669, 672, 701]) {
  const indices = Array.from({ length: total }, (_, index) => index);
  const shards = Array.from({ length: 6 }, (_, index) => indices.slice(Math.floor(index * total / 6), Math.floor((index + 1) * total / 6)));
  assert.deepEqual(shards.flat(), indices, 'six route shards cover the full inventory once, without gaps or overlaps');
}
const workflow = await readFile('.github/workflows/deploy.yml', 'utf8');
assert.ok(workflow.includes('ready_for_review') && workflow.includes('converted_to_draft'));
assert.ok(workflow.includes('HOLIDAY_ROUTE_BATCH: ${{ matrix.shard }}/6'));
assert.ok(workflow.includes('shard: [1, 2, 3, 4, 5, 6]'));
assert.ok(workflow.includes('needs: [prepare, smoke, browser, seasonal, edge]'));
assert.ok(workflow.includes('if: always()'), 'aggregation cannot silently skip a failed dependency');
assert.match(workflow, /name: Retain previous release bundles\n        if: github\.ref == 'refs\/heads\/main' && \(github\.event_name == 'push' \|\| \(github\.event_name == 'workflow_dispatch' && steps\.mode\.outputs\.mode == 'full'\)\)/u);
assert.match(workflow, /name: Stage current release bundle snapshot\n        if: github\.ref == 'refs\/heads\/main' && \(github\.event_name == 'push' \|\| \(github\.event_name == 'workflow_dispatch' && steps\.mode\.outputs\.mode == 'full'\)\)/u);
assert.match(workflow, /name: Save deployed release bundle snapshot[\s\S]*?name: current-release-assets/u);
assert.ok(workflow.indexOf('name: Deploy to GitHub Pages') < workflow.indexOf('name: Save deployed release bundle snapshot'), 'snapshot is published only after Pages deployment');
// Execute the actual workflow gate, not a separate reimplementation of it.
const gate = workflow.match(/run: \|\n(          test "\$PREPARE"[\s\S]*?)          echo "Verification level/u)?.[1];
assert.ok(gate, 'the stable build gate is available to exercise');
if (process.platform !== 'win32') {
  const succeeds = overrides => spawnSync('bash', ['-e', '-c', gate.replace(/^ {10}/gmu, '') + '\necho gate-completed' ], {
    env: { ...process.env, MODE: 'full', PREPARE: 'success', SMOKE: 'success', BROWSER: 'success', SEASONAL: 'success', EDGE: 'success', ...overrides },
  }).status === 0;
  assert.ok(succeeds({}));
  for (const name of ['PREPARE', 'SMOKE', 'BROWSER', 'SEASONAL', 'EDGE']) {
    for (const result of ['failure', 'cancelled', 'skipped']) assert.equal(succeeds({ [name]: result }), false, `full gate rejects ${name}=${result}`);
  }
  assert.ok(succeeds({ MODE: 'fast', BROWSER: 'skipped', SEASONAL: 'skipped', EDGE: 'skipped' }));
  assert.equal(succeeds({ MODE: 'fast', SMOKE: 'failure' }), false);
  assert.equal(succeeds({ MODE: 'deploy', SMOKE: 'skipped', BROWSER: 'skipped', SEASONAL: 'skipped', EDGE: 'skipped' }), false, 'obsolete deploy-only mode cannot bypass verification');
  assert.equal(succeeds({ MODE: 'unknown' }), false);
}
console.log('CI contracts passed: original release coverage preserved, draft/ready/manual modes, complete disjoint seasonal shards and stable aggregate gate.');

// Read the real job condition: merely testing a separate policy function would
// miss GitHub's implicit success() skip propagation through build's needs.
const deployCondition = workflow.match(/\n  deploy:\n(?:    #.*\n)*    if: \$\{\{ (.+) \}\}/u)?.[1];
assert.ok(deployCondition, 'deployment has an explicit expression');
assert.match(deployCondition, /!cancelled\(\)/u, 'a status function overrides implicit success() skip propagation');
function deploys(overrides = {}) {
  const { cancelled = false, ref = 'refs/heads/main', event = 'push', prepare = 'success', build = 'success', mode = 'full' } = overrides;
  return runInNewContext(deployCondition, {
    cancelled: () => cancelled,
    github: { ref, event_name: event },
    needs: { prepare: { result: prepare, outputs: { mode } }, build: { result: build } },
  }, { timeout: 1000 });
}
assert.equal(deploys(), true, 'main push may deploy after the full verification gate succeeds');
assert.equal(deploys({ mode: 'deploy' }), false, 'deploy-only mode is rejected');
assert.equal(deploys({ event: 'workflow_dispatch', mode: 'full' }), true);
for (const job of ['prepare', 'build']) for (const result of ['failure', 'cancelled', 'skipped']) {
  assert.equal(deploys({ [job]: result }), false, `deployment rejects ${job}=${result}`);
}
for (const overrides of [
  { cancelled: true }, { ref: 'refs/heads/feature' }, { event: 'pull_request' },
  { event: 'schedule', mode: 'full' }, { event: 'workflow_dispatch', mode: 'fast' },
  { event: 'workflow_dispatch', mode: 'unexpected' },
]) assert.equal(deploys(overrides), false, JSON.stringify(overrides));
console.log('Deployment condition contracts passed: explicit status handling, successful main push/manual full only, failures/cancellation rejected.');
