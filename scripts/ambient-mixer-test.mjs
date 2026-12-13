import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import TestRenderer, { act } from 'react-test-renderer';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
let AmbientMixer;
try { ({ default: AmbientMixer } = await vite.ssrLoadModule('/src/modules/tools/AmbientMixer.tsx')); }
finally { await vite.close(); }

// The module is safe to render without any browser globals.
assert.match(renderToString(React.createElement(AmbientMixer)), /Play soundscape/);

class FakeNode {
  constructor(kind) { this.kind = kind; this.connections = []; this.gain = { value: 1 }; this.frequency = { value: 0 }; this.Q = { value: 0 }; }
  connect(node) { this.connections.push(node); }
  disconnect() { this.disconnected = true; }
  start() { this.started = true; }
  stop() { this.stopped = true; }
}
class FakeContext {
  static instances = [];
  constructor() {
    this.state = 'suspended'; this.sampleRate = 100; this.destination = new FakeNode('destination');
    this.gains = []; this.sources = []; this.buffers = []; this.filters = []; FakeContext.instances.push(this);
  }
  createGain() { const node = new FakeNode('gain'); this.gains.push(node); return node; }
  createBiquadFilter() { const node = new FakeNode('filter'); this.filters.push(node); return node; }
  createBuffer(_channels, length) { const data = new Float32Array(length); this.buffers.push(data); return { getChannelData: () => data }; }
  createBufferSource() { const node = new FakeNode('noise'); this.sources.push(node); return node; }
  createOscillator() { const node = new FakeNode('tone'); this.sources.push(node); return node; }
  resume() { this.resumeCalls = (this.resumeCalls ?? 0) + 1; return new Promise((resolve, reject) => { this.resolve = () => { if (this.state !== 'closed') this.state = 'running'; resolve(); }; this.reject = reject; }); }
  close() { this.state = 'closed'; return Promise.resolve(); }
}
const windowMock = new EventTarget();
windowMock.location = { search: '?scene=stream&vol=35' };
windowMock.AudioContext = FakeContext;
const documentMock = new EventTarget();
documentMock.visibilityState = 'visible';
globalThis.window = windowMock;
globalThis.document = documentMock;
let view;
await act(async () => { view = TestRenderer.create(React.createElement(AmbientMixer)); });
const input = (name) => view.root.findByProps({ 'aria-label': name });
const button = (label) => view.root.findAllByType('button').find((node) => node.children.includes(label));
const status = () => view.root.findByProps({ role: 'status' }).children.join('');
assert.equal(input('Soundscape').props.value, 'stream');
assert.equal(input('Soundscape volume').props.value, 35);
assert.equal(FakeContext.instances.length, 0, 'no context is created before Play');
act(() => button('Play soundscape').props.onClick());
let ctx = FakeContext.instances.at(-1);
assert.equal(ctx.resumeCalls, 1, 'resume is invoked synchronously by Play');
assert.equal(button('Stop').props.disabled, false, 'pending startup can be cancelled');
const [master, noise, tones] = ctx.gains;
assert.equal(master.gain.value, 0.35);
assert.deepEqual(master.connections, [ctx.destination]);
assert.deepEqual(noise.connections, [master]);
assert.deepEqual(tones.connections, [master]);
assert.ok(ctx.sources.every((node) => node.started), 'procedural sources start through the graph');
const texture = ctx.buffers[0];
assert.equal(texture.length, ctx.sampleRate * 8, 'texture uses a longer eight-second loop');
assert.equal(texture.at(-1), texture[0], 'loop closes without a sample discontinuity');
let energy = 0, differenceEnergy = 0;
for (let i = 1; i < texture.length; i++) { energy += texture[i] ** 2; differenceEnergy += (texture[i] - texture[i - 1]) ** 2; }
assert.ok(energy > 0 && differenceEnergy / energy < 0.8, 'correlated texture is smoother than flat white static');
assert.equal(ctx.filters[0].type, 'lowpass', 'noise bed is softened instead of emphasizing hiss');
assert.ok(ctx.sources.some(node => node.frequency.value === 0.3), 'stream filter has slow audio-rate modulation');
assert.ok(ctx.sources.some(node => node.frequency.value === 0.14), 'tone movement is generated without JS timers');
act(() => input('Soundscape volume').props.onChange({ target: { value: '75' } }));
act(() => input('Noise volume').props.onChange({ target: { value: '20' } }));
act(() => input('Tones volume').props.onChange({ target: { value: '40' } }));
assert.equal(master.gain.value, 0.75); assert.equal(noise.gain.value, 0.2); assert.equal(tones.gain.value, 0.4);
act(() => button('Mute').props.onClick());
assert.equal(master.gain.value, 0);
act(() => input('Soundscape volume').props.onChange({ target: { value: '50' } }));
assert.equal(master.gain.value, 0, 'moving the slider does not unmute');
act(() => button('Unmute').props.onClick());
assert.equal(master.gain.value, 0.5);
const oldSources = [...ctx.sources];
act(() => input('Soundscape').props.onChange({ target: { value: 'soft-tones' } }));
assert.ok(oldSources.every((node) => node.stopped && node.disconnected));
assert.ok(ctx.filters.every(node => node.disconnected), 'scene changes disconnect old processing chains too');
assert.equal(ctx.sources.length - oldSources.length, 3, 'scene selection replaces the sources');
await act(async () => { ctx.resolve(); await Promise.resolve(); });
assert.match(status(), /Soft tones playing at 50 percent/);
act(() => button('Stop').props.onClick());
assert.equal(ctx.state, 'closed'); assert.ok(ctx.sources.every((node) => node.stopped));
assert.match(status(), /Stopped/);
// Stop must invalidate even a resume that resolves later, without reviving playback.
act(() => button('Play soundscape').props.onClick());
ctx = FakeContext.instances.at(-1);
act(() => button('Stop').props.onClick());
await act(async () => { ctx.resolve(); await Promise.resolve(); });
assert.match(status(), /Stopped/);
assert.equal(button('Play soundscape').props.disabled, false);
act(() => button('Play soundscape').props.onClick());
ctx = FakeContext.instances.at(-1);
await act(async () => { ctx.reject(new Error('blocked')); await Promise.resolve(); });
assert.match(status(), /Audio unavailable: blocked/); assert.equal(ctx.state, 'closed');
act(() => button('Play soundscape').props.onClick());
ctx = FakeContext.instances.at(-1);
await act(async () => { ctx.resolve(); await Promise.resolve(); });
documentMock.visibilityState = 'hidden';
act(() => documentMock.dispatchEvent(new Event('visibilitychange')));
assert.equal(ctx.state, 'closed'); assert.match(status(), /Press Play/);
documentMock.visibilityState = 'visible';
act(() => documentMock.dispatchEvent(new Event('visibilitychange')));
assert.equal(FakeContext.instances.length, 4, 'returning to the tab never starts audio automatically');
act(() => button('Play soundscape').props.onClick());
ctx = FakeContext.instances.at(-1);
await act(async () => { ctx.resolve(); await Promise.resolve(); });
act(() => { ctx.state = 'suspended'; ctx.onstatechange?.(); });
assert.equal(button('Play soundscape').props.disabled, false, 'interrupted audio must offer Play again rather than claim it is playing');
assert.match(status(), /interrupted/i);
assert.equal(ctx.state, 'closed', 'interrupted graph is disposed');
act(() => button('Play soundscape').props.onClick());
ctx = FakeContext.instances.at(-1);
act(() => view.unmount());
assert.equal(ctx.state, 'closed');
await act(async () => { ctx.resolve(); await Promise.resolve(); });
delete globalThis.window; delete globalThis.document;
console.log('Ambient Mixer unit checks passed: lazy gesture resume, gain routing, scene/channel/mute controls, cancellation races, errors, visibility, cleanup, and SSR.');
