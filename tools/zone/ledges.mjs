// Is there a ledge he can fall on to and not get off again (find-ledges.ts)? Under the edge of every floor he walks on, in the whole city: where he comes to lie, his real body tries to get away.
//
//   node tools/zone/ledges.mjs --at x,y,z[,m]      only under the floors so near that place (12 m): a minute
//   node tools/zone/ledges.mjs --part 0/8          one eighth of the city. All of it goes to GitHub: gh workflow run ledges.yml
//
// SHUTIN says where he lies, how big it is, and from where he fell. It needs the city's file (node tools/films.mjs .vite/films --city).
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const root = resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), after = (word) => { const i = args.indexOf(word); return i < 0 ? null : args[i + 1]; }, part = after('--part')?.split('/').map(Number), one = after('--at')?.split(',').map(Number);
if (!part && !one) throw new Error('--at x,y,z[,m] or --part 0/8');
process.chdir(root); const now = JSON.parse(readFileSync('pages/city/now.json', 'utf8')), zipped = (path) => new Uint8Array(gunzipSync(readFileSync(path))).buffer;
const m = (await runnerImport(join(root, 'tools/zone/find-ledges.ts'), { configFile: false, root, logLevel: 'error' })).module;
const file = JSON.parse(gunzipSync(readFileSync(`.vite/films/${now.file.split('/').pop()}`)).toString()), city = m.city(file, zipped(`src/zone/city/ways/${now.city}.ways`), zipped(`src/zone/city/land/${now.city}.land`));
const f = (p) => [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(', '), at = one && { x: one[0], y: one[1], z: one[2] };
// (the fullest columns first and dealt out in turn, so that no part has them all)
const names = at ? [`${Math.floor(at.x / 64) + 4},${Math.floor(at.z / 64) + 4}`] : [...city.columns].sort((a, b) => b[1].length - a[1].length).map(([n]) => n).filter((_, i) => i % part[1] === part[0]);
console.log(`${city.walked.size} floors walked, ${city.columns.size} columns, ${names.length} of them here`); let shut = 0;
for (const name of names) {
  const t = Date.now(), { ledges, edges } = await m.ledgesIn(city, name, at && { at, r: one[3] ?? 12 }), bad = ledges.filter((l) => !l.out); shut += bad.length;
  console.log(`COLUMN ${name} | edges ${edges} | ledges ${ledges.length} | shut in ${bad.length} | ${((Date.now() - t) / 1000).toFixed(0)} s`);
  if (at) for (const l of ledges) console.log(`LEDGE | ${f(l.at)} | ${l.size} places | from ${f(l.from)} | ${l.out ?? `SHUT IN, he lies at ${f(l.lies)} ${l.lies.how}`}`); else for (const l of bad) console.log(`SHUTIN | ${f(l.at)} | ${l.size} places | from ${f(l.from)} | he lies at ${f(l.lies)} ${l.lies.how}`);
}
console.log(`DONE ${names.length} columns, ${shut} shut in`); process.exit(0);
