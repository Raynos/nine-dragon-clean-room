// Works out the houses of the cable car's gorge once, so that no page has to: src/rides/gorge/towers.bin (zipped) and towers.json.
//   node tools/look/bake-towers.mjs          after every change to src/look/towers/clothe.ts, src/rides/gorge-*.ts or outline() and realCity() in src/rides/cable-gorge.ts
// tests/look/towers.test.ts says when it has been forgotten.
import { renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createServer } from 'vite';

const root = process.argv[2] ?? fileURLToPath(new URL('../..', import.meta.url)), server = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
try {
  const { bake } = await server.ssrLoadModule('/src/rides/gorge-bake.ts'), { bytes, list } = bake(), put = (name, what) => { const f = `${root}/src/rides/${name}`; writeFileSync(f + '.new', what); renameSync(f + '.new', f); };
  const zipped = gzipSync(bytes, { level: 9 }); put('gorge/towers.bin', zipped); put('gorge/towers.json', JSON.stringify(list));
  for (const k of ['round', 'real']) console.log(`${k}: ${list[k].packs.map((p) => `${p.n} ${p.round ? 'round' : 'boxes'}`).join(', ')}; ${list[k].signs.length} signs, ${list[k].spots.length} balconies`);
  console.log(`${(bytes.length / 1e6).toFixed(2)} MB, zipped ${(zipped.length / 1e6).toFixed(2)} (2 at most)`);
} finally { await server.close(); }
