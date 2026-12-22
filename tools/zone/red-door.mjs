// What of the plain city Red Door's first street stands in for (src/districts/red-door). After every new city:
//   node tools/zone/red-door.mjs <the city's .city.gz>          the file that the page gets, as in .vite/films
// Writes covers.json, a tight box round each piece that is no longer drawn plain, and bodies.json, the decks and their kerbs, which look.ts draws again in
// real stone (rows as in tools/look/district-bodies.mjs). Everything stays as solid as it was.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const from = process.argv[2]; if (!from) throw new Error('which city? node tools/zone/red-door.mjs <file.city.gz>');
const { city, drawn } = JSON.parse(gunzipSync(readFileSync(from))), to = new URL('../../src/districts/red-door/', import.meta.url);
// the terrace's own frame, as in src/look/street/where.ts: metres along the theatre's wall, and out from it
const A = [160.05, 35.56], U = [0.6795, 0.7337], O = [-0.7337, 0.6795], FOOT = 192;
const own = (x, z) => [(x - A[0]) * U[0] + (z - A[1]) * U[1], (x - A[0]) * O[0] + (z - A[1]) * O[1]], r = (v) => Math.round(v * 100) / 100;
const corners = (x, z, l, w, yaw) => { const c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const u = a * l / 2, v = b * w / 2; return [x + u * c + v * s, z - u * s + v * c]; }); };
/** `at`: x, y, z; `size`: along, up, across */
function where([x, y, z], [l, h, w], yaw) {
  const all = corners(x, z, l, w, yaw), f = all.map((p) => own(...p)), of = (g, i, list) => g(...list.map((p) => p[i]));
  // (the city compares a piece's own half sizes with the box, unturned)
  const hx = Math.max(l / 2, of(Math.max, 0, all) - x) + 0.03, hz = Math.max(w / 2, of(Math.max, 1, all) - z) + 0.03;
  return { s0: of(Math.min, 0, f), s1: of(Math.max, 0, f), q0: of(Math.min, 1, f), q1: of(Math.max, 1, f), lo: y - h / 2 - FOOT, hi: y + h / 2 - FOOT, box: { min: { x: r(x - hx), y: r(y - h / 2 - 0.03), z: r(z - hz) }, max: { x: r(x + hx), y: r(y + h / 2 + 0.03), z: r(z + hz) } } };
}
/** what hangs on the houses round the terrace or stands on it: all that the street kit has its own of. The roofs keep theirs */
const hung = (w) => w.lo > -0.4 && w.s0 > -14.5 && w.s1 < 38 && w.q0 > -9 && w.q1 < 14 && w.hi < (w.s0 > 24 ? 55.5 : w.s1 < -4 ? 30.5 : 49.4);
/** the theatre's front wall, storey by storey: its new front has windows where that has none */
const front = (w) => w.lo > 0 && w.s0 > -1.5 && w.s1 < 23.5 && w.q0 > -0.75 && w.hi < 49.8;
const deck = (p, w) => p.kind === 'slab' && w.hi > -0.6 && w.hi < 0.2 && w.s0 > -24 && w.s1 < 33 && w.q0 > -3.5;
const kerb = (w) => w.lo > -0.1 && w.hi < 1.2 && w.s0 > -10 && w.s1 < 33 && w.q0 > 4;
const covers = [], rows = []; let walls = 0;
for (const p of city.pieces) {
  if (p.shape === 'bar' || !p.size) continue; const w = where(p.c, p.size, p.yaw ?? 0), again = deck(p, w) ? 1 : kerb(w) ? 0 : -1, small = w.q0 > -0.7 && hung(w) && w.hi < 6;
  if (again >= 0) rows.push([again, ...p.c.map(r), ...p.size.map(r), r(p.yaw ?? 0)]); else if (front(w)) walls++; else if (!small) continue; covers.push(w.box);
}
const pieces = covers.length; for (const [x, y, z, l, h, w, yaw] of drawn.rows) { const q = where([x, y, z], [l, h, w], yaw); if (hung(q)) covers.push(q.box); }
for (const [x0, y0, z0, x1, y1, z1, thick] of drawn.bars) { const q = where([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [Math.abs(x1 - x0) + thick, Math.abs(y1 - y0) + thick, Math.abs(z1 - z0) + thick], 0); if (hung(q)) covers.push(q.box); }
// (a box that lies in another says nothing new)
const size = (b) => ['x', 'y', 'z'].reduce((v, k) => v * (b.max[k] - b.min[k]), 1), kept = []; covers.sort((a, b) => size(b) - size(a)); for (const b of covers) if (!kept.some((a) => ['x', 'y', 'z'].every((k) => a.min[k] <= b.min[k] && a.max[k] >= b.max[k]))) kept.push(b);
writeFileSync(new URL('covers.json', to), `[\n${kept.map((b) => JSON.stringify(b)).join(',\n')}\n]\n`); writeFileSync(new URL('bodies.json', to), `${JSON.stringify({ city: city.city, rows }).replaceAll('],[', '],\n[')}\n`);
console.log(`${kept.length} covers for ${covers.length} pieces (${walls} of the theatre's front, ${pieces} solid); ${rows.length} drawn again`);
