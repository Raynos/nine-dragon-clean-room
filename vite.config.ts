import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { port: 47319, strictPort: true, host: true },
  preview: { port: 47319, strictPort: true, host: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
} as any);
