import { spawn } from 'node:child_process';

// Run the same ordered verification suite while surfacing the failing command
// and recent output as an Actions annotation when remote log downloads fail.
const commands = [
  ['npm', 'run', 'build'], ['npm', 'run', 'test:calendar'], ['npm', 'run', 'test:ambient-mixer'],
  ['npm', 'run', 'test:vertical-slice'], ['npm', 'run', 'test:analytics'], ['npm', 'run', 'test:ambient-mixer-browser'],
  ['node', 'scripts/smoke-test.mjs'], ['npm', 'run', 'test:content'],
  ['npm', 'run', 'test:assets'], ['npm', 'run', 'test:assets-browser'], ['npm', 'run', 'test:content-browser'], ['npm', 'run', 'test:edge-headers'],
  ['npm', 'run', 'test:playwright'],
];
for (const [command, ...args] of commands) {
  console.log(`\n--- ${command} ${args.join(' ')} ---`);
  let tail = '';
  // Holiday matrix covers every route across all palettes and viewports and can
  // take about an hour; other suites get generous but finite upper bounds.
  const timeoutMs = args.includes('test:playwright') ? 2 * 60 * 60_000
    : args.includes('test:content-browser') ? 60 * 60_000 : 30 * 60_000;
  const result = await new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['inherit', 'pipe', 'pipe'], env: process.env, detached: process.platform !== 'win32' });
    let timedOut = false;
    let forceKill;
    const killGroup = (signal) => {
      try {
        if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, signal);
        else child.kill(signal);
      } catch (error) {
        if (error.code !== 'ESRCH') throw error;
      }
    };
    const watchdog = setTimeout(() => {
      timedOut = true;
      const message = `\nVerification timed out after ${timeoutMs}ms: ${command} ${args.join(' ')}\n`;
      tail = (tail + message).slice(-5000);
      process.stderr.write(message);
      killGroup('SIGTERM');
      forceKill = setTimeout(() => killGroup('SIGKILL'), 5000);
    }, timeoutMs);
    for (const [stream, output] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
      stream.on('data', (chunk) => { output.write(chunk); tail = (tail + chunk.toString()).slice(-5000); });
    }
    child.on('error', (error) => { clearTimeout(watchdog); clearTimeout(forceKill); reject(error); });
    child.on('close', (code, signal) => { clearTimeout(watchdog); clearTimeout(forceKill); resolve({ code: timedOut ? 1 : code, signal }); });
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
