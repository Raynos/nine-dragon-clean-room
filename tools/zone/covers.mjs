// Finds the roofs that are only drawn (cloth, tin, matting: no body, no wall to the light), so that the rain stops at them, and writes them for src/zone/city/covers.ts.
//
//   node --max-old-space-size=8000 tools/zone/covers.mjs <the city's file, .city.gz>      writes src/zone/city/covers/<city>.json
//
// Run it for a new city, and when a district has got a new roof. A roof is what is drawn flat enough, 2 m2 and more, with a floor 2.2 to 14 m under it and no box at its height or over it.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..'), [path] = process.argv.slice(2), city = path && /^([0-9a-f]{8})-.*\.city\.gz$/.exec(basename(path))?.[1];
if (!city) { console.error("Give a city's file, <city>-<...>.city.gz: the one that is out (pages/city/now.json) or the next"); process.exit(1); }
/** m between two places that are asked; m of a square of the index; how flat a face is at least (the y of its way out) */ const STEP = .5, SQUARE = 4, FLAT = .45;
/** m that a floor lies under it; m that a box may lie lower and still be that roof; m2 */ const LOW = 2.2, HIGH = 14, SAME = .7, LEAST = 2;
const get = async (f) => (await runnerImport(join(ROOT, f), { configFile: false, root: ROOT, logLevel: 'error' })).module;

// what stands: the city's boxes and the districts' own
const { feels } = await get('src/moving/bake.ts'), { unpackLand } = await get('src/zone/city/land.ts'), raw = gunzipSync(readFileSync(join(ROOT, `src/zone/city/land/${city}.land`)));
const { felt } = await feels(JSON.parse(gunzipSync(readFileSync(path)).toString()), unpackLand(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)));
const boxes = [...felt.city, ...felt.own], index = new Map(), square = (v) => Math.floor((v + 300) / SQUARE);
const axes = ({ rot }) => { if (!rot) return null; const { x, y, z, w } = rot; return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]; };
const turned = boxes.map(axes);
boxes.forEach((b, n) => {
  const m = turned[n], ex = m ? Math.abs(m[0]) * b.hx + Math.abs(m[1]) * b.hy + Math.abs(m[2]) * b.hz : b.hx, ez = m ? Math.abs(m[6]) * b.hx + Math.abs(m[7]) * b.hy + Math.abs(m[8]) * b.hz : b.hz;
  for (let i = square(b.x - ex); i <= square(b.x + ex); i++) for (let k = square(b.z - ez); k <= square(b.z + ez); k++) { const key = i * 4096 + k, l = index.get(key); if (l) l.push(n); else index.set(key, [n]); }
});
/** the tops of all boxes over and under this place */
function tops(x, z) {
  const out = []; for (const n of index.get(square(x) * 4096 + square(z)) ?? []) {
    const b = boxes[n], m = turned[n], ox = x - b.x, oz = z - b.z; if (!m) { if (Math.abs(ox) <= b.hx + .05 && Math.abs(oz) <= b.hz + .05) out.push(b.y + b.hy); continue; }
    let t0 = -1e9, t1 = 1e9; for (let a = 0; a < 3 && t0 <= t1; a++) { const o = m[a] * ox + m[6 + a] * oz, d = m[3 + a], h = [b.hx, b.hy, b.hz][a] + .05; if (Math.abs(d) < 1e-6) { if (Math.abs(o) > h) t0 = 2e9; continue; } const p = (-h - o) / d, q = (h - o) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
    if (t0 < t1) out.push(b.y + t1);
  }
  return out;
}

// what is drawn: every district's shapes, read in one go
const ALL = join(ROOT, 'src/zone/city/covers-all.tmp.ts'); let every; try { writeFileSync(ALL, "export const all = import.meta.glob('../../districts/*/shapes.ts', { import: 'shapes', eager: true });\n"); every = (await get('src/zone/city/covers-all.tmp.ts')).all; } finally { rmSync(ALL, { force: true }); }
const rows = [], told = [];
for (const [file, shapes] of Object.entries(every)) {
  const id = file.split('/').at(-2), { at = { x: 0, y: 0, z: 0 }, look } = shapes({ phone: false }), cells = new Map();
  for (const s of [...Object.values(look.shapes), look.awnings, look.sails, look.cloth]) {
    if (!s?.triangles) continue; const g = s.build(), { array: p, itemSize: size } = g.getAttribute('position'), order = g.index?.array, many = order ? order.length : p.length / size;
    for (let t = 0; t < many; t += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => { const q = (order ? order[t + j] : t + j) * size; return [p[q] + at.x, p[q + 1] + at.y, p[q + 2] + at.z]; }), u = b.map((v, j) => v - a[j]), w = c.map((v, j) => v - a[j]);
      const nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0], l = Math.hypot(nx, ny, nz); if (l < 1e-6 || Math.abs(ny) / l < FLAT) continue;
      const beside = (q, r, x, z) => (r[0] - q[0]) * (z - q[2]) - (r[2] - q[2]) * (x - q[0]);
      for (let i = Math.ceil(Math.min(a[0], b[0], c[0]) / STEP); i <= Math.floor(Math.max(a[0], b[0], c[0]) / STEP); i++) for (let k = Math.ceil(Math.min(a[2], b[2], c[2]) / STEP); k <= Math.floor(Math.max(a[2], b[2], c[2]) / STEP); k++) {
        const x = i * STEP, z = k * STEP, e = [beside(a, b, x, z), beside(b, c, x, z), beside(c, a, x, z)]; if (!e.every((v) => v >= 0) && !e.every((v) => v <= 0)) continue;
        const y = a[1] - (nx * (x - a[0]) + nz * (z - a[2])) / ny, key = `${i},${k},${Math.round(y / 3)}`, had = cells.get(key); if (!had || had.y < y) cells.set(key, { i, k, y });
      }
    }
  }
  const open = new Map(); for (const [key, c] of cells) { const l = tops(c.i * STEP, c.k * STEP); if (l.some((y) => y > c.y - SAME)) continue; const under = c.y - Math.max(-1e9, ...l); if (under >= LOW && under <= HIGH) open.set(key, c); }
  // what hangs together is one roof
  const seen = new Set(); let area = 0; for (const [key, c] of open) {
    if (seen.has(key)) continue; const roof = [], next = [c]; seen.add(key);
    while (next.length) { const e = next.pop(), y = Math.round(e.y / 3); roof.push(e); for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [0, 1, -1]) { const q = `${e.i + di},${e.k + dk},${y + dy}`, f = open.get(q); if (f && !seen.has(q) && Math.abs(f.y - e.y) < .8) { seen.add(q); next.push(f); } } }
    if (roof.length * STEP * STEP >= LEAST) { rows.push(...strips(roof)); area += roof.length * STEP * STEP; }
  }
  if (area) told.push([area, id]);
}
/** as few flat boxes as do for it: runs along x, and those alike beside each other as one */
function strips(roof) {
  const runs = []; roof.sort((a, b) => a.k - b.k || a.i - b.i); for (const { i, k, y } of roof) { const r = runs.at(-1); if (r && r.k === k && r.i1 === i - 1 && Math.abs(r.y - y) < .3) r.i1 = i; else runs.push({ k, k1: k, i0: i, i1: i, y }); }
  const out = []; for (const r of runs) { const o = out.find((q) => q.k1 === r.k - 1 && q.i0 === r.i0 && q.i1 === r.i1 && Math.abs(q.y - r.y) < .3); if (o) o.k1 = r.k; else out.push(r); }
  return out.map(({ i0, i1, k, k1, y }) => [(i0 - .5) * STEP, (k - .5) * STEP, (i1 + .5) * STEP, (k1 + .5) * STEP, y].map((v) => Math.round(v * 10)));
}
for (const [area, id] of told.sort((a, b) => b[0] - a[0])) console.log(String(Math.round(area)).padStart(5), 'm2', id);
console.log(rows.length, 'boxes in', told.length, 'districts,', Math.round(told.reduce((n, [a]) => n + a, 0)), 'm2');
writeFileSync(join(ROOT, 'src/zone/city/covers', `${city}.json`), `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
