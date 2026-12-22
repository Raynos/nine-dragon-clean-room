// Feels the walking floors of the city's open parts (src/zone/city/bake.ts) and writes them for the game to fetch.
//
//   node tools/zone/ways.mjs <the city's file, .city.gz>      writes src/zone/city/ways/<city>.ways
//
// Run it again for a new city, and when another part opens.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..'), path = process.argv[2], { city } = JSON.parse(readFileSync(join(ROOT, 'pages/city/now.json'), 'utf8'));
if (!path?.includes(city)) { console.error(`Give the file of the city that is out now, ${city}`); process.exit(1); }
const { bakeCityWays } = (await runnerImport(join(ROOT, 'src/zone/city/bake.ts'), { configFile: false, root: ROOT, logLevel: 'error' })).module;
const t = performance.now(), b = await bakeCityWays(JSON.parse(gunzipSync(readFileSync(path)).toString()));
if (b.file.length > 2e6) { console.error(`${(b.file.length / 1e6).toFixed(1)} MB is over the 2 MB a file in the repo may have. Not written`); process.exit(1); }
writeFileSync(join(ROOT, `src/zone/city/ways/${city}.ways`), b.file);
console.log(`${city}: ${b.floors} floors, ${b.tiles} tiles, ${b.gates} gates, ${(b.file.length / 1e6).toFixed(2)} MB in ${((performance.now() - t) / 1000).toFixed(1)} s`);
