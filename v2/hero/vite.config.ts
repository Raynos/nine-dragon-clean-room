import { resolve } from 'node:path';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { defineConfig, type Plugin } from 'vite';
import { voices as gameVoices } from '../tools/voice/ship.ts';

// The hero viewer: a standalone page for the Courier and the crowd. It never imports the game.
// POST /__shot/<name>.jpg saves a frame under shots/, so the page can shoot its own boards and clips.
const shots = resolve(import.meta.dirname, 'shots');
// Clips, their frames and anything large live outside the repo; so do the voice lines the scene speaks.
const cache = resolve(homedir(), '.cache/nine-dragon-hero');
const voices = resolve(homedir(), '.cache/nine-dragon-voices/en-acted');
const saveShots: Plugin = {
  name: 'hero-shots',
  configureServer(server) {
    server.middlewares.use('/__voice/', (req, res) => {
      const name = decodeURIComponent((req.url ?? '').replace(/^\//, '').split('?')[0]), file = resolve(voices, name);
      if (!/^[\w.-]+\.(wav|json)$/.test(name) || !existsSync(file)) { res.statusCode = 404; res.end('no such line'); return; }
      res.setHeader('Content-Type', name.endsWith('.wav') ? 'audio/wav' : 'application/json'); res.end(readFileSync(file));
    });
    for (const [route, dir] of [['/__shot/', shots], ['/__cache/', cache]] as const) server.middlewares.use(route, (req, res) => {
      const name = decodeURIComponent((req.url ?? '').replace(/^\//, '').split('?')[0]);
      if (req.method !== 'POST' || !/^[\w.-]+(\/[\w.-]+)?\.(jpg|json)$/.test(name) || name.includes('..')) { res.statusCode = 400; res.end('bad name'); return; }
      const chunks: Buffer[] = [];
      req.on('data', (c: Buffer) => chunks.push(c));
      req.on('end', () => {
        const file = resolve(dir, name);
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
  // square.html is the game's own scene player in the real square: it fetches the game's voices
  plugins: [saveShots, gameVoices()],
  server: { port: 47342, strictPort: true, host: '127.0.0.1', fs: { allow: [resolve(import.meta.dirname, '../..')] } },
});
