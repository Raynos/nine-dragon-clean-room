// The voice clips, from v2/voices/ if the repo has them (build.mjs --repo puts them there), else from where build.mjs left
// them on this machine, to the page: served in dev, copied into a build. A build on a machine that has none is still whole, with subtitles and moving mouths and no voices.
//   VITE_VOICES=https://.../    the page fetches them from there, and the build copies none
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import type { Plugin } from 'vite';

export const STORE = process.env.VOICE_STORE ?? join(homedir(), '.cache', 'nine-dragon-voices', 'built');
const REPO = join(import.meta.dirname, '../../voices');
const find = (name: string): string | undefined => [REPO, STORE].map((d) => join(d, name)).find((f) => existsSync(f));
const names = (): string[] => Object.entries(JSON.parse(readFileSync(join(import.meta.dirname, '../../src/audio/voices/stamps.json'), 'utf8')) as Record<string, string>).map(([k, s]) => `${k}.${s}.m4a`);

export function voices(): Plugin {
  return {
    name: 'nine-dragon-voices',
    configureServer(server) {
      server.middlewares.use('/voices/', (req, res) => {
        const f = find(basename(decodeURIComponent((req.url ?? '').split('?')[0])));
        if (!f?.endsWith('.m4a')) { res.statusCode = 404; res.end(); return; }
        res.setHeader('content-type', 'audio/mp4'); res.setHeader('cache-control', 'max-age=31536000, immutable');
        res.end(readFileSync(f));
      });
    },
    generateBundle() {
      if (process.env.VITE_VOICES || process.env.VITEST) return;
      let n = 0, bytes = 0, gone = 0;
      for (const name of names()) { const f = find(name); if (!f) { gone++; continue; } const source = readFileSync(f); this.emitFile({ type: 'asset', fileName: `voices/${name}`, source }); n++; bytes += source.length; }
      this.info(`voices: ${n} clips, ${(bytes / 1e6).toFixed(1)} MB${gone ? `; ${gone} not on this machine, they stay silent` : ''}`);
    },
  };
}
