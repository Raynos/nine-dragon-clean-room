import { resolve, join, basename } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { defineConfig, type Plugin } from 'vite';

// The look kit's standalone proof page. It imports src/look and nothing else of the game.
//   pnpm exec vite --config tools/look/vite.config.ts      then http://127.0.0.1:47341/
// The dev server also takes frames the page shoots of itself (POST /__shot?name=x.jpg&dir=...),
// so stills and clips are the canvas's own pixels with the frame's numbers printed on them.
const here = import.meta.dirname;
const SHOTS = resolve(here, 'shots');
// frames and clips are kept out of the repo: LOOK_CACHE, or ~/.cache/nine-dragon-look
const CACHE = process.env.LOOK_CACHE ?? resolve(homedir(), '.cache', 'nine-dragon-look');
const FRAMES = process.env.LOOK_FRAMES ?? resolve(CACHE, 'frames');

function shotReceiver(): Plugin {
  return {
    name: 'look-shot-receiver',
    configureServer(server) {
      server.middlewares.use('/__shot', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
        const url = new URL(req.url ?? '', 'http://x');
        const name = basename(url.searchParams.get('name') ?? '');
        if (!/^[a-z0-9][a-z0-9._-]*\.jpg$/u.test(name)) { res.statusCode = 400; res.end('bad name'); return; }
        const dir = url.searchParams.get('dir') === 'frames' ? FRAMES : SHOTS;
        const chunks: Buffer[] = [];
        req.on('data', (c: Buffer) => chunks.push(c));
        req.on('end', () => {
          mkdirSync(dir, { recursive: true });
          writeFileSync(join(dir, name), Buffer.concat(chunks));
          res.end('ok');
        });
      });
    },
  };
}

export default defineConfig({
  root: here,
  base: './',
  cacheDir: resolve(here, '../..', '.vite', 'look'),
  plugins: [shotReceiver()],
  server: { port: 47341, strictPort: true, host: '127.0.0.1', fs: { allow: [resolve(here, '..', '..')] } },
  build: { target: 'es2022', outDir: resolve(here, '../..', '.vite', 'look-dist'), chunkSizeWarningLimit: 4000 },
});
