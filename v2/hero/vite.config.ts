import { resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

// The hero viewer: a standalone page for the Courier and the crowd. It never imports the game.
// POST /__shot/<name>.jpg saves a frame under shots/, so the page can shoot its own boards and clips.
const shots = resolve(import.meta.dirname, 'shots');
const saveShots: Plugin = {
  name: 'hero-shots',
  configureServer(server) {
    server.middlewares.use('/__shot/', (req, res) => {
      const name = decodeURIComponent((req.url ?? '').replace(/^\//, '').split('?')[0]);
      if (req.method !== 'POST' || !/^[\w.-]+(\/[\w.-]+)?\.(jpg|json)$/.test(name) || name.includes('..')) { res.statusCode = 400; res.end('bad name'); return; }
      const chunks: Buffer[] = [];
      req.on('data', (c: Buffer) => chunks.push(c));
      req.on('end', () => {
        const file = resolve(shots, name);
        mkdirSync(resolve(file, '..'), { recursive: true });
        writeFileSync(file, Buffer.concat(chunks));
        res.end('ok');
      });
    });
  },
};

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  cacheDir: resolve(import.meta.dirname, '.vite'),
  plugins: [saveShots],
  server: { port: 47342, strictPort: true, host: '127.0.0.1', fs: { allow: [resolve(import.meta.dirname, '../..')] } },
});
