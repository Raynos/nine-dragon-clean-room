// Finds where huts, tanks, gardens, signs and parapets stand on the plain city's roofs (src/zone/city/roofs-bake.ts has the rule) and writes it for the game to fetch.
//
//   node tools/zone/roofs.mjs <the city's file, .city.gz>      writes src/zone/city/roofs/<city>.json, in about half a minute
//
// Run it for a new city, and when a district has given back ground it had. A district that takes more ground needs nothing: the game leaves out what stands there.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..'), [path] = process.argv.slice(2), city = path && /^([0-9a-f]{8})-.*\.city\.gz$/.exec(basename(path))?.[1];
if (!city) { console.error('Give a city\'s file, <city>-<...>.city.gz: the one that is out (pages/city/now.json) or the next'); process.exit(1); }
const load = async (file) => (await runnerImport(join(ROOT, file), { configFile: false, root: ROOT, logLevel: 'error' })).module, t = performance.now();
const { bakeRoofs } = await load('src/zone/city/roofs-bake.ts'), { KINDS, roofSolids } = await load('src/zone/city/roofs.ts');
const rows = bakeRoofs(JSON.parse(gunzipSync(readFileSync(path)).toString()), JSON.parse(readFileSync(join(ROOT, `src/zone/city/hooks/${city}.json`), 'utf8'))), dir = join(ROOT, 'src/zone/city/roofs'), text = `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`, many = {};
mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, `${city}.json`), text); for (const [k] of rows) many[KINDS[k].name] = (many[KINDS[k].name] ?? 0) + 1;
console.log(`${city}: ${rows.length} things, ${roofSolids(rows, undefined, []).length} boxes, ${(gzipSync(text).length / 1024).toFixed(0)} KB packed, in ${((performance.now() - t) / 1000).toFixed(1)} s\n${Object.entries(many).map(([n, k]) => `${n} ${k}`).join(', ')}`);
