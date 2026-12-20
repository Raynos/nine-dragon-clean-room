// The heads of everybody the game knows by name, worked out when hero/ has changed and shipped as files of their own
// (src/heads/). The sculpt, the hair and the shapes a face makes all come from src/hero: nothing is kept by hand.
// Kept in v2/.vite between runs, as the ground is (ground.ts).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { runnerImport, type Plugin } from 'vite';

const V2 = resolve(import.meta.dirname, '..'), KEEP = join(V2, '.vite/heads');
const files = (dir: string): string[] => readdirSync(join(V2, dir), { withFileTypes: true, recursive: true }).filter((f) => f.isFile() && f.name.endsWith('.ts')).map((f) => join(f.parentPath, f.name)).sort();

export async function headsFile(screen: string, part: string): Promise<Buffer> {
  const h = createHash('sha256');
  for (const f of [...files('src/hero'), ...files('src/heads'), join(V2, 'hero/cast.ts'), join(V2, 'src/game/magpie.ts')]) h.update(readFileSync(f));
  const kept = join(KEEP, `${h.digest('hex').slice(0, 16)}-${screen}-${part}`);
  if (existsSync(kept)) return readFileSync(kept);
  const { module } = await runnerImport<{ bakeHeads(screen: string, part: string): Uint8Array }>(join(V2, 'src/heads/bake.ts'), { configFile: false, root: V2, logLevel: 'error' });
  const out = gzipSync(module.bakeHeads(screen, part), { level: 9 });
  mkdirSync(KEEP, { recursive: true });
  writeFileSync(kept, out);
  return out;
}

const ID = /^virtual:(heads\.(phone|desktop)\.(first|rest|stack|square|cleavers))$/, AT = /^\/(phone|desktop)\.(first|rest|stack|square|cleavers)/;
export function heads(): Plugin {
  let serve = false;
  return {
    name: 'nine-dragon-heads',
    configResolved(c) { serve = c.command === 'serve'; },
    resolveId: (id) => (ID.test(id) ? `\0${id}` : undefined),
    async load(id) {
      const [, name, screen, part] = (id.startsWith('\0') && ID.exec(id.slice(1))) || [];
      if (!name) return;
      if (serve || process.env.VITEST) return `export default '/heads/${screen}.${part}';`;
      const t = performance.now(), source = await headsFile(screen, part), ref = this.emitFile({ type: 'asset', name, source });
      this.info(`${name}: ${(source.length / 1e6).toFixed(2)} MB in ${((performance.now() - t) / 1000).toFixed(1)} s`);
      return `export default import.meta.ROLLUP_FILE_URL_${ref};`;
    },
    configureServer(server) {
      server.middlewares.use('/heads', (req, res, next) => {
        const [, screen, part] = AT.exec(req.url ?? '') ?? [];
        if (!screen) return next();
        headsFile(screen, part).then((b) => { res.setHeader('content-type', 'application/octet-stream'); res.setHeader('cache-control', 'no-store'); res.end(b); }, (e) => { console.error(e); res.statusCode = 500; res.end(String(e)); });
      });
    },
  };
}
