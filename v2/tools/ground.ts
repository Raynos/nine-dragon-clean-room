// The Sunny City's way-finder as a file of its own (src/ground/): worked out from the hand-built places when they have
// changed, kept in v2/.vite between runs, served in dev and put into a build as ground/sunny.nav.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runnerImport, type Plugin } from 'vite';

const V2 = resolve(import.meta.dirname, '..'), KEEP = join(V2, '.vite/ground');
const files = (dir: string): string[] => readdirSync(join(V2, dir), { withFileTypes: true, recursive: true }).filter((f) => f.isFile() && f.name.endsWith('.ts')).map((f) => join(f.parentPath, f.name)).sort();

export async function groundFile(): Promise<Buffer> {
  const h = createHash('sha256');
  for (const f of [...files('src/places'), ...files('src/ground'), join(V2, 'src/metrics.ts'), join(V2, 'src/core/physics.ts')]) h.update(readFileSync(f));
  const kept = join(KEEP, `${h.digest('hex').slice(0, 16)}.nav`);
  if (existsSync(kept)) return readFileSync(kept);
  const { module } = await runnerImport<{ bakeSunny(): Promise<ArrayBuffer> }>(join(V2, 'src/ground/sunny-bake.ts'), { configFile: false, root: V2, logLevel: 'error' });
  const out = Buffer.from(await module.bakeSunny());
  mkdirSync(KEEP, { recursive: true });
  writeFileSync(kept, out);
  return out;
}

const ID = 'virtual:sunny-nav', SELF = `\0${ID}`;
/** `import url from 'virtual:sunny-nav'`: named after what is in it, so that no page is given an older city's file */
export function ground(): Plugin {
  let serve = false;
  return {
    name: 'nine-dragon-ground',
    configResolved(c) { serve = c.command === 'serve'; },
    resolveId: (id) => (id === ID ? SELF : undefined),
    async load(id) {
      if (id !== SELF) return;
      if (serve || process.env.VITEST) return "export default '/ground/sunny.nav';";
      const t = performance.now(), source = await groundFile(), ref = this.emitFile({ type: 'asset', name: 'sunny.nav', source });
      this.info(`ground: ${(source.length / 1e6).toFixed(2)} MB in ${((performance.now() - t) / 1000).toFixed(1)} s`);
      return `export default import.meta.ROLLUP_FILE_URL_${ref};`;
    },
    configureServer(server) {
      server.middlewares.use('/ground/sunny.nav', (_, res) => {
        groundFile().then((b) => { res.setHeader('content-type', 'application/octet-stream'); res.setHeader('cache-control', 'no-store'); res.end(b); }, (e) => { console.error(e); res.statusCode = 500; res.end(String(e)); });
      });
    },
  };
}
