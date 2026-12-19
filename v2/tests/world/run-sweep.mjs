// The long no-traps sweep, with the real controller on the generated city:
//   node v2/tests/world/run-sweep.mjs [story state, or all] [one in how many, 1 for every one] [slice]
import { join } from 'node:path';
import { createServer } from 'vite';

const here = import.meta.dirname, src = join(here, '../../src');
const vite = await createServer({ root: src, configFile: false, logLevel: 'error', cacheDir: join(here, '../../.vite/sweep'), server: { middlewareMode: true, hmr: false, ws: false, fs: { strict: false } }, optimizeDeps: { noDiscovery: true } });
try {
  const { sweep, STATES, SLICE } = await vite.ssrLoadModule(`/@fs${join(here, 'sweep.ts')}`);
  const [which = 'all', every = '1', only] = process.argv.slice(2);
  let bad = 0;
  for (const s of which === 'all' ? STATES : [which]) bad += await sweep(s, Number(every), (line) => console.log(line), only ? SLICE : null);
  process.exitCode = bad ? 1 : 0;
} finally {
  await vite.close();
}
