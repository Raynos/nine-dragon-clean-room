import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { voices } from './tools/voice/ship.ts';

// Nine Dragon City V2. Its own root, port and cache; it never imports the old game in /src.
export default defineConfig({
  root: import.meta.dirname,
  base: './',
  plugins: [voices()],
  // in the tree, not in node_modules: agents' worktrees share one node_modules
  cacheDir: resolve(import.meta.dirname, '.vite'),
  server: { port: 47329, strictPort: true, host: true },
  preview: { port: 47329, strictPort: true, host: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  // the simulations run long when many agents share this machine: a slow run is not a wrong one
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 30000 },
} as any);
