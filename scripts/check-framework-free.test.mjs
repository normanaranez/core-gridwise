import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./check-framework-free.mjs', import.meta.url));

function run(source, manifest = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'framework-free-'));
  try {
    mkdirSync(join(dir, 'src'));
    writeFileSync(join(dir, 'src', 'a.ts'), source);
    writeFileSync(join(dir, 'package.json'), JSON.stringify(manifest));
    return spawnSync(process.execPath, [script], { env: { ...process.env, CORE_DIR: dir }, encoding: 'utf8' });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const BAD = [
  "import { useState } from 'react';",
  "import type { ReactNode } from 'react';",
  "import {\n  ref,\n} from 'vue';",
  "import 'svelte/store';",
  "export { signal } from '@angular/core';",
  "const r = await import('react-dom/client');",
  "type T = import('@tanstack/react-table').Row;",
  "import { createTable } from '@tanstack/svelte-table';",
];
for (const source of BAD) {
  test(`rejects ${JSON.stringify(source)}`, () => {
    const r = run(source);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, /src\/a\.ts: imports/);
  });
}

test('accepts table-core, write-excel-file and relative imports', () => {
  const r = run("import { x } from '@tanstack/table-core';\nimport y from 'write-excel-file/browser';\nimport { z } from './react.js';\n");
  assert.equal(r.status, 0, r.stderr);
});

test('rejects a framework peer dependency', () => {
  const r = run('export {};', { peerDependencies: { vue: '^3' } });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /peerDependencies has vue/);
});
