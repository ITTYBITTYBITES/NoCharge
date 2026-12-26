import { runInNewContext } from 'node:vm';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { seasonalShards, verificationGroups, verificationJobs, verificationMode } from './verification-groups.mjs';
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
assert.deepEqual(Object.keys(verificationJobs), ['static', 'smoke', 'browser', 'seasonal', 'edge']);
assert.ok(Array.isArray(verificationJobs.browser) && verificationJobs.browser.length > 0);
assert.ok(verificationJobs.browser.every(group => Object.hasOwn(verificationGroups, group)));
assert.ok(Object.hasOwn(verificationGroups, verificationJobs.static));
assert.ok(Object.hasOwn(verificationGroups, verificationJobs.smoke));
assert.ok(Object.hasOwn(verificationGroups, verificationJobs.seasonal));
assert.ok(Object.hasOwn(verificationGroups, verificationJobs.edge));
assert.deepEqual(
  [...new Set([verificationJobs.static, verificationJobs.smoke, ...verificationJobs.browser, verificationJobs.seasonal, verificationJobs.edge])].sort(),
  Object.keys(verificationGroups).sort(),
  'all manifest groups belong to exactly one workflow job',
);
assert.deepEqual(seasonalShards, seasonalShards.map((_, index) => index + 1), 'seasonal shard indices are contiguous and 1-based');
for (const commands of Object.values(verificationGroups)) {
  for (const command of commands) {
    const expanded = expand(command);
    for (const part of expanded) {
      const npm = part.match(/^npm run ([a-z0-9:-]+)$/u);
      if (npm) assert.ok(pkg.scripts[npm[1]], `manifest npm script exists: ${npm[1]}`);
      const nodeScript = part.match(/^(?:node )?(scripts\/[^\s]+)$/u)?.[1];
      if (nodeScript) await assert.doesNotReject(access(nodeScript), `manifest script exists: ${nodeScript}`);
    }
  }
}
assert.ok(verificationGroups.smoke.includes('npm run test:immersive-browser'), 'immersive browser coverage remains in smoke');
assert.ok(!verificationGroups.core.includes('npm run test:immersive-browser'), 'immersive browser suite is not duplicated in core');
assert.ok(verificationGroups.static.includes('node scripts/foundations-test.mjs'));
assert.ok(verificationGroups.core.includes('node scripts/playwright-bundle-loading-test.mjs'));
assert.ok(verificationGroups.core.includes('npm run test:recent-hubs-browser'));
assert.ok(verificationGroups.core.includes('npm run test:theme-state-browser'));
for (const command of verificationGroups.smoke) {
  for (const part of expand(command)) assert.ok(!verificationGroups.core.some(core => expand(core).includes(part)), `smoke check is not duplicated in core: ${part}`);
}
assert.equal(verificationMode('pull_request', { pull_request: { draft: true } }), 'fast');
assert.equal(verificationMode('pull_request', { pull_request: { draft: false } }), 'full');
assert.equal(verificationMode('pull_request', {}), 'full', 'missing metadata fails toward full coverage');
assert.equal(verificationMode('workflow_dispatch', { inputs: { verification: 'fast' } }), 'fast');
assert.equal(verificationMode('workflow_dispatch', { inputs: { verification: 'full' } }), 'full');
assert.equal(verificationMode('workflow_dispatch', { inputs: { verification: 'unexpected' } }), 'full');
assert.equal(verificationMode('schedule'), 'full');
assert.equal(verificationMode('push'), 'full');
// Exercise the exact manifest shard boundaries, including uneven inventories.
for (const total of [seasonalShards.length, 7, 669, 672, 701]) {
  const indices = Array.from({ length: total }, (_, index) => index);
  const shards = seasonalShards.map((_, index) => indices.slice(Math.floor(index * total / seasonalShards.length), Math.floor((index + 1) * total / seasonalShards.length)));
  assert.deepEqual(shards.flat(), indices, 'manifest seasonal shards cover the inventory once, without gaps or overlaps');
}
const workflow = await readFile('.github/workflows/deploy.yml', 'utf8');
assert.ok(workflow.includes('ready_for_review') && workflow.includes('converted_to_draft'));
assert.match(workflow, /static_group=\$\{verificationJobs\.static\}/u);
assert.match(workflow, /smoke_group=\$\{verificationJobs\.smoke\}/u);
assert.match(workflow, /browser_groups=\$\{JSON\.stringify\(verificationJobs\.browser\)\}/u);
assert.match(workflow, /seasonal_shards=\$\{JSON\.stringify\(seasonalShards\)\}/u);
assert.ok(workflow.includes('group: ${{ fromJSON(needs.prepare.outputs.browser_groups) }}'));
assert.ok(workflow.includes('shard: ${{ fromJSON(needs.prepare.outputs.seasonal_shards) }}'));
assert.ok(workflow.includes('HOLIDAY_ROUTE_BATCH: ${{ matrix.shard }}/${{ needs.prepare.outputs.seasonal_shard_count }}'));
assert.ok(workflow.includes('CI_VERIFY_GROUP: ${{ needs.prepare.outputs.edge_group }}'));
assert.ok(workflow.includes('CI_VERIFY_GROUP: ${{ steps.mode.outputs.static_group }}'));
assert.ok(workflow.includes('CI_VERIFY_GROUP: ${{ needs.prepare.outputs.smoke_group }}'));
assert.equal((workflow.match(/uses: actions\/cache@v4/g) ?? []).length, 3, 'all Chromium-installing jobs use the browser cache');
assert.equal((workflow.match(/npx playwright install-deps chromium/g) ?? []).length, 3, 'each Chromium job still installs OS dependencies');
assert.equal((workflow.match(/npx playwright install chromium/g) ?? []).length, 3, 'each Chromium job installs browser binaries only on a cache miss');
assert.ok(workflow.includes('key: ${{ runner.os }}-playwright-${{ hashFiles(\'package-lock.json\') }}'));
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
console.log('CI contracts passed: manifest group coverage, draft/ready/manual modes, complete disjoint seasonal shards and stable aggregate gate.');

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
