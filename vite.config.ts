import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { port: 5317, strictPort: true, host: true },
  preview: { port: 5317, strictPort: true, host: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
} as any);
