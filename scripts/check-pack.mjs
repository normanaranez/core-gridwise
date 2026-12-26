#!/usr/bin/env node
/**
 * Packs @gridwise/core and installs the tarball into an empty project, as npm users get it: the manifest holds no local
 * paths, plain Node can import it, the Excel writer stays lazy, and its types resolve under `bundler` and `nodenext`.
 * Run after `pnpm build`. `--published <version>` checks the copy on npm instead.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packCore } from './pack-core.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = mkdtempSync(join(tmpdir(), 'core-pack-'));
const run = (cmd, args) => execFileSync(cmd, args, { cwd: dir, stdio: 'inherit' });
try {
  const at = process.argv.indexOf('--published');
  const tarball = at === -1 ? packCore(dir) : `@gridwise/core@${process.argv[at + 1]}`;
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ private: true, type: 'module' }));
  // An empty cache: npm otherwise reuses a local tarball with the same hash and downloads nothing.
  run('npm', ['install', '--cache', join(dir, '.npm-cache'), '--no-audit', '--no-fund', '--silent', tarball]);

  const installed = readFileSync(join(dir, 'node_modules/@gridwise/core/package.json'), 'utf8');
  if (/"(file|link|workspace|catalog):/.test(installed)) throw new Error('the packed manifest has a local dependency');
  for (const file of ['LICENSE', 'README.md', 'CHANGELOG.md']) readFileSync(join(dir, 'node_modules/@gridwise/core', file));

  writeFileSync(
    join(dir, 'use.mjs'),
    `import { registerHooks } from 'node:module';
const loaded = [];
registerHooks({ load(url, context, next) { loaded.push(url); return next(url, context); } });
const core = await import('@gridwise/core');
if (core.matchFilter('Ada', { kind: 'text', op: 'contains', value: 'ad' }) !== true) throw new Error('matchFilter is broken');
if (loaded.some((url) => url.includes('exportExcel') || url.includes('write-excel-file'))) throw new Error('the Excel export is loaded eagerly');
const { toExcelRows } = await import('@gridwise/core/export-excel');
if (toExcelRows({ headerRows: [], columns: [], rows: [[1]] })[0][0].value !== 1) throw new Error('toExcelRows is broken');
if (loaded.some((url) => url.includes('write-excel-file'))) throw new Error('write-excel-file is loaded before an export');
`,
  );
  run(process.execPath, ['use.mjs']);

  writeFileSync(
    join(dir, 'use.ts'),
    `import { sanitizeConfig, resolveEditor, type GridConfig, type GridLocale } from '@gridwise/core';
import { exportExcel } from '@gridwise/core/export-excel';
export const config: GridConfig = sanitizeConfig({}, { tree: [], alignment: {}, columnVisibility: {}, density: 'standard', sidebarOpen: false, version: 1 });
// Fails when the types silently resolve to any.
// @ts-expect-error density is one of three names
config.density = 'huge';
export const editor: 'text' | 'number' | 'select' | 'date' | 'checkbox' | (() => void) = resolveEditor<() => void>({});
export type Loading = GridLocale['loading'];
export const save: Promise<void> = exportExcel({ headerRows: [], columns: [], rows: [] }, 'a');
`,
  );
  const tsc = join(root, 'node_modules/.bin/tsc');
  for (const [module, moduleResolution] of [['esnext', 'bundler'], ['nodenext', 'nodenext']]) {
    run(tsc, ['--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--lib', 'es2022,dom,dom.iterable', '--module', module, '--moduleResolution', moduleResolution, 'use.ts']);
  }
  console.log('Pack check passed: installs, imports in Node, lazy Excel writer, types under bundler and nodenext.');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
