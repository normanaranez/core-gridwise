// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build, type Rolldown } from 'vite';

const entry = fileURLToPath(new URL('../../src/core/warnOnce.ts', import.meta.url));

/** Bundles warnOnce as an app's bundler would, then calls it where `process` doesn't exist, as in a browser. */
async function warningsInBrowser(nodeEnv: string | undefined): Promise<string[]> {
  const output = (await build({
    configFile: false,
    logLevel: 'silent',
    define: nodeEnv === undefined ? {} : { 'process.env.NODE_ENV': JSON.stringify(nodeEnv) },
    build: { write: false, minify: false, lib: { entry, name: 'lib', formats: ['iife'] } },
  })) as Rolldown.RolldownOutput[];
  const warnings: string[] = [];
  const console = { warn: (message: string) => warnings.push(message) };
  runInNewContext(`${output[0]!.output[0].code}\nlib.warnOnce('a');`, { console });
  return warnings;
}

test('a development bundle warns in the browser', async () => {
  expect(await warningsInBrowser('development')).toEqual(['a']);
});

test('a production bundle is silent in the browser', async () => {
  expect(await warningsInBrowser('production')).toEqual([]);
});

test('without a bundler to say which build it is, nothing is logged and nothing throws', async () => {
  expect(await warningsInBrowser(undefined)).toEqual([]);
});
