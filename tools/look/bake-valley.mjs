// Works out the city behind the second mission once, so that no page has to: the valley under the railway and what one sees from the wall's top.
//   node tools/look/bake-valley.mjs          after every change to src/look/towers/clothe.ts or mesh.ts, or to what one of the PLACES is made of
// tests/look/valley-towers.test.ts says when it has been forgotten.
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createServer } from 'vite';

/** what makes them, and the folder that gets towers.bin (zipped) and towers.json */
const PLACES = [['/src/rides/valley-bake.ts', 'src/rides/valley'], ['/src/one/m2/valley-bake.ts', 'src/one/m2/valley'], ['/src/look/terrace/valley-bake.ts', 'src/look/terrace/valley']];
// (one of them alone: ... bake-valley.mjs . m3)
const only = process.argv[3] ?? '';
const root = process.argv[2] ?? fileURLToPath(new URL('../..', import.meta.url)), server = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
try {
  for (const [module, folder] of PLACES.filter(([, f]) => f.includes(only))) {
    const { bake } = await server.ssrLoadModule(module), from = Date.now(), { bytes, list } = bake(), zipped = gzipSync(bytes, { level: 9 }), put = (name, what) => { const f = `${root}/${folder}/${name}`; writeFileSync(f + '.new', what); renameSync(f + '.new', f); };
    mkdirSync(`${root}/${folder}`, { recursive: true }); put('towers.bin', zipped); put('towers.json', JSON.stringify(list));
    console.log(`${folder}: ${Object.entries(list).map(([k, packs]) => `${k} ${packs.map((p) => `${p.n} ${p.round ? 'round' : 'boxes'}`).join(' and ')}`).join(', ')}; ${((Date.now() - from) / 1000).toFixed(1)} s; ${(bytes.length / 1e6).toFixed(2)} MB, zipped ${(zipped.length / 1e6).toFixed(2)}`);
  }
} finally { await server.close(); }
