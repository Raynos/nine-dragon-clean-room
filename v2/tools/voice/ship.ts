// Baked mouth tracks are fetched as JSON. The build gives the directory a content version without a URL table in the app.
// The voice clips, from v2/voices/ if the repo has them (build.mjs --repo puts them there), else from where build.mjs left
// them on this machine, to the page: served in dev, copied into a build. A build on a machine that has none is still whole, with subtitles and moving mouths and no voices.
//   VITE_VOICES=https://.../    the page fetches them from there, and the build copies none
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import type { Plugin } from 'vite';

export const STORE = process.env.VOICE_STORE ?? join(homedir(), '.cache', 'nine-dragon-voices', 'built');
const REPO = join(import.meta.dirname, '../../voices');
const TRACKS = join(import.meta.dirname, '../../src/audio/voices/tracks');
const LOCAL = 'mouths/dev/';
const MODULE = 'virtual:voice-mouths';
const find = (name: string): string | undefined => [REPO, STORE].map((d) => join(d, name)).find((f) => existsSync(f));
const names = (): string[] => Object.entries(JSON.parse(readFileSync(join(import.meta.dirname, '../../src/audio/voices/stamps.json'), 'utf8')) as Record<string, string>).map(([k, s]) => `${k}.${s}.m4a`);

function readMouths() {
  const hash = createHash('sha256');
  const files = readdirSync(TRACKS).filter(name => name.endsWith('.json')).sort().map(name => {
    const source = readFileSync(join(TRACKS, name));
    hash.update(name).update('\0').update(source).update('\0');
    return { name, source };
  });
  return { path: `mouths/${hash.digest('hex').slice(0, 16)}/`, files };
}

export function voices(): Plugin {
  let build = false;
  let mouths: ReturnType<typeof readMouths> | undefined;
  return {
    name: 'nine-dragon-voices',
    configResolved(config) { build = config.command === 'build'; },
    resolveId(id) { if (id === MODULE) return `\0${MODULE}`; },
    load(id) {
      if (id !== `\0${MODULE}`) return;
      const path = build ? (mouths ??= readMouths()).path : LOCAL;
      return `export default ${JSON.stringify(path)};`;
    },
    configureServer(server) {
      server.middlewares.use(`/${LOCAL}`, (req, res) => {
        const name = basename((req.url ?? '').split('?')[0]), file = join(TRACKS, name);
        if (!name.endsWith('.json') || !existsSync(file)) { res.statusCode = 404; res.end(); return; }
        res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store');
        res.end(readFileSync(file));
      });
      server.middlewares.use('/voices/', (req, res) => {
        const f = find(basename(decodeURIComponent((req.url ?? '').split('?')[0])));
        if (!f?.endsWith('.m4a')) { res.statusCode = 404; res.end(); return; }
        res.setHeader('content-type', 'audio/mp4'); res.setHeader('cache-control', 'max-age=31536000, immutable');
        res.end(readFileSync(f));
      });
    },
    generateBundle() {
      if (process.env.VITEST) return;
      const { path, files } = (mouths ??= readMouths());
      for (const { name, source } of files) this.emitFile({ type: 'asset', fileName: path + name, source });
      this.info(`mouths: ${files.length} on-demand JSON tracks`);
      if (process.env.VITE_VOICES) return;
      let n = 0, bytes = 0, gone = 0;
      for (const name of names()) { const f = find(name); if (!f) { gone++; continue; } const source = readFileSync(f); this.emitFile({ type: 'asset', fileName: `voices/${name}`, source }); n++; bytes += source.length; }
      this.info(`voices: ${n} clips, ${(bytes / 1e6).toFixed(1)} MB${gone ? `; ${gone} not on this machine, they stay silent` : ''}`);
    },
  };
}
