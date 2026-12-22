// The city's plain pieces inside some boxes, for a district that draws them again in its own surfaces (its card names the same boxes in `covers`).
//   node tools/look/district-bodies.mjs <the city's file, .gz> <where to: src/districts/<id>/bodies.json> x0,y0,z0,x1,y1,z1 [more boxes]
// One row a piece: what (0 wall, 1 floor, 2 home, 3 arch), its middle, its size, its yaw in degrees, and an arch's half width, straight height and rise.
// A bar, level or leaning, is 4, then its two ends, how thick it is upward and across, its yaw, and 1 if it is steel.
// Run it again when the city's file changes.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const [from, to, ...boxes] = process.argv.slice(2); if (!from || !to || !boxes.length) { console.error('node tools/look/district-bodies.mjs <city.gz> <bodies.json> x0,y0,z0,x1,y1,z1 ...'); process.exit(2); }
const file = JSON.parse(gunzipSync(readFileSync(from)).toString()), into = boxes.map((b) => b.split(',').map(Number)), r = (v) => Math.round(v * 1000) / 1000, rows = [], WHAT = { box: 0, arch: 3 };
const inside = ([x, y, z], [l, h, w], yaw) => { const c = Math.abs(Math.cos(yaw * Math.PI / 180)), s = Math.abs(Math.sin(yaw * Math.PI / 180)), hx = (l * c + w * s) / 2, hz = (l * s + w * c) / 2; return into.some(([x0, y0, z0, x1, y1, z1]) => x - hx >= x0 && x + hx <= x1 && y - h / 2 >= y0 && y + h / 2 <= y1 && z - hz >= z0 && z + hz <= z1); };
for (const p of file.city.pieces) if (p.c && p.size && p.shape !== 'bar' && inside(p.c, p.size, p.yaw ?? 0)) rows.push([p.shape === 'homes' || p.kind.includes('homes') ? 2 : p.kind.includes('slab') ? 1 : WHAT[p.shape] ?? 0, ...p.c.map(r), ...p.size.map(r), r(p.yaw ?? 0), ...(p.shape === 'arch' ? p.arch.map(r) : [])]);
const cities = new Set([file.city.city]); let drawn = 0; for (const [x, y, z, l, h, w, yaw] of file.drawn.rows) if (inside([x, y, z], [l, h, w], yaw)) { drawn++; if (Math.min(l, h, w) >= 0.08) rows.push([h < 0.6 && Math.min(l, w) > 0.6 ? 1 : 0, ...[x, y, z, l, h, w, yaw].map(r)]); }
const steel = (n) => (n === 3 || n === 9 || n === 22 ? 1 : 0), both = (a, b, t) => into.some(([x0, y0, z0, x1, y1, z1]) => [a, b].every(([x, y, z]) => x - t / 2 >= x0 && x + t / 2 <= x1 && y >= y0 && y <= y1 && z - t / 2 >= z0 && z + t / 2 <= z1));
for (const p of file.city.pieces) if (p.shape === 'bar' && p.ends && both(...p.ends, Math.max(...p.thick))) rows.push([4, ...p.ends[0].map(r), ...p.ends[1].map(r), ...p.thick.map(r), r(p.yaw ?? 0), steel(p.look?.surface)]);
for (const [x0, y0, z0, x1, y1, z1, thick, , surface] of file.drawn.bars) if (both([x0, y0, z0], [x1, y1, z1], thick)) { drawn++; if (thick >= 0.05) rows.push([4, ...[x0, y0, z0, x1, y1, z1, thick, thick].map(r), 0, steel(surface)]); }
writeFileSync(to, JSON.stringify({ city: [...cities][0], rows }) + '\n'); console.log(`${rows.length} pieces, ${drawn} of them painted parts, ${[0, 1, 2, 3, 4].map((k) => rows.filter((q) => q[0] === k).length).join('/')} walls/floors/homes/arches/bars`);
