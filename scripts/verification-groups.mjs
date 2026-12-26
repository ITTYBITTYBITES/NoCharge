/** Shared inventory: parallel CI and local full verification use the same checks. */
export const verificationGroups = {
  static: [
    'node scripts/ci-contract-test.mjs',
    'npm run build', 'node scripts/foundations-test.mjs',
    'npm run test:calendar', 'npm run test:ambient-mixer',
    'npm run test:vertical-slice', 'npm run test:analytics', 'node scripts/smoke-test.mjs',
    'npm run test:studio',
    'npm run test:content', 'npm run test:assets',
  ],
  core: [
    'npm run test:share-browser',
    'npm run test:arcade-batch-one-browser',
    'npm run test:arcade-progression-browser',
    'npm run test:arcade-preview-browser',
    'npm run test:arcade-audit-browser',
    'node scripts/playwright-deployment-recovery-test.mjs',
    'node scripts/playwright-bundle-loading-test.mjs',
    'npm run test:ambient-mixer-browser', 'npm run test:assets-browser',
    'npm run test:home-discovery-browser', 'npm run test:footer-social-browser', 'npm run test:spatial-puzzles-browser',
    'node scripts/playwright-content-test.mjs', 'npm run test:engine-loading-browser',
    'npm run test:recent-hubs-browser', 'npm run test:theme-state-browser',
    'npm run test:arcade-fullscreen-browser',
    'npm run test:solitaire-layout-browser',
  ],
  advertising: [
    'npm run test:ad-cls-browser',
    'npm run test:website-resources-browser',
    'npm run test:coos-merch-browser',
    'npm run test:ads-placement-browser', 'npm run test:analytics-browser',
    'npm run test:experience-shop-browser', 'npm run test:embed-support-browser',
  ],
  printables: ['npm run test:directory-previews-browser', 'npm run test:printables-browser'],
  localization: ['npm run test:i18n-browser'],
  edge: ['npm run test:edge-headers'],
  holiday: ['npm run test:playwright'],
  smoke: ['node scripts/playwright-release-smoke-test.mjs', 'npm run test:immersive-browser'],
};

/** Job routing and matrix values shared with the Actions workflow and contracts. */
export const verificationJobs = {
  static: 'static',
  smoke: 'smoke',
  browser: ['core', 'advertising', 'printables', 'localization'],
  seasonal: 'holiday',
  edge: 'edge',
};

export const seasonalShards = [1, 2, 3, 4, 5, 6];

/** Drafts and manual fast runs get feedback; all other events use full coverage. */
export function verificationMode(eventName, event = {}) {
  if (eventName === 'pull_request') return event.pull_request?.draft === true ? 'fast' : 'full';
  if (eventName === 'workflow_dispatch') return event.inputs?.verification === 'fast' ? 'fast' : 'full';
  return 'full';
}
