// Finds where the hero's line holds in the city's open districts (src/zone/city/hooks-bake.ts has the rule) and writes it for the game to fetch.
//
//   node tools/zone/hooks.mjs <the city's file, .city.gz>      writes src/zone/city/hooks/<city>.json, in about 15 s
//
// Run it with tools/zone/ways.mjs: for a new city, when a district has got its card or a larger box, and when a card names other pieces as `gone` or `unpainted`.
// A district's own solids are not in it, as they are only there once it is painted: the game feels each place again when he comes near.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..'), [path] = process.argv.slice(2), city = path && /^([0-9a-f]{8})-.*\.city\.gz$/.exec(basename(path))?.[1];
if (!city) { console.error('Give a city\'s file, <city>-<...>.city.gz: the one that is out (pages/city/now.json) or the next'); process.exit(1); }
const { bakeHooks } = (await runnerImport(join(ROOT, 'src/zone/city/hooks-bake.ts'), { configFile: false, root: ROOT, logLevel: 'error' })).module, t = performance.now();
const { rows, each } = bakeHooks(JSON.parse(gunzipSync(readFileSync(path)).toString())), dir = join(ROOT, 'src/zone/city/hooks');
mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, `${city}.json`), `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
console.log(`${city}: ${rows.length} (${Object.entries(each).map(([id, n]) => `${id} ${n}`).join(', ')}) in ${((performance.now() - t) / 1000).toFixed(1)} s`);
