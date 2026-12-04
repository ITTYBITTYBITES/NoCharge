// TEMPORARY diagnostic helper: echoes the failing command output as GitHub
// Actions annotations so the failure can be read without job logs.
import { spawn } from 'node:child_process';

const command = process.argv.slice(2).join(' ');
const child = spawn(command, { shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
let output = '';
child.stdout.on('data', (chunk) => { const text = chunk.toString(); output += text; process.stdout.write(text); });
child.stderr.on('data', (chunk) => { const text = chunk.toString(); output += text; process.stderr.write(text); });
child.on('close', (code) => {
  if (code !== 0) {
    const lines = output.split('\n').filter((line) => line.trim()).slice(-120);
    for (const [index, line] of lines.entries()) {
      const safe = line.replaceAll('%', '%25').replaceAll('\r', ' ').slice(0, 800);
      console.log(`::error title=diag-${index}::${safe}`);
    }
  }
  process.exit(code ?? 1);
});
