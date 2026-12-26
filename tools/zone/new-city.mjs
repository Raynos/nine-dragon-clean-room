// All that the game needs felt and cut beforehand for the city that is out (pages/city/now.json), one after the other: its land, the floors on
// which enemies walk, the points where his hook holds, and what stands on its roofs (after the hooks: it keeps off where they land him).
//
//   node tools/zone/new-city.mjs <the city's file, .city.gz>      1 to 4 minutes; it names the files to ship at the end
//   FILMS=<folder>:<folder> in front of it puts the file there too: into the .vite/films of every copy that serves pages. Before now.json is
//   shipped, never after it: a page server that knows the new city and lacks its file opens no city at all (22 December 2026, four minutes long)
//
// Run it when now.json names a new city, and ship now.json together with what it writes. For a changed card ways.mjs and hooks.mjs are enough.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '../..'), [path] = process.argv.slice(2); if (!path) { console.error('usage: node tools/zone/new-city.mjs <the city\'s file, .city.gz>'); process.exit(2); }
for (const tool of ['land', 'ways', 'hooks', 'roofs', 'rock-homes']) execFileSync(process.execPath, [join(ROOT, `tools/zone/${tool}.mjs`), path], { cwd: ROOT, stdio: 'inherit' });
// (two districts draw some of the city's own pieces again: with an old list they would stand where they stood in the last city)
const KITCHEN = ['-204,249.95,-50,-173.4,300,-14', '-182.4,247,-11.7,-175.6,270,-4.9', '-178,249.95,-64,-160.5,342,-38', '-160.5,249.6,-78,-131,336.5,-44', '-140.4,232.4,-50,-119,252,-29', '-145.6,249.1,-104,-96,250.2,-53'];
execFileSync(process.execPath, [join(ROOT, 'tools/look/district-bodies.mjs'), path, 'src/districts/kitchen-line/bodies.json', ...KITCHEN], { cwd: ROOT, stdio: 'inherit' });
execFileSync(process.execPath, [join(ROOT, 'tools/zone/red-door.mjs'), path], { cwd: ROOT, stdio: 'inherit' });
for (const to of [join(ROOT, '.vite/films'), ...(process.env.FILMS?.split(':') ?? [])]) { const file = join(to, basename(path)); if (existsSync(file)) continue; mkdirSync(to, { recursive: true }); copyFileSync(path, file); console.log(`put into ${to}`); }
// (every gang has its floors, also where the district is still closed: else it is missing on the day that one opens)
execFileSync(join(ROOT, 'node_modules/.bin/vitest'), ['run', 'tests/zone/camps-reached.test.ts'], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, POSTS: 'all' } });
// (and every railing at a drop gets its unseen edge)
execFileSync(process.execPath, [join(ROOT, 'tools/zone/rails.mjs'), path], { cwd: ROOT, stdio: 'inherit' });
const { city } = JSON.parse(readFileSync(join(ROOT, 'pages/city/now.json'), 'utf8')); console.log(`Now ship pages/city/now.json with src/zone/city/land/${city}.land and ${city}.raised.json, src/zone/city/ways/${city}.ways, src/zone/city/roofs/${city}.json, src/zone/city/fronts/${city}.rock, src/zone/city/edges/${city}/, src/zone/city/hooks/${city}.json, src/districts/kitchen-line/bodies.json and src/districts/red-door/{covers,bodies}.json, if those changed.`);
