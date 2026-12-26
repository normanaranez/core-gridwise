// @vitest-environment node
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../../src/', import.meta.url));
const modules = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'));
const BROWSER_GLOBALS = ['window', 'document', 'localStorage', 'sessionStorage'];

// Core runs during server rendering, so importing it must not even look at a browser global.
test('importing a module reads no browser global', async () => {
  expect(modules.length).toBeGreaterThan(30);
  const touched: string[] = [];
  let current = '';
  for (const name of BROWSER_GLOBALS) {
    Object.defineProperty(globalThis, name, {
      configurable: true,
      get: () => {
        touched.push(`${current}: ${name}`);
        return undefined;
      },
    });
  }
  try {
    for (const file of modules) {
      current = file;
      await import(/* @vite-ignore */ `${src}${file}`);
    }
  } finally {
    for (const name of BROWSER_GLOBALS) Reflect.deleteProperty(globalThis, name);
  }
  expect(touched).toEqual([]);
});
