// What is worked out of the hand-built places once, when they have changed, and shipped as files of their own: the
// way-finder (src/ground/flat-nav.ts) and the daylight (src/ground/shade.ts). Kept in .vite between runs.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runnerImport, type Plugin } from 'vite';

const ROOT = resolve(import.meta.dirname, '..'), KEEP = join(ROOT, '.vite/ground');
const files = (dir: string): string[] => readdirSync(join(ROOT, dir), { withFileTypes: true, recursive: true }).filter((f) => f.isFile() && f.name.endsWith('.ts')).map((f) => join(f.parentPath, f.name)).sort();

const FILES = { 'stack.nav': 'bakeStack', 'sunny.nav': 'bakeSunny', 'sunny.day': 'bakeShade' } as const;
type Name = keyof typeof FILES;

// Vite loads the two city assets in parallel, each in an independent
// runner. Their Rapier module is shared but their Physics singletons are
// not. Let the first runner bring up the Wasm module before the next.
let ready = Promise.resolve();
export function groundFile(name: Name): Promise<Buffer> {
  if (name === 'sunny.day') return bake(name);
  const result = ready.then(() => bake(name));
  ready = result.then(() => {}, () => {});
  return result;
}

async function bake(name: Name): Promise<Buffer> {
  const h = createHash('sha256');
  for (const f of [...files('src/places'), ...files('src/ground'), join(ROOT, 'src/cityscape/faces.ts'), join(ROOT, 'src/look/street-plan.ts'), join(ROOT, 'docs/v2/stack-plan.data.mjs'), join(ROOT, 'docs/v2/stack-plan.slice.mjs'), join(ROOT, 'docs/v2/stack-plan.model.mjs'), join(ROOT, 'docs/v2/stack/geometry.json'), join(ROOT, 'src/metrics.ts'), join(ROOT, 'src/core/physics.ts'), join(ROOT, 'docs/v2/city-plan.json')]) h.update(readFileSync(f));
  const kept = join(KEEP, `${h.digest('hex').slice(0, 16)}-${name}`);
  if (existsSync(kept)) return readFileSync(kept);
  const { module } = await runnerImport<Record<(typeof FILES)[Name], () => Promise<ArrayBuffer>>>(join(ROOT, 'src/ground/sunny-bake.ts'), { configFile: false, root: ROOT, logLevel: 'error' });
  const out = Buffer.from(await module[FILES[name]]());
  mkdirSync(KEEP, { recursive: true });
  writeFileSync(kept, out);
  return out;
}

const ID = /^virtual:(stack\.nav|sunny\.(?:nav|day))$/;
/** `import url from 'virtual:sunny.nav'`: named after what is in it, so that no page is given an older city's file */
export function ground(): Plugin {
  let serve = false;
  return {
    name: 'nine-dragon-ground',
    configResolved(c) { serve = c.command === 'serve'; },
    resolveId: (id) => (ID.test(id) ? `\0${id}` : undefined),
    async load(id) {
      const name = id.startsWith('\0') ? (ID.exec(id.slice(1))?.[1] as Name | undefined) : undefined;
      if (!name) return;
      if (serve || process.env.VITEST) return `export default '/ground/${name}';`;
      const t = performance.now(), source = await groundFile(name), ref = this.emitFile({ type: 'asset', name, source });
      this.info(`${name}: ${(source.length / 1e6).toFixed(2)} MB in ${((performance.now() - t) / 1000).toFixed(1)} s`);
      return `export default import.meta.ROLLUP_FILE_URL_${ref};`;
    },
    configureServer(server) {
      for (const name of Object.keys(FILES) as Name[]) server.middlewares.use(`/ground/${name}`, (_, res) => {
        groundFile(name).then((b) => { res.setHeader('content-type', 'application/octet-stream'); res.setHeader('cache-control', 'no-store'); res.end(b); }, (e) => { console.error(e); res.statusCode = 500; res.end(String(e)); });
      });
    },
  };
}
