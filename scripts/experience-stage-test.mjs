import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

/**
 * Experience stage policies: the below-stage banner rail and the landscape lock.
 *
 * Solitaire hides its banner while the stage owns the viewport; Shattered Foil
 * now declares the same policy. Yearglass and Barn Road keep the reserved rail,
 * so this test pins both the opt-in and the default.
 */
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { readLandscapePreference, requestLandscapeLock, releaseLandscapeLock, resetLandscapeLock, LANDSCAPE_PREFERENCE_KEY } = await vite.ssrLoadModule('/src/lib/landscapeLock.ts');

  // --- Preference + lock contract -------------------------------------------
  assert.equal(LANDSCAPE_PREFERENCE_KEY, 'shattered_foil_landscape_lock', 'the stored preference key matches the ported controller');
  const withStorage = (value) => {
    globalThis.localStorage = { getItem: () => value };
  };
  delete globalThis.localStorage;
  assert.equal(readLandscapePreference(), true, 'absent storage defaults to preferring landscape');
  withStorage(null);
  assert.equal(readLandscapePreference(), true, 'a missing entry defaults to preferring landscape');
  withStorage('false');
  assert.equal(readLandscapePreference(), false, 'an explicit false turns the lock off');
  withStorage('true');
  assert.equal(readLandscapePreference(), true, 'an explicit true keeps it on');
  globalThis.localStorage = { getItem: () => { throw new Error('blocked'); } };
  assert.equal(readLandscapePreference(), true, 'blocked storage cannot throw out of the preference read');
  delete globalThis.localStorage;

  resetLandscapeLock();
  let locked = 0;
  let unlocked = 0;
  const orientationScreen = { screen: { orientation: { lock: async () => { locked += 1; }, unlock: () => { unlocked += 1; } } } };
  assert.equal(await requestLandscapeLock({ screenTarget: orientationScreen }), 'locked', 'a supported platform locks landscape');
  assert.equal(locked, 1);
  releaseLandscapeLock(orientationScreen);
  assert.equal(unlocked, 1, 'releasing unlocks only the lock this module took');
  releaseLandscapeLock(orientationScreen);
  assert.equal(unlocked, 1, 'a second release is a no-op');
  assert.equal(await requestLandscapeLock({ screenTarget: { screen: {} } }), 'unsupported', 'a platform without the API is a no-op');
  assert.equal(await requestLandscapeLock({ screenTarget: { screen: { orientation: { lock: async () => { throw new Error('NotSupportedError'); } } } } }), 'failed', 'a rejected lock is swallowed');
  withStorage('false');
  assert.equal(await requestLandscapeLock({ screenTarget: orientationScreen }), 'declined', 'a stored opt-out is honoured');
  delete globalThis.localStorage;

  // --- Declared policy --------------------------------------------------------
  // The interactive Experience routes are client-rendered shells (the stage only
  // exists after hydration), so the contract is pinned in the declaring modules
  // and in the rendered Playwright suites rather than in `dist`.
  const shattered = await readFile('src/modules/experiences/ShatteredFoil.tsx', 'utf8');
  assert.ok(/fullscreenBanner="hidden"/u.test(shattered), 'Shattered Foil declares the hidden banner policy');
  assert.ok(/\slandscapeLock(?:\s|>)/u.test(shattered), 'Shattered Foil opts into the landscape lock');

  for (const module of ['YearglassSanctuary', 'BarnRoadChronicles']) {
    const source = await readFile(`src/modules/experiences/${module}.tsx`, 'utf8');
    assert.ok(!source.includes('fullscreenBanner='), `${module} keeps the reserved banner rail`);
    assert.ok(!source.includes('landscapeLock'), `${module} does not ask for a landscape lock`);
    assert.ok(source.includes('<ExperienceStage'), `${module} still renders through the shared stage`);
  }

  // The poster-only previews never mount the stage, so they cannot opt in either.
  for (const module of ['CoffeeIdlePreview', 'TwoSecondWitnessPreview']) {
    const source = await readFile(`src/modules/experiences/${module}.tsx`, 'utf8');
    assert.ok(!source.includes('ExperienceStage'), `${module} renders a poster, not the stage`);
    assert.ok(!source.includes('landscapeLock'), `${module} asks for no landscape lock`);
  }

  // The Arcade policy this mirrors is unchanged: Solitaire is the only game that
  // hides its strip, and the wrapper still exists for every other game.
  const klondike = await readFile('dist/arcade/klondike/index.html', 'utf8');
  assert.ok(klondike.includes('data-arcade-fullscreen-banner="hidden"'), 'Solitaire keeps its working layout policy');
  const checker = await readFile('dist/arcade/checkers/index.html', 'utf8');
  assert.ok(checker.includes('data-arcade-fullscreen-banner="reserved"'), 'other games keep the reserved strip');

  const stageSource = await readFile('src/modules/experiences/ExperienceStage.tsx', 'utf8');
  assert.ok(stageSource.includes("fullscreenBanner === 'hidden'"), 'the rail is unmounted by the declared policy');
  assert.ok(stageSource.includes('releaseLandscapeLock()'), 'the landscape lock is released when the stage closes');
  assert.ok(stageSource.includes("document.addEventListener('fullscreenchange', attempt)"), 'native fullscreen changes re-attempt the lock (Android requires fullscreen)');
  assert.ok(stageSource.includes("releaseLandscapeLock()"), 'the lock is released on unmount too');
  assert.ok(stageSource.includes("data-experience-banner-policy={fullscreenBanner}"), 'the rendered rail publishes the active policy');

  // One-tap exit: the immersive Exit control must attempt the landscape
  // unlock and native fullscreen exit, both guarded, and must close the
  // stage even if the platform refuses either call.
  assert.ok(stageSource.includes('screen.orientation?.unlock?.()'), 'exiting immersive mode attempts the landscape unlock, guarded');
  assert.ok(stageSource.includes('document.exitFullscreen()'), 'exiting immersive mode attempts a native fullscreen exit');
  const leave = stageSource.slice(stageSource.indexOf('const leave'));
  assert.ok(leave.indexOf('setActive(false)') > leave.indexOf('document.exitFullscreen()'), 'the stage still closes after the fullscreen attempt');
  assert.ok(!leave.includes('return;'), 'no failure path skips closing the stage');

  // Landscape fullscreen (immersive) rail side: right-handed default,
  // left-handed mirror. Portrait rules are untouched.
  const foilCss = await readFile('src/modules/experiences/shatteredFoil.css', 'utf8');
  const boardArea = foilCss.match(/\.experience-stage\[data-immersive="on"\] \.shattered-foil-root \.board-area \{[^}]*\}/u);
  assert.ok(boardArea, 'the landscape immersive board rule exists');
  assert.ok(boardArea[0].includes('flex-direction: row-reverse'), 'right-handed default: the rail sits on the right edge');
  const leftHanded = foilCss.match(/\.experience-stage\[data-immersive="on"\] \.shattered-foil-root\.left-handed \.board-area \{[^}]*\}/u);
  assert.ok(leftHanded, 'the left-handed mirror rule exists');
  assert.ok(leftHanded[0].includes('flex-direction: row'), 'left-handed mode keeps the rail on the left');
  assert.ok(!leftHanded[0].includes('row-reverse'), 'the left-handed override wins over the default');

  console.log('PASS experience stage banner policy and landscape lock');
} finally {
  await vite.close();
}
