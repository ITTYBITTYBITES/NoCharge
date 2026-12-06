import assert from 'node:assert/strict';
import { boundedRoute } from './route-timeout.mjs';

const route = { request: () => ({ url: () => 'https://example.test/mock' }) };
let called = false;
await boundedRoute(async () => { called = true; }, 100)(route);
assert.equal(called, true, 'successful route handlers run');
await assert.rejects(boundedRoute(async () => { throw new Error('mock failure'); }, 100)(route), /mock failure/);
await assert.rejects(boundedRoute(() => new Promise(() => {}), 10)(route), /Route handler timed out.*example\.test/);
console.log('Route timeout checks passed.');
