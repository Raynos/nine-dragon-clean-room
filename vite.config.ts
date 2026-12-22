import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// The tests (`pnpm test`). The game itself is served and built by vite.pages.config.ts.
export default defineConfig({
  root: import.meta.dirname,
  // in the tree, not in node_modules: copies made for tests share one node_modules
  cacheDir: resolve(import.meta.dirname, '.vite'),
  // the simulations run long when many agents share this machine: a slow run is not a wrong one
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 120000 },
} as any);
