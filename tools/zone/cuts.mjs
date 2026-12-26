// Which rooms are cut out of the city's houses: asks every check for each room that somebody wants (src/zone/city/cuts-bake.ts has them) and writes those that pass for the game to read.
//
//   node tools/zone/cuts.mjs <the city's file, .city.gz> <rooms.json> [<more.json>]      writes src/zone/city/cuts/<city>.json, in about 20 s, and says why the others stay shut
//       --only <group>[,<group>]      only these: a cell of the plain city (3,1,5 is written 3.1.5) or a district. The others in the file stay as they are
//       --why <file.json>             every room with its faults and what is in its way
//       --dry                         writes nothing
//
// A list is what the fronts give out ([{ id, cell, door, turn, hole, box }]), or a district's own ([{ id, group, box }]: its door is in the middle of the side to +z).
// Afterwards the floors have to be felt anew (tools/zone/ways.mjs, `--at` round these places) and the irons (hooks.mjs). Run it again when a mission or a story gets a new place.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), after = (word) => { const i = args.indexOf(word); return i < 0 ? null : args.splice(i, 2)[1]; }, only = after('--only')?.split(',').map((g) => (/^\d+\.\d+\.\d+$/.test(g) ? g.replaceAll('.', ',') : g)), why = after('--why'), dry = args.includes('--dry');
const [path, ...lists] = args.filter((a) => a !== '--dry'), { city } = JSON.parse(readFileSync(join(ROOT, 'pages/city/now.json'), 'utf8')), t = performance.now(); if (!path?.includes(city) || !lists.length) { console.error(`Give the file of the city that is out now, ${city}, and a list of rooms`); process.exit(1); }
const load = async (file) => (await runnerImport(join(ROOT, file), { configFile: false, root: ROOT, logLevel: 'error' })).module;
const { judge, wantedFrom, ownSolids, namedBy } = await load('src/zone/city/cuts-bake.ts'), { rowOf } = await load('src/zone/city/cuts.ts'), { EVERY } = await load('src/zone/city/district.ts');
// Every place that is written down anywhere in the missions, the stories, the districts and the open city: somebody stands there, fights there, or a thing lies there
const N = '(-?\\d+(?:\\.\\d+)?)', FORMS = [`x: ${N}, y: ${N}, z: ${N}`, `\\bV\\(${N}, ${N}, ${N}\\)`, `\\[${N}, ${N}, ${N}\\]`].map((r) => new RegExp(r, 'g')), uses = namedBy(EVERY);
for (const dir of ['src/one', 'src/zone', 'src/districts', 'src/dungeons']) for (const f of readdirSync(join(ROOT, dir), { recursive: true })) if (f.endsWith('.ts')) { const text = readFileSync(join(ROOT, dir, f), 'utf8'); for (const r of FORMS) for (const [, x, y, z] of text.matchAll(r)) if (+y > 8) uses.push({ x: +x, y: +y, z: +z, who: `${dir}/${f}` }); }
const rooms = lists.flatMap((l) => JSON.parse(readFileSync(l, 'utf8'))).map((r) => (r.door ? r : wantedFrom(r))).filter((r) => !only || only.includes(r.group ?? r.cell)), twice = rooms.filter((r, i) => rooms.findIndex((q) => q.id === r.id) !== i); if (twice.length) { console.error(`two rooms are called ${twice[0].id}`); process.exit(1); }
const read = (f) => gunzipSync(readFileSync(f)), ways = new Uint8Array(read(join(ROOT, 'src/zone/city/ways', `${city}.ways`))).buffer, irons = JSON.parse(readFileSync(join(ROOT, 'src/zone/city/hooks', `${city}.json`), 'utf8'));
const { all } = judge({ file: JSON.parse(read(path).toString()), ways, rooms, uses, irons, own: ownSolids([...new Set(rooms.flatMap((r) => r.group ?? []))]) }), good = all.filter((q) => !q.faults.length), count = {}; for (const q of all) for (const f of q.faults) count[f] = (count[f] ?? 0) + 1;
if (why) writeFileSync(resolve(why), `[\n${all.map((q) => JSON.stringify({ id: q.room.id, group: q.room.group, faults: q.faults, by: q.by, less: q.less })).join(',\n')}\n]\n`);
if (!dry) {
  const dir = join(ROOT, 'src/zone/city/cuts'), file = join(dir, `${city}.json`), asked = new Set(rooms.map((r) => r.id)); let had = []; try { had = JSON.parse(readFileSync(file, 'utf8')); } catch { /* the first */ }
  const rows = [...(only ? had.filter(([id, group]) => !asked.has(id) && !only.includes(group)) : []), ...good.map((q) => rowOf(q.room))].sort((a, b) => (a[0] < b[0] ? -1 : 1)); mkdirSync(dir, { recursive: true }); writeFileSync(file, `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`); console.log(`${rows.length} rooms in src/zone/city/cuts/${city}.json`);
}
console.log(`${good.length} of ${all.length} can be cut, ${good.filter((q) => q.less).length} of them a little smaller. The others: ${Object.entries(count).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}. ${((performance.now() - t) / 1000).toFixed(1)} s`);
if (all.length < 12) for (const q of all) console.log(`  ${q.room.id}: ${q.faults.join(', ') || 'yes'}${q.by.length ? ` (${q.by.join('; ')})` : ''}${q.less ? `, smaller by ${q.less.join('/')} m` : ''}`);
