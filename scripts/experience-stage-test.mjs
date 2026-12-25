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
  const { readLandscapePreference, requestLandscapeLock, requestOrientationLock, releaseLandscapeLock, resetLandscapeLock, LANDSCAPE_PREFERENCE_KEY } = await vite.ssrLoadModule('/src/lib/landscapeLock.ts');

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

  // The explicit gesture-initiated toggle ignores the stored preference and
  // can ask for either direction; it never throws either.
  withStorage('false');
  assert.equal(await requestOrientationLock('portrait', { screenTarget: orientationScreen }), 'locked', 'an explicit portrait request is attempted despite a landscape opt-out');
  assert.equal(await requestOrientationLock('landscape', { screenTarget: orientationScreen }), 'locked', 'an explicit landscape request is attempted despite a landscape opt-out');
  delete globalThis.localStorage;
  assert.equal(await requestOrientationLock('portrait', { screenTarget: { screen: {} } }), 'unsupported', 'a platform without the API reports unsupported');
  assert.equal(await requestOrientationLock('portrait', { screenTarget: { screen: { orientation: { lock: async () => { throw new Error('NotSupportedError'); } } } } }), 'failed', 'a rejected explicit lock is swallowed');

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
  assert.ok(leave.includes('releaseViewportTraps()'), 'the Exit button routes through the shared trap release');
  assert.ok(leave.indexOf('setActive(false)') > leave.indexOf('releaseViewportTraps()'), 'the stage still closes after the trap attempt');

  // Stuck-landscape trap: every way out releases orientation + fullscreen.
  // The shared helper must exist and be referenced by each exit path.
  assert.ok(/const releaseViewportTraps = useCallback/u.test(stageSource), 'a single guarded trap-release helper exists');
  for (const [path, label] of [
    ["window.addEventListener('pagehide'", 'pagehide releases the traps'],
    ["document.addEventListener('visibilitychange'", 'visibilitychange releases the traps'],
    ["window.addEventListener('popstate'", 'Back navigation releases the traps'],
  ]) assert.ok(stageSource.includes(path), label);
  // Back (SPA pop) must run in the capture phase, before the router's own
  // listeners, and must also gate the stage off.
  assert.ok(/window\.addEventListener\('popstate', [A-Za-z]+, true\)/u.test(stageSource), 'the popstate release runs in the capture phase');
  const popstateBlock = stageSource.slice(stageSource.indexOf("window.addEventListener('popstate'"));
  assert.ok(popstateBlock.includes('releaseViewportTraps()') || /const onPopState[^}]*releaseViewportTraps/u.test(stageSource), 'popstate releases the viewport traps');
  assert.ok(/onPopState[^}]*setActive\(false\)/u.test(stageSource), 'Back navigation also ends the immersive stage');
  assert.ok(stageSource.includes('document.hidden'), 'visibilitychange releases only when the tab is hidden');
  // Unmount cleanup (Back out of the route, full Experience unmount) releases
  // the traps synchronously inside the render commit.
  const effectCleanup = stageSource.slice(stageSource.indexOf("window.removeEventListener('keydown'"));
  assert.ok(effectCleanup.includes('releaseViewportTraps()'), 'stage unmount releases the traps before the rest of the site renders');
  // An obvious, non-technical orientation control lives in the stage toolbar:
  // its label switches Landscape/Portrait cleanly and its pressed state shows
  // when landscape is engaged.
  assert.ok(stageSource.includes("'experience.stage.landscape'"), 'the stage toolbar offers a Landscape action as well as Portrait');
  assert.ok(stageSource.includes('toggleOrientation'), 'the orientation action requests the direction the visitor asked for');
  assert.ok(stageSource.includes("requestOrientationLock(target)"), 'the toggle asks for the explicit target direction');
  assert.ok(/experience-stage__orientation" aria-pressed=\{orientation === 'landscape'\}/u.test(stageSource), 'the toggle publishes an active state while landscape is engaged');
  // Tapping in any state must never feel like a no-op: on rejection it runs
  // the guarded unlock() fallback and surfaces a status line.
  assert.ok(stageSource.includes("t('experience.stage.orientationFallback')"), 'a rejected orientation request surfaces a visible fallback status');
  assert.ok(/if \(outcome !== 'locked'\) \{\s*try \{ screen\.orientation\?\.unlock\?\.\(\)/u.test(stageSource), 'a rejected orientation request falls back to a guarded unlock');
  // Asking for landscape must not require discovering fullscreen first: on
  // Android the toggle enters fullscreen inside the same gesture and retries.
  assert.ok(stageSource.includes('requestFullscreen()'), 'the toggle can enter fullscreen itself rather than making visitors guess');
  assert.ok(/outcome !== 'locked' && target === 'landscape'/u.test(stageSource), 'the fullscreen-first retry only applies to a rejected landscape request');
  // Exit full screen is a trap-release path, not just a fullscreen toggle.
  const constToggleFullscreen = stageSource.slice(stageSource.indexOf('const toggleFullscreen'));
  assert.ok(constToggleFullscreen.includes('releaseViewportTraps()'), 'Exit full screen releases orientation and fullscreen together');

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
