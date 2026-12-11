import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const [root, manifest] = process.argv.slice(2);
if (!root || !manifest) throw new Error('Pass a source directory and a path for the build manifest.');
const sourceRoot = resolve(root);
const sources = JSON.parse(await readFile(new URL('./sources.json', import.meta.url), 'utf8'));
const builds = [];
await mkdir(sourceRoot, { recursive: true });

for (const { repository, branch, directory, build } of sources) {
  const cwd = join(sourceRoot, directory);
  execFileSync('git', [
    'clone', '--depth', '1', '--branch', branch, '--single-branch',
    'https://github.com/XxCryptoNightxX/' + repository + '.git', cwd,
  ], { stdio: 'inherit' });
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8' }).trim();
  builds.push({ repository, branch, commit });
  if (build) {
    execFileSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd, stdio: 'inherit' });
    for (const script of build) execFileSync('npm', ['run', script], { cwd, stdio: 'inherit' });
  }
}
await writeFile(manifest, JSON.stringify(builds, null, 2) + '\n');
