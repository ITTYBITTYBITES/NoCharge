import assert from 'node:assert/strict';

/** Injected fakes only: never enables or loads a Google provider. */
export async function verifyH5Lifecycle(Coordinator, inactiveAdapter) {
  const make = (adapter, timeout = 20) => {
    const events = [];
    const coordinator = new Coordinator({ contentId: 'test', allowedBreakpoints: [], adapter, rewardTimeoutMs: timeout });
    const runtime = { init() {}, start() {}, pause(reason) { events.push(`pause:${reason}`); }, resume() { events.push('resume'); }, destroy() { events.push('destroy'); } };
    const stop = coordinator.register(runtime);
    return { coordinator, events, runtime, stop };
  };
  for (const failure of ['throw', 'reject', 'hang', 'no-fill']) {
    let callback; let grants = 0;
    const test = make({ requestBreak(request) {
      callback = request;
      if (failure !== 'no-fill') request.onBeforeAd();
      if (failure === 'throw') throw new Error('fake provider throws');
      if (failure === 'reject') return Promise.reject(new Error('fake provider rejects'));
      if (failure === 'hang') return new Promise(() => {});
      return Promise.resolve({ status: 'inactive', type: 'reward' });
    } });
    await test.coordinator.requestRewardedBreak('hint', () => { grants++; });
    assert.equal(grants, 0, `${failure} cannot grant`);
    assert.deepEqual(test.events, failure === 'no-fill' ? [] : ['pause:ad-break', 'resume'], `${failure} releases only its own pause`);
    callback.onBeforeAd(); callback.onAdViewed(); callback.onAfterAd();
    assert.equal(grants, 0, `${failure}: late callbacks ignored`);
    assert.equal(test.events.length, failure === 'no-fill' ? 0 : 2);
    test.coordinator.dispose();
  }
  // Timeout must leave pre-existing visibility/focus pauses intact.
  let hiddenRequest;
  const hidden = make({ requestBreak(request) { hiddenRequest = request; request.onBeforeAd(); return new Promise(() => {}); } });
  const pending = hidden.coordinator.requestRewardedBreak('hint', () => assert.fail('timed-out reward'));
  hidden.coordinator.setPauseReason('hidden', true);
  hidden.coordinator.setPauseReason('blur', true);
  await pending;
  hiddenRequest.onAfterAd();
  assert.deepEqual(hidden.events, ['pause:ad-break']);
  hidden.coordinator.setPauseReason('hidden', false);
  assert.deepEqual(hidden.events, ['pause:ad-break']);
  hidden.coordinator.setPauseReason('blur', false);
  assert.deepEqual(hidden.events, ['pause:ad-break', 'resume']);
  hidden.coordinator.dispose();

  // Unmount cancels promptly; old callbacks cannot affect a replacement runtime.
  const requests = [];
  const replace = make({ requestBreak(request) { requests.push(request); return new Promise(() => {}); } }, 1000);
  let grants = 0;
  const old = replace.coordinator.requestRewardedBreak('hint', () => { grants++; });
  replace.stop();
  replace.coordinator.register(replace.runtime);
  const fresh = replace.coordinator.requestRewardedBreak('hint', () => { grants++; });
  requests[1].onBeforeAd();
  await old;
  requests[0].onBeforeAd(); requests[0].onAdViewed(); requests[0].onAfterAd();
  assert.equal(grants, 0);
  assert.equal(replace.events.at(-1), 'pause:ad-break', 'stale finalizer cannot resume replacement');
  await replace.coordinator.requestRewardedBreak('duplicate', () => { grants++; });
  assert.equal(requests.length, 2, 'concurrent requests are ignored');
  replace.coordinator.dispose();
  await fresh;
  // StrictMode-like revival of the very same runtime cannot revive old callbacks.
  replace.coordinator.register(replace.runtime);
  requests[1].onBeforeAd(); requests[1].onAdViewed(); requests[1].onAfterAd();
  assert.equal(grants, 0);
  assert.equal(replace.events.at(-1), 'destroy');
  replace.coordinator.dispose();

  const off = make(inactiveAdapter);
  await off.coordinator.requestRewardedBreak('hint', () => assert.fail('inactive reward'));
  assert.deepEqual(off.events, [], 'disabled adapter never pauses or grants');
  off.coordinator.dispose();
  console.log('H5 readiness cases passed: throw/rejection/no-fill/timeout, stale callbacks, unmount/revival, concurrent requests, independent pause reasons, and disabled no-op.');
}
