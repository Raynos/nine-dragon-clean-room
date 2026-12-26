import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from 'vite';

// The soundtrack page (tools/media/trailer/audio.html) on a dev server of its own: no HMR, and its cache in the temp folder, so that it never
// disturbs another dev server and a render leaves the repo clean. The root is the repo, so audio.ts can import the game's own audio.
export default defineConfig({
  base: './',
  root: new URL('../../..', import.meta.url).pathname,
  cacheDir: join(tmpdir(), 'nine-dragon-media-vite-audio'),
  server: { host: '127.0.0.1', hmr: false },
});
