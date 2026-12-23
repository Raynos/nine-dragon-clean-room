// Cuts a city's land into its cells and writes them for the game to fetch (src/zone/city/land.ts).
//
//   node tools/zone/land.mjs <the city's file, .city.gz>      writes src/zone/city/land/<city>.land, and beside it <city>.raised.json: which pieces lie in
//                                                             the plane of the ground and are raised by a centimetre. The page would ask the rock 230,000 times
//
// Once for each new city, and again when a district's card gets a `rooms` of its own (what is cut out of the rock); nothing else of a card changes it. tools/zone/new-city.mjs runs it with the others.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..'), [path] = process.argv.slice(2), { city } = JSON.parse(readFileSync(join(ROOT, 'pages/city/now.json'), 'utf8')), t = performance.now();
if (!path?.includes(city)) { console.error(`Give the file of the city that is out now, ${city}`); process.exit(1); }
const { cutLand, raised } = (await runnerImport(join(ROOT, 'src/zone/city/land-bake.ts'), { configFile: false, root: ROOT, logLevel: 'error' })).module;
const read = () => JSON.parse(gunzipSync(readFileSync(path)).toString()), { bytes, cells, triangles } = cutLand(read()), flush = raised(read()), packed = gzipSync(bytes, { level: 9 }), dir = join(ROOT, 'src/zone/city/land');
if (packed.length > 2e6) throw new Error(`the land is ${(packed.length / 1e6).toFixed(2)} MB packed; a file of the repo holds 2 at most`);
mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, `${city}.land`), packed); writeFileSync(join(dir, `${city}.raised.json`), JSON.stringify(flush));
console.log(`${city}: ${cells} cells, ${flush.length} pieces raised, ${triangles} triangles, ${(packed.length / 1e6).toFixed(2)} MB packed, ${(bytes.length / 1e6).toFixed(2)} MB unpacked, in ${((performance.now() - t) / 1000).toFixed(1)} s`);
