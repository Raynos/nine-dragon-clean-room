// Is there a ledge he can fall on to and not get off again (find-ledges.ts)? Under the edge of every floor he walks on, in the whole city: where he comes to lie, his real body tries to get away.
//
//   node tools/zone/ledges.mjs --at x,y,z[,m]      only under the floors so near that place (12 m): a minute
//   node tools/zone/ledges.mjs --part 0/8          one eighth of the city. All of it goes to GitHub: gh workflow run ledges.yml
//   node tools/zone/ledges.mjs --ask 'at 1,2,3,4;leaves 5,6,7' [--part 0/8]     a list with ; between. `leaves x,y,z`: from that piece of ground, which has no way on foot to the rest, does he get back to
//                                                  the ways he walks on? At GitHub: gh workflow run ledges.yml -f ask='...'
//
// SHUTIN says where he lies, how big it is, and from where he fell. It needs the city's file (node tools/films.mjs .vite/films --city).
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const root = resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), after = (word) => { const i = args.indexOf(word); return i < 0 ? null : args[i + 1]; }, part = after('--part')?.split('/').map(Number), one = after('--at'), ask = one ? `at ${one}` : after('--ask');
if (!part && !ask) throw new Error('--at x,y,z[,m] or --part 0/8 or --ask list');
process.chdir(root); const now = JSON.parse(readFileSync('pages/city/now.json', 'utf8')), zipped = (path) => new Uint8Array(gunzipSync(readFileSync(path))).buffer;
const m = (await runnerImport(join(root, 'tools/zone/find-ledges.ts'), { configFile: false, root, logLevel: 'error' })).module;
const file = JSON.parse(gunzipSync(readFileSync(`.vite/films/${now.file.split('/').pop()}`)).toString()), city = m.city(file, zipped(`src/zone/city/ways/${now.city}.ways`), zipped(`src/zone/city/land/${now.city}.land`));
const f = (p) => [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(', '), column = ([x, , z]) => `${Math.floor(x / 64) + 4},${Math.floor(z / 64) + 4}`;
/** those of a list, biggest first, that this part takes */
const mine = (all) => all.filter((_, i) => !part || i % part[1] === part[0]);
if (ask) {
  const jobs = new Map(); for (const line of ask.split(/[\n;]/)) {
    const [what, where = ''] = line.trim().split(' '), p = where.split(',').map(Number); if (p.length < 3 || !p.every(Number.isFinite)) continue;
    const key = what === 'at' ? line.trim() : column(p); jobs.set(key, { what, spots: [...jobs.get(key)?.spots ?? [], p] });
  }
  for (const { what, spots } of mine([...jobs.values()].sort((a, b) => b.spots.length - a.spots.length))) {
    const [x, y, z, r = 12] = spots[0], name = column(spots[0]), t = Date.now(), took = () => `${((Date.now() - t) / 1000).toFixed(0)} s`;
    if (what === 'at') {
      const { ledges, edges } = await m.ledgesIn(city, name, { at: { x, y, z }, r }); console.log(`COLUMN ${name} | edges ${edges} | ledges ${ledges.length} | ${took()}`);
      for (const l of ledges) console.log(`LEDGE | ${f(l.at)} | ${l.size} places | from ${f(l.from)} | ${l.out ?? `SHUT IN, he lies at ${f(l.lies)} ${l.lies.how}`}`);
    } else {
      const got = await m.leaves(city, name, spots.map(([x, y, z]) => ({ x, y, z }))); console.log(`COLUMN ${name} | pieces ${got.length} | ${took()}`);
      for (const l of got) console.log(`${l.out ? 'AWAY' : 'STAYS'} | ${f(l.at)} | ${l.size} floors | ${l.out ?? `lands on ${l.else ?? 'nothing else'}`}`);
    }
  }
  console.log('DONE'); process.exit(0);
}
// (the fullest columns first and dealt out in turn, so that no part has them all)
/** Meant: places he can't leave on foot, each with its reason: [x, y, z, why]. Any other within 3 m of none of them makes the run red (on 25 December 2026 there was none) */
const MEANT = [];
const names = mine([...city.columns].sort((a, b) => b[1].length - a[1].length).map(([n]) => n));
console.log(`${city.walked.size} floors walked, ${city.columns.size} columns, ${names.length} of them here`); let shut = 0, bad = 0;
for (const name of names) {
  const t = Date.now(), { ledges, edges } = await m.ledgesIn(city, name), held = ledges.filter((l) => !l.out); shut += held.length;
  console.log(`COLUMN ${name} | edges ${edges} | ledges ${ledges.length} | shut in ${held.length} | ${((Date.now() - t) / 1000).toFixed(0)} s`);
  for (const l of held) {
    const why = MEANT.find(([x, y, z]) => Math.hypot(l.at.x - x, l.at.y - y, l.at.z - z) < 3)?.[3]; if (!why) bad++;
    console.log(`SHUTIN | ${f(l.at)} | ${l.size} places | from ${f(l.from)} | he lies at ${f(l.lies)} ${l.lies.how}${why ? ` | meant: ${why}` : ''}`);
  }
}
console.log(`DONE ${names.length} columns, ${shut} shut in, ${bad} of them not meant`); process.exit(bad ? 1 : 0);
