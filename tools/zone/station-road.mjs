// Dresses the houses along Station Road once, so that no page has to (src/districts/station-road/bake.ts). After every new city and every change there:
//   node tools/zone/station-road.mjs <the city's .city.gz> [<folder>]    the file that the page gets, as in .vite/films; a folder: only that one
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createServer } from 'vite';

const file = process.argv[2]; if (!file) throw new Error('which city? node tools/zone/station-road.mjs <file.city.gz>');
const root = fileURLToPath(new URL('../..', import.meta.url)), server = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
try {
  const told = JSON.parse(gunzipSync(readFileSync(file))), city = { pieces: told.city.pieces, rows: told.drawn.rows, bars: told.drawn.bars, palette: told.palette };
  // (houses whose ground storey a district has opened begin a storey higher here as well)
  const { raise } = await server.ssrLoadModule('/src/zone/city/undress.ts'), { CARDS } = await server.ssrLoadModule('/src/zone/city/district.ts'); for (const { at, to } of CARDS.flatMap((c) => c.raised ?? [])) city.pieces = city.pieces.map((p) => raise(p, at, to));
  for (const part of process.argv[3] ? [process.argv[3]] : ['station-road', 'station-road-north', 'hum-stair', 'temple-stair']) {
  const { bake } = await server.ssrLoadModule(`/src/districts/${part}/bake.ts`), { bytes, list, covers, stair, blocks, houses } = bake(city), zipped = gzipSync(bytes, { level: 9 });
  const put = (name, what) => { const to = `${root}/src/districts/${part}/${name}`; writeFileSync(`${to}.new`, what); renameSync(`${to}.new`, to); };
  put('towers.bin', zipped); put('towers.json', JSON.stringify(list)); put('stair.json', JSON.stringify(stair).replaceAll('],[', '],\n[')); put('covers.json', JSON.stringify(covers).replaceAll('{"min"', '\n{"min"'));
  console.log(`${part}: ${houses} houses, ${blocks} blocks in ${Object.values(list).flat().length} draws, ${covers.length} covers, ${(zipped.length / 1e6).toFixed(2)} MB`);
  }
} finally { await server.close(); }
