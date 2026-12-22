// Cuts a city's land into its cells and writes them for the game to fetch (src/zone/city/land.ts).
//
//   node tools/zone/land.mjs <the city's file, .city.gz>      writes src/zone/city/land/<city>.land
//
// Once for each new city. The districts' cards change nothing in it. tools/zone/new-city.mjs runs it with the others.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..'), [path] = process.argv.slice(2), { city } = JSON.parse(readFileSync(join(ROOT, 'pages/city/now.json'), 'utf8')), t = performance.now();
if (!path?.includes(city)) { console.error(`Give the file of the city that is out now, ${city}`); process.exit(1); }
const { cutLand } = (await runnerImport(join(ROOT, 'src/zone/city/land-bake.ts'), { configFile: false, root: ROOT, logLevel: 'error' })).module;
const { bytes, cells, triangles } = cutLand(JSON.parse(gunzipSync(readFileSync(path)).toString())), packed = gzipSync(bytes, { level: 9 }), dir = join(ROOT, 'src/zone/city/land');
if (packed.length > 2e6) throw new Error(`the land is ${(packed.length / 1e6).toFixed(2)} MB packed; a file of the repo holds 2 at most`);
mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, `${city}.land`), packed);
console.log(`${city}: ${cells} cells, ${triangles} triangles, ${(packed.length / 1e6).toFixed(2)} MB packed, ${(bytes.length / 1e6).toFixed(2)} MB unpacked, in ${((performance.now() - t) / 1000).toFixed(1)} s`);
