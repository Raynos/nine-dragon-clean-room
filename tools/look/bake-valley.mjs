// Works out the houses of the railway's valley once, so that no page has to: src/rides/valley/towers.bin (zipped) and towers.json.
//   node tools/look/bake-valley.mjs          after every change to src/look/towers/clothe.ts or mesh.ts, src/rides/valley-*.ts or valleyBlocks()
// tests/look/valley-towers.test.ts says when it has been forgotten.
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createServer } from 'vite';

const root = process.argv[2] ?? fileURLToPath(new URL('../..', import.meta.url)), server = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
try {
  const { bake } = await server.ssrLoadModule('/src/rides/valley-bake.ts'), from = Date.now(), { bytes, list, slopes } = bake(), zipped = gzipSync(bytes, { level: 9 }), put = (name, what) => { const f = `${root}/src/rides/valley/${name}`; writeFileSync(f + '.new', what); renameSync(f + '.new', f); };
  mkdirSync(`${root}/src/rides/valley`, { recursive: true }); put('towers.bin', zipped); put('towers.json', JSON.stringify(list));
  for (const k of ['both', 'power']) console.log(`${k}: ${list[k].map((p) => `${p.n} ${p.round ? 'round' : 'boxes'}`).join(', ')}`);
  console.log(`${slopes} houses on the slopes; ${((Date.now() - from) / 1000).toFixed(1)} s; ${(bytes.length / 1e6).toFixed(2)} MB, zipped ${(zipped.length / 1e6).toFixed(2)}`);
} finally { await server.close(); }
