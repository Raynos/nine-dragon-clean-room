// Lays out all that moves in the city by itself (src/moving/bake.ts has the rules) and writes it for the game.
//
//   node tools/zone/moving.mjs <the city's file, .city.gz>      writes src/moving/<city>.json
//
// Run it for a new city, and when a district has got other walls where something flies or hangs.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..'), [path] = process.argv.slice(2), city = path && /^([0-9a-f]{8})-.*\.city\.gz$/.exec(basename(path))?.[1];
if (!city) { console.error("Give a city's file, <city>-<...>.city.gz: the one that is out (pages/city/now.json) or the next"); process.exit(1); }
const get = async (f) => (await runnerImport(join(ROOT, f), { configFile: false, root: ROOT, logLevel: 'error' })).module;
const { lays } = await get('src/moving/bake.ts'), { unpackLand } = await get('src/zone/city/land.ts'), raw = gunzipSync(readFileSync(join(ROOT, `src/zone/city/land/${city}.land`)));
const { rows, said } = await lays(JSON.parse(gunzipSync(readFileSync(path)).toString()), unpackLand(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)));
for (const s of said) console.log(s);
writeFileSync(join(ROOT, 'src/moving', `${city}.json`), `{\n${Object.entries(rows).map(([k, v]) => `"${k}": ${Array.isArray(v) ? `[\n${v.map((r) => JSON.stringify(r)).join(',\n')}\n]` : JSON.stringify(v)}`).join(',\n')}\n}\n`);
