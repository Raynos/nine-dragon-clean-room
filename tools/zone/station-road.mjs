// Dresses the houses along Station Road once, so that no page has to (src/districts/station-road/bake.ts). After every new city and every change there:
//   node tools/zone/station-road.mjs <the city's .city.gz>          the file that the page gets, as in .vite/films
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createServer } from 'vite';

const file = process.argv[2]; if (!file) throw new Error('which city? node tools/zone/station-road.mjs <file.city.gz>');
const root = fileURLToPath(new URL('../..', import.meta.url)), server = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
try {
  const told = JSON.parse(gunzipSync(readFileSync(file))), { bake } = await server.ssrLoadModule('/src/districts/station-road/bake.ts'), { bytes, list, covers, stair, blocks, houses } = bake({ pieces: told.city.pieces, rows: told.drawn.rows, bars: told.drawn.bars, palette: told.palette }), zipped = gzipSync(bytes, { level: 9 });
  const put = (name, what) => { const to = `${root}/src/districts/station-road/${name}`; writeFileSync(`${to}.new`, what); renameSync(`${to}.new`, to); };
  put('towers.bin', zipped); put('towers.json', JSON.stringify(list)); put('stair.json', JSON.stringify(stair).replaceAll('],[', '],\n[')); put('covers.json', JSON.stringify(covers).replaceAll('{"min"', '\n{"min"'));
  console.log(`${houses} houses, ${blocks} blocks in ${Object.values(list).flat().length} draws, ${covers.length} covers, ${(zipped.length / 1e6).toFixed(2)} MB`);
} finally { await server.close(); }
