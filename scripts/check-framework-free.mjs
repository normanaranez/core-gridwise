#!/usr/bin/env node
/**
 * Fails when @gridwise/core reaches for a UI framework: an import in packages/core/src, or a dependency or peer
 * dependency in its package.json. `@tanstack/table-core` is allowed; the TanStack framework adapters aren't.
 *
 * CORE_DIR: the package to check (default packages/core).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const core = resolve(process.env.CORE_DIR ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'packages', 'core'));
const FRAMEWORK = /^(react|react-dom|vue|svelte|solid-js|preact|lit|esm-env|@vue\/.+|@angular\/.+|@sveltejs\/.+|@dnd-kit\/.+|@tanstack\/(react|vue|svelte|angular|solid|preact|lit|qwik|ember|alpine)-.+|@gridwise\/.+)(\/.*)?$/;
// Static imports and re-exports, side-effect imports, dynamic imports, require, and `import('x')` types.
const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)(['"`])([^'"`\n]+)\1/g;

const problems = [];
const files = readdirSync(join(core, 'src'), { recursive: true, encoding: 'utf8' }).filter((f) => /\.[cm]?[jt]sx?$/.test(f));
if (!files.length) problems.push(`no source files under ${join(core, 'src')}`);
for (const file of files) {
  const text = readFileSync(join(core, 'src', file), 'utf8');
  for (const match of text.matchAll(SPECIFIER)) {
    if (FRAMEWORK.test(match[2])) problems.push(`src/${file}: imports ${match[2]}`);
  }
}
const manifest = JSON.parse(readFileSync(join(core, 'package.json'), 'utf8'));
for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
  for (const name of Object.keys(manifest[field] ?? {})) {
    if (FRAMEWORK.test(name)) problems.push(`package.json: ${field} has ${name}`);
  }
}

if (problems.length) {
  console.error(`@gridwise/core must stay framework-free:\n${problems.join('\n')}`);
  process.exit(1);
}
console.log(`Framework-free: ${files.length} source files.`);
