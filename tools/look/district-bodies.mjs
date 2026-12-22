// The city's plain pieces inside some boxes, for a district that draws them again in its own surfaces (its card names the same boxes in `covers`).
//   node tools/look/district-bodies.mjs <the city's file, .gz> <where to: src/districts/<id>/bodies.json> x0,y0,z0,x1,y1,z1 [more boxes]
// One row a piece: what (0 wall, 1 floor, 2 home, 3 arch), its middle, its size, its yaw in degrees, and an arch's half width, straight height and rise.
// Run it again when the city's file changes.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const [from, to, ...boxes] = process.argv.slice(2); if (!from || !to || !boxes.length) { console.error('node tools/look/district-bodies.mjs <city.gz> <bodies.json> x0,y0,z0,x1,y1,z1 ...'); process.exit(2); }
const file = JSON.parse(gunzipSync(readFileSync(from)).toString()), into = boxes.map((b) => b.split(',').map(Number)), r = (v) => Math.round(v * 1000) / 1000, rows = [], WHAT = { box: 0, arch: 3 };
const inside = ([x, y, z], [l, h, w], yaw) => { const c = Math.abs(Math.cos(yaw * Math.PI / 180)), s = Math.abs(Math.sin(yaw * Math.PI / 180)), hx = (l * c + w * s) / 2, hz = (l * s + w * c) / 2; return into.some(([x0, y0, z0, x1, y1, z1]) => x - hx >= x0 && x + hx <= x1 && y - h / 2 >= y0 && y + h / 2 <= y1 && z - hz >= z0 && z + hz <= z1); };
for (const p of file.city.pieces) if (p.c && p.size && p.shape !== 'bar' && inside(p.c, p.size, p.yaw ?? 0)) rows.push([p.shape === 'homes' || p.kind.includes('homes') ? 2 : p.kind.includes('slab') ? 1 : WHAT[p.shape] ?? 0, ...p.c.map(r), ...p.size.map(r), r(p.yaw ?? 0), ...(p.shape === 'arch' ? p.arch.map(r) : [])]);
const cities = new Set([file.city.city]); let drawn = 0; for (const [x, y, z, l, h, w, yaw] of file.drawn.rows) if (inside([x, y, z], [l, h, w], yaw)) { drawn++; if (Math.min(l, h, w) >= 0.08) rows.push([h < 0.6 && Math.min(l, w) > 0.6 ? 1 : 0, ...[x, y, z, l, h, w, yaw].map(r)]); }
writeFileSync(to, JSON.stringify({ city: [...cities][0], rows }) + '\n'); console.log(`${rows.length} pieces, ${drawn} of them painted parts, ${[0, 1, 2, 3].map((k) => rows.filter((q) => q[0] === k).length).join('/')} walls/floors/homes/arches`);
