#!/usr/bin/env node
/**
 * Tests a framework package against this checkout of core, before core is published.
 *
 *   node scripts/use-local-core.mjs ../react-gridwise            build and pack core, install it there
 *   node scripts/use-local-core.mjs ../react-gridwise --restore  put the lockfile and workspace file back
 *
 * It adds a pnpm override to the repo's pnpm-workspace.yaml that points `@gridwise/core` at a tarball in the temp
 * folder, and installs. The override and the lockfile change are for this machine only: never commit them.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packCore } from './pack-core.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith('--'));
if (!target) {
  console.error('Usage: node scripts/use-local-core.mjs <framework repo> [--restore]');
  process.exit(1);
}
const repo = resolve(target);
const workspaceFile = join(repo, 'pnpm-workspace.yaml');
const MARK = '# local @gridwise/core (scripts/use-local-core.mjs in core-gridwise); never commit\n';

const withoutOverride = (text) => {
  const at = text.indexOf(`\n${MARK}`);
  return at === -1 ? text : text.slice(0, at + 1);
};

const before = withoutOverride(readFileSync(workspaceFile, 'utf8'));
if (args.includes('--restore')) {
  writeFileSync(workspaceFile, before);
  execFileSync('git', ['-C', repo, 'checkout', '--', 'pnpm-lock.yaml'], { stdio: 'inherit' });
  console.log(`${basename(repo)}: override removed and pnpm-lock.yaml restored. Run \`pnpm install\` there once core is on npm.`);
} else {
  if (/^overrides:/m.test(before)) throw new Error(`${workspaceFile} already has overrides; add @gridwise/core to them by hand`);
  execFileSync('pnpm', ['build'], { cwd: root, stdio: 'inherit' });
  // A new folder each time: pnpm caches a tarball by its path.
  const tarball = packCore(mkdtempSync(join(tmpdir(), 'gridwise-core-')));
  writeFileSync(workspaceFile, `${before}${before.endsWith('\n') ? '' : '\n'}\n${MARK}overrides:\n  '@gridwise/core': 'file:${tarball}'\n`);
  execFileSync('pnpm', ['install', '--no-frozen-lockfile'], { cwd: repo, stdio: 'inherit' });
  console.log(`${basename(repo)} now uses ${tarball}`);
}
