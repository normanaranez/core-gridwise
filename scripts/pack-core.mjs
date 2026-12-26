import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const core = join(dirname(fileURLToPath(import.meta.url)), '..', 'packages', 'core');

/** Packs the built package into `dir` and returns the tarball's path. Run `pnpm build` first. */
export function packCore(dir) {
  execFileSync('pnpm', ['pack', '--pack-destination', dir], { cwd: core, stdio: 'ignore' });
  const name = readdirSync(dir).find((f) => /^gridwise-core-.*\.tgz$/.test(f));
  if (!name) throw new Error(`pnpm pack wrote no tarball into ${dir}`);
  return join(dir, name);
}
