import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };

const external = Object.keys(pkg.dependencies);

export default defineConfig({
  build: {
    lib: { entry: { index: 'src/index.ts', 'export-excel': 'src/features/export/exportExcel.ts' }, formats: ['es'] },
    rollupOptions: {
      external: (id) => external.some((dep) => id === dep || id.startsWith(`${dep}/`)),
      output: { preserveModules: true, preserveModulesRoot: 'src', entryFileNames: '[name].js' },
    },
    sourcemap: true,
    emptyOutDir: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.ts'],
  },
});
