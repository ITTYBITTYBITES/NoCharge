import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';

let defect = '';
const server = http.createServer((req, res) => {
  const embed = /^\/tools\/[^/]+\/embed\/$/.test(req.url);
  if (!embed || defect === 'embed-xfo') res.setHeader('X-Frame-Options', defect === 'ordinary-open' && !embed ? 'SAMEORIGIN' : 'DENY');
  if (embed) res.setHeader('Content-Security-Policy', defect === 'restricted' ? "frame-ancestors https:; default-src 'self', frame-ancestors 'self'" : "default-src 'self'; frame-ancestors https:");
  if (defect === 'usb') res.setHeader('Permissions-Policy', 'camera=(), usb=()');
  res.end('ok');
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
async function check() {
  return await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['scripts/check-edge-headers.mjs'], { env: { ...process.env, EDGE_ORIGIN: origin }, stdio: 'ignore' });
    child.on('error', reject); child.on('exit', resolve);
  });
}
try {
  assert.equal(await check(), 0, 'valid embed and ordinary response policies pass');
  for (const problem of ['embed-xfo', 'ordinary-open', 'restricted', 'usb']) {
    defect = problem; assert.notEqual(await check(), 0, `${problem} regression is rejected`);
  }
  console.log('Edge header checker unit tests passed; live edge is checked separately.');
} finally { await new Promise(resolve => server.close(resolve)); }
