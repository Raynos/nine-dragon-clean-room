// All that the game needs felt and cut beforehand for the city that is out (pages/city/now.json), one after the other: its land, the floors on
// which enemies walk, and the points where his hook holds.
//
//   node tools/zone/new-city.mjs <the city's file, .city.gz>      1 to 4 minutes; it names the files to ship at the end
//
// Run it when now.json names a new city, and ship now.json together with what it writes. For a changed card ways.mjs and hooks.mjs are enough.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '../..'), [path] = process.argv.slice(2); if (!path) { console.error('usage: node tools/zone/new-city.mjs <the city\'s file, .city.gz>'); process.exit(2); }
for (const tool of ['land', 'ways', 'hooks']) execFileSync(process.execPath, [join(ROOT, `tools/zone/${tool}.mjs`), path], { cwd: ROOT, stdio: 'inherit' });
// (every gang has its floors, also where the district is still closed: else it is missing on the day that one opens)
execFileSync(join(ROOT, 'node_modules/.bin/vitest'), ['run', 'tests/zone/camps-reached.test.ts'], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, POSTS: 'all' } });
const { city } = JSON.parse(readFileSync(join(ROOT, 'pages/city/now.json'), 'utf8')); console.log(`Now ship pages/city/now.json with src/zone/city/land/${city}.land, src/zone/city/ways/${city}.ways and src/zone/city/hooks/${city}.json.`);
