import { verificationGroups } from './verification-groups.mjs';
import { spawn } from 'node:child_process';

// Run the same ordered verification suite while surfacing the failing command
// and recent output as an Actions annotation when remote log downloads fail.
const defaultCommands = [
  ['node', 'scripts/ci-contract-test.mjs'],
  ['npm', 'run', 'build'], ['npm', 'run', 'test:calendar'], ['npm', 'run', 'test:ambient-mixer'],
  ['npm', 'run', 'test:vertical-slice'], ['npm', 'run', 'test:analytics'], ['npm', 'run', 'test:ambient-mixer-browser'],
  ['node', 'scripts/smoke-test.mjs'], ['npm', 'run', 'test:content'],
  ['npm', 'run', 'test:assets'], ['npm', 'run', 'test:assets-browser'], ['npm', 'run', 'test:content-browser'], ['npm', 'run', 'test:edge-headers'],
  ['npm', 'run', 'test:playwright'],
];
const group = process.env.CI_VERIFY_GROUP;
if (group && !Object.hasOwn(verificationGroups, group)) throw new Error(`Unknown verification group: ${group}`);
const fast = process.argv.includes('--fast');
if (process.argv.slice(2).some(arg => arg !== '--fast')) throw new Error('Supported option: --fast (omit for full verification)');
if (group && fast) throw new Error('Choose a CI group or --fast, not both');
const selected = fast ? [...verificationGroups.static, ...verificationGroups.smoke] : group ? verificationGroups[group] : null;
const commands = selected ? selected.map(command => command.split(' ')) : defaultCommands;
const suiteStarted = Date.now();
for (const [command, ...args] of commands) {
  console.log(`\n--- ${command} ${args.join(' ')} ---`);
  const started = Date.now();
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
  const elapsed = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`Verification timing: ${command} ${args.join(' ')} — ${elapsed}s (exit ${result.code ?? result.signal})`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const { appendFile } = await import('node:fs/promises');
    await appendFile(process.env.GITHUB_STEP_SUMMARY, `- ${command} ${args.join(' ')}: **${elapsed}s**, exit ${result.code ?? result.signal}\n`);
  }
  if (result.code !== 0) {
    if (process.env.GITHUB_ACTIONS) {
      const message = `${command} ${args.join(' ')} failed (${result.code ?? result.signal})\n${tail}`
        .replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
      console.log(`::error title=Verification failed::${message}`);
    }
    process.exit(result.code || 1);
  }
}

console.log(`Verification group ${group || (fast ? "development" : "full-local")} completed in ${((Date.now() - suiteStarted) / 1000).toFixed(1)}s`);
