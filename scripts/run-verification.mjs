import { spawn } from 'node:child_process';

// Run the same ordered verification suite while surfacing the failing command
// and recent output as an Actions annotation when remote log downloads fail.
const commands = [
  ['npm', 'run', 'build'], ['npm', 'run', 'test:calendar'], ['npm', 'run', 'test:ambient-mixer'],
  ['npm', 'run', 'test:vertical-slice'], ['npm', 'run', 'test:analytics'], ['npm', 'run', 'test:ambient-mixer-browser'],
  ['node', 'scripts/smoke-test.mjs'], ['npm', 'run', 'test:content'], ['npm', 'run', 'test:edge-headers'],
  ['npm', 'run', 'test:assets'], ['npm', 'run', 'test:assets-browser'], ['npm', 'run', 'test:content-browser'],
  ['npm', 'run', 'test:playwright'],
];
for (const [command, ...args] of commands) {
  console.log(`\n--- ${command} ${args.join(' ')} ---`);
  let tail = '';
  const result = await new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['inherit', 'pipe', 'pipe'], env: process.env });
    for (const [stream, output] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
      stream.on('data', (chunk) => { output.write(chunk); tail = (tail + chunk.toString()).slice(-5000); });
    }
    child.on('error', reject); child.on('close', (code, signal) => resolve({ code, signal }));
  });
  if (result.code !== 0) {
    if (process.env.GITHUB_ACTIONS) {
      const message = `${command} ${args.join(' ')} failed (${result.code ?? result.signal})\n${tail}`
        .replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
      console.log(`::error title=Verification failed::${message}`);
    }
    process.exit(result.code || 1);
  }
}
