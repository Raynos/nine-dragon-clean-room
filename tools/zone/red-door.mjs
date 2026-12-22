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
const deck = (p, w) => p.kind === 'slab' && w.hi > -0.6 && w.hi < 0.2 && w.s0 > -31 && w.s1 < 33 && w.q0 > -3.5 && p.size[2] > 1;
/** the stair tower's walls and parapets, and the small house on its roof, whose fronts the street kit draws */
const tower = (p, w) => p.kind === '' && p.shape === 'box' && p.size[0] === 1 && w.s0 > -30 && w.s1 < -12 && w.q0 > -6 && w.q1 < 11 && w.hi > -0.1 && w.hi < 1.6, hut = (p, w) => p.shape === 'shell' && w.s0 > -21 && w.s1 < -14 && w.lo > -0.1 && w.hi < 6;
const kerb = (w) => w.lo > -0.1 && w.hi < 1.2 && w.s0 > -10 && w.s1 < 33 && w.q0 > 4;
const covers = [], rows = []; let walls = 0;
for (const p of city.pieces) {
  if (p.shape === 'bar' || !p.size) continue; const w = where(p.c, p.size, p.yaw ?? 0), again = deck(p, w) ? 1 : kerb(w) || tower(p, w) ? 0 : -1, small = w.q0 > -0.7 && hung(w) && w.hi < 6;
  if (again >= 0) rows.push([again, ...p.c.map(r), ...p.size.map(r), r(p.yaw ?? 0)]); else if (front(w)) walls++; else if (!small && !hut(p, w)) continue; covers.push(w.box);
}
const pieces = covers.length; for (const [x, y, z, l, h, w, yaw] of drawn.rows) { const q = where([x, y, z], [l, h, w], yaw); if (hung(q)) covers.push(q.box); }
for (const [x0, y0, z0, x1, y1, z1, thick] of drawn.bars) { const q = where([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [Math.abs(x1 - x0) + thick, Math.abs(y1 - y0) + thick, Math.abs(z1 - z0) + thick], 0); if (hung(q)) covers.push(q.box); }
// (a box that lies in another says nothing new)
const size = (b) => ['x', 'y', 'z'].reduce((v, k) => v * (b.max[k] - b.min[k]), 1), kept = []; covers.sort((a, b) => size(b) - size(a)); for (const b of covers) if (!kept.some((a) => ['x', 'y', 'z'].every((k) => a.min[k] <= b.min[k] && a.max[k] >= b.max[k]))) kept.push(b);
// the two round towers across the gorge stay plain; some of their windows are lit: x, y, z, the way each looks (degrees), which of four lights
const LOOKS = [165, 45], lit = []; let n = 0; const dice = () => { n = (n * 16807 + 11) % 2147483647; return n / 2147483647; }; n = 4711;
for (const g of ['627', '445']) {
  const all = city.pieces.filter((p) => p.g === g && p.size && p.size[0] > 8 && p.size[0] < 11 && p.size[2] < 5 && p.size[1] > 8), mid = [0, 2].map((k) => all.reduce((v, p) => v + p.c[k], 0) / all.length);
  for (const p of all) {
    const a = (p.yaw ?? 0) * Math.PI / 180, [x, y, z] = p.c, [l, h, w] = p.size; let o = [Math.sin(a), Math.cos(a)]; if (o[0] * (x - mid[0]) + o[1] * (z - mid[1]) < 0) o = [-o[0], -o[1]]; const face = [x + o[0] * w / 2, z + o[1] * w / 2], to = [LOOKS[0] - face[0], LOOKS[1] - face[1]], d = Math.hypot(...to);
    if (d > 150 || (to[0] * o[0] + to[1] * o[1]) / d < 0.15) continue;
    for (let up = y - h / 2 + 1.7; up < y + h / 2 - 1; up += 3.1) for (let i = -1; i <= 1; i++) if (up > 176 && up < 246 && dice() < 0.3) lit.push([r(face[0] + Math.cos(a) * i * l * 0.3 + o[0] * 0.06), r(up), r(face[1] - Math.sin(a) * i * l * 0.3 + o[1] * 0.06), r(Math.atan2(o[0], o[1]) * 180 / Math.PI), Math.floor(dice() * 4)]);
  }
}
writeFileSync(new URL('lit.json', to), `${JSON.stringify(lit).replaceAll('],[', '],\n[')}\n`);
writeFileSync(new URL('covers.json', to), `[\n${kept.map((b) => JSON.stringify(b)).join(',\n')}\n]\n`); writeFileSync(new URL('bodies.json', to), `${JSON.stringify({ city: city.city, rows }).replaceAll('],[', '],\n[')}\n`);
console.log(`${kept.length} covers for ${covers.length} pieces (${walls} of the theatre's front, ${pieces} solid); ${rows.length} drawn again; ${lit.length} windows lit`);
