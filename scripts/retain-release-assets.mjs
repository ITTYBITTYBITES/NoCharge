import { readdir, mkdir, mkdtemp, rm, copyFile, constants } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const hashed = /^[^/]+[-.][\w-]{8,}\.[a-z0-9]+$/i;

export function isSuccessfulMainDeployment(run, jobs) {
  return run.headBranch === 'main'
    && run.conclusion === 'success'
    && ['push', 'workflow_dispatch'].includes(run.event)
    && jobs.some(job => job.name === 'deploy' && job.conclusion === 'success');
}

export async function copyHashedAssets(from, to) {
  await mkdir(to, { recursive: true });
  for (const file of await readdir(from, { withFileTypes: true })) {
    if (!file.isFile() || !hashed.test(file.name)) continue;
    try { await copyFile(path.join(from, file.name), path.join(to, file.name), constants.COPYFILE_EXCL); }
    catch (error) { if (error.code !== 'EEXIST') throw error; }
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Snapshot only this build before retention, so history stays bounded to one
  // previous successful release instead of accumulating every past build.
  await copyHashedAssets('dist/assets', '.cache/current-release-assets');
  const gh = args => execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  const runs = JSON.parse(gh([
    'run', 'list', '--workflow', 'deploy.yml', '--branch', 'main', '--status', 'success',
    '--limit', '1000', '--json', 'databaseId,conclusion,event,headBranch',
  ]));
  let retainedRun;
  for (const run of runs) {
    const jobs = JSON.parse(gh(['api', `repos/${process.env.GITHUB_REPOSITORY}/actions/runs/${run.databaseId}/jobs`])).jobs;
    if (!isSuccessfulMainDeployment(run, jobs)) continue;

    const artifacts = JSON.parse(gh(['api', `repos/${process.env.GITHUB_REPOSITORY}/actions/runs/${run.databaseId}/artifacts`]));
    const archive = artifacts.artifacts.find(item => item.name === 'current-release-assets' && !item.expired);
    if (!archive) continue;

    await mkdir('.cache', { recursive: true });
    const previousAssets = await mkdtemp(path.join('.cache', 'previous-release-assets-'));
    try {
      gh(['run', 'download', String(run.databaseId), '--name', 'current-release-assets', '--dir', previousAssets]);
      await copyHashedAssets(previousAssets, 'dist/assets');
      retainedRun = run.databaseId;
    } finally {
      await rm(previousAssets, { recursive: true, force: true });
    }
    break;
  }
  if (retainedRun) console.log(`Retained hashed assets from successful main deployment ${retainedRun}; current build files always win.`);
  else console.log('No previous successful deployment snapshot is available; inline recovery protects stale clients.');
}
