// Feels the walking floors of the city's open parts (src/zone/city/bake.ts) and writes them for the game to fetch.
//
//   node tools/zone/ways.mjs <the city's file, .city.gz>      writes src/zone/city/ways/<city>.ways, and <city>.1.ways and so on
//                                                             when it is more than 1.9 MB. About 10 s for each cell of 64 m
//
// Run it again for a new city, and when another part opens.
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..'), path = process.argv[2], { city } = JSON.parse(readFileSync(join(ROOT, 'pages/city/now.json'), 'utf8'));
if (!path?.includes(city)) { console.error(`Give the file of the city that is out now, ${city}`); process.exit(1); }
const { bakeCityWays } = (await runnerImport(join(ROOT, 'src/zone/city/bake.ts'), { configFile: false, root: ROOT, logLevel: 'error' })).module;
const t = performance.now(), b = await bakeCityWays(JSON.parse(gunzipSync(readFileSync(path)).toString()));
const PART = 1.9e6, dir = join(ROOT, 'src/zone/city/ways'); for (const f of readdirSync(dir)) if (f.startsWith(`${city}.`)) rmSync(join(dir, f));
for (let n = 0; n * PART < b.file.length; n++) writeFileSync(join(dir, n ? `${city}.${n}.ways` : `${city}.ways`), b.file.subarray(n * PART, (n + 1) * PART));
console.log(`${city}: ${b.floors} floors, ${b.tiles} tiles, ${b.gates} gates, ${(b.file.length / 1e6).toFixed(2)} MB in ${((performance.now() - t) / 1000).toFixed(1)} s`);
