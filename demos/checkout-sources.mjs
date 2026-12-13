import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const [root, manifest] = process.argv.slice(2);
if (!root || !manifest) throw new Error('Pass a source directory and a path for the build manifest.');
const sourceRoot = resolve(root);
const sources = JSON.parse(await readFile(new URL('./sources.json', import.meta.url), 'utf8'));
const builds = [];
const npmCommand = process.platform === 'win32' ? ['cmd.exe', '/d', '/c', 'npm.cmd'] : ['npm'];
await mkdir(sourceRoot, { recursive: true });

for (const { repository, branch, directory, build, sparse, revision } of sources) {
  if (revision && !/^[a-f0-9]{40}$/.test(revision)) throw new Error('Source revisions must be full commit SHAs.');
  const cwd = join(sourceRoot, directory);
  execFileSync('git', [
    'clone', '--depth', '1', '--branch', branch, '--single-branch',
    ...(sparse ? ['--filter=blob:none', '--sparse'] : []),
    'https://github.com/XxCryptoNightxX/' + repository + '.git', cwd,
  ], { stdio: 'inherit' });
  if (revision) {
    execFileSync('git', ['fetch', '--depth', '1', 'origin', revision], { cwd, stdio: 'inherit' });
    execFileSync('git', ['checkout', '--detach', revision], { cwd, stdio: 'inherit' });
  }
  if (sparse) execFileSync('git', ['sparse-checkout', 'set', ...sparse], { cwd, stdio: 'inherit' });
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8' }).trim();
  builds.push({ repository, branch, commit });
  if (build) {
    const [npm, ...prefix] = npmCommand;
    execFileSync(npm, [...prefix, 'ci', '--no-audit', '--no-fund'], { cwd, stdio: 'inherit' });
    for (const script of build) execFileSync(npm, [...prefix, 'run', script], { cwd, stdio: 'inherit' });
  }
}
await writeFile(manifest, JSON.stringify(builds, null, 2) + '\n');
